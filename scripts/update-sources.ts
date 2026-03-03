/**
 * update-sources.ts - Pull updates from detected sources and prepare for re-compaction.
 *
 * Usage: npx tsx scripts/update-sources.ts <skills-dir>
 *
 * Workflow:
 * 1. Reads the manifest to find which skills were compacted and their sources
 * 2. Runs detect-sources to identify manager for each source skill
 * 3. For each source, runs the appropriate update command:
 *    - openskills: npx openskills update <name>
 *    - skills.sh:  npx skills update <name>
 *    - skillshare: skillshare update <name>
 *    - git:        git pull in the skills dir
 * 4. Compares source hashes to detect which skills have changed
 * 5. Outputs a JSON report of what changed and what needs re-compaction
 *
 * The agent should then re-run the compact workflow for changed clusters.
 */
import { resolve, join } from "node:path";
import {
  existsSync,
  readFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import type { CompactManifest, SkillSource } from "../src/types.js";

interface UpdateResult {
  skill: string;
  source: string;
  manager: string;
  updated: boolean;
  oldHash: string;
  newHash: string | null;
  error?: string;
}

interface UpdateReport {
  scannedDir: string;
  timestamp: string;
  results: UpdateResult[];
  summary: {
    total: number;
    updated: number;
    unchanged: number;
    failed: number;
    needsRecompaction: string[];
  };
}

function main(): void {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: npx tsx scripts/update-sources.ts <skills-dir>");
    process.exit(1);
  }

  const skillsDir = resolve(dir);
  const manifestPath = join(skillsDir, ".skill-compact", "manifest.json");

  if (!existsSync(manifestPath)) {
    console.error(
      "No manifest found. Run the compact workflow first to create a manifest."
    );
    process.exit(1);
  }

  const manifest: CompactManifest = JSON.parse(
    readFileSync(manifestPath, "utf-8")
  );

  // Detect current sources
  let sourceMap: Record<string, SkillSource> = {};
  try {
    const detectOutput = execSync(
      `npx tsx scripts/detect-sources.ts "${skillsDir}"`,
      {
        cwd: resolve(import.meta.dirname, ".."),
        encoding: "utf-8",
        stdio: ["pipe", "pipe", "pipe"],
      }
    );
    const detectReport = JSON.parse(detectOutput);
    sourceMap = detectReport.sources;
  } catch (err) {
    console.error(
      "Warning: Failed to detect sources, proceeding with manifest data only."
    );
  }

  const results: UpdateResult[] = [];
  const needsRecompaction: Set<string> = new Set();

  // For each compacted skill, check if any of its sources have updates
  for (const [skillName, entry] of Object.entries(manifest.skills)) {
    for (const source of entry.mergedFrom) {
      const sourceInfo = sourceMap[source.name];
      const manager = sourceInfo?.manager ?? "unknown";

      // Try to update the source
      const updateResult = updateSource(
        skillsDir,
        source.name,
        manager,
        sourceInfo
      );

      // Check if content changed
      const skillFile = join(skillsDir, source.name, "SKILL.md");
      let newHash: string | null = null;
      if (existsSync(skillFile)) {
        newHash = hashContent(readFileSync(skillFile, "utf-8"));
      }

      const changed = newHash !== null && newHash !== source.hash;

      results.push({
        skill: skillName,
        source: source.name,
        manager,
        updated: changed,
        oldHash: source.hash,
        newHash,
        ...(updateResult.error ? { error: updateResult.error } : {}),
      });

      if (changed) {
        needsRecompaction.add(skillName);
      }
    }
  }

  // Also try a git pull if the whole skills dir is a git repo
  pullGitRepo(skillsDir);

  const report: UpdateReport = {
    scannedDir: skillsDir,
    timestamp: new Date().toISOString(),
    results,
    summary: {
      total: results.length,
      updated: results.filter((r) => r.updated).length,
      unchanged: results.filter((r) => !r.updated && !r.error).length,
      failed: results.filter((r) => !!r.error).length,
      needsRecompaction: Array.from(needsRecompaction),
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

function updateSource(
  skillsDir: string,
  name: string,
  manager: string,
  sourceInfo: SkillSource | undefined
): { success: boolean; error?: string } {
  try {
    switch (manager) {
      case "openskills":
        execSync(`npx openskills update ${name}`, {
          cwd: skillsDir,
          encoding: "utf-8",
          stdio: ["pipe", "pipe", "pipe"],
          timeout: 30_000,
        });
        return { success: true };

      case "skills-sh":
        execSync(`npx skills update ${name}`, {
          cwd: skillsDir,
          encoding: "utf-8",
          stdio: ["pipe", "pipe", "pipe"],
          timeout: 30_000,
        });
        return { success: true };

      case "skillshare":
        execSync(`skillshare update ${name}`, {
          cwd: skillsDir,
          encoding: "utf-8",
          stdio: ["pipe", "pipe", "pipe"],
          timeout: 30_000,
        });
        return { success: true };

      case "git":
        // Git pull is handled at the repo level, not per-skill
        return { success: true };

      case "manual":
      case "unknown":
        return {
          success: false,
          error: `Cannot auto-update '${name}': installed manually or source unknown.`,
        };

      default:
        return {
          success: false,
          error: `Unknown manager '${manager}' for skill '${name}'.`,
        };
    }
  } catch (err) {
    return {
      success: false,
      error: `Update failed for '${name}' via ${manager}: ${(err as Error).message}`,
    };
  }
}

function pullGitRepo(dir: string): void {
  try {
    // Check if it's a git repo
    execSync("git rev-parse --is-inside-work-tree", {
      cwd: dir,
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    });

    // Pull latest
    execSync("git pull --ff-only", {
      cwd: dir,
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 30_000,
    });
  } catch {
    // Not a git repo or pull failed — that's fine
  }
}

function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex").slice(0, 12);
}

main();
