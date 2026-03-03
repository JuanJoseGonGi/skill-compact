/**
 * manifest.ts - Read or write the compaction manifest.
 *
 * Usage:
 *   npx tsx scripts/manifest.ts read <skills-dir>     # Print current manifest
 *   npx tsx scripts/manifest.ts status <skills-dir>    # Print human-readable status
 */
import { resolve, join } from "node:path";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import type { CompactManifest } from "../src/types.js";

function main(): void {
  const action = process.argv[2];
  const dir = process.argv[3];

  if (!action || !dir) {
    console.error("Usage: npx tsx scripts/manifest.ts <read|status> <skills-dir>");
    process.exit(1);
  }

  const skillsDir = resolve(dir);
  const manifestPath = join(skillsDir, ".skill-compact", "manifest.json");

  if (action === "read") {
    if (!existsSync(manifestPath)) {
      console.log(JSON.stringify({ exists: false, message: "No manifest found. Run compact first." }));
      return;
    }
    const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
    console.log(JSON.stringify(manifest, null, 2));
    return;
  }

  if (action === "status") {
    printStatus(skillsDir, manifestPath);
    return;
  }

  console.error(`Unknown action: ${action}`);
  process.exit(1);
}

function printStatus(skillsDir: string, manifestPath: string): void {
  const status: Record<string, unknown> = {
    skillsDir,
    manifestExists: existsSync(manifestPath),
  };

  // List available backups
  const backupsDir = join(skillsDir, ".skill-compact", "backups");
  if (existsSync(backupsDir)) {
    const backups = readdirSync(backupsDir)
      .filter((name) => statSync(join(backupsDir, name)).isDirectory())
      .sort()
      .reverse();
    status.backups = backups;
    status.backupCount = backups.length;
  } else {
    status.backups = [];
    status.backupCount = 0;
  }

  if (existsSync(manifestPath)) {
    const manifest: CompactManifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
    status.lastCompaction = manifest.lastCompaction;
    status.compactedSkills = Object.keys(manifest.skills).length;

    const totalLinesSaved = Object.values(manifest.skills).reduce(
      (sum, entry) => sum + (entry.linesBefore - entry.linesAfter),
      0
    );
    status.totalLinesSaved = totalLinesSaved;

    const strategies: Record<string, number> = {};
    for (const entry of Object.values(manifest.skills)) {
      strategies[entry.strategy] = (strategies[entry.strategy] ?? 0) + 1;
    }
    status.strategiesUsed = strategies;

    // List compacted skills with their sources
    status.skills = Object.entries(manifest.skills).map(([name, entry]) => ({
      name,
      strategy: entry.strategy,
      mergedFrom: entry.mergedFrom.map((s) => s.name),
      linesBefore: entry.linesBefore,
      linesAfter: entry.linesAfter,
      linesSaved: entry.linesBefore - entry.linesAfter,
    }));
  }

  console.log(JSON.stringify(status, null, 2));
}

main();
