/**
 * write-compact.ts - Write compacted skill files to disk with source tracking.
 *
 * Usage: npx tsx scripts/write-compact.ts <skills-dir> <skill-name> <strategy> <sources-json>
 *
 * Reads compacted content from stdin (the agent pipes its generated output).
 * Updates manifest and injects source tracking into frontmatter.
 *
 * The agent should pipe the compacted SKILL.md content to stdin.
 * sources-json is a JSON array: [{"name":"orig-a","repo":"owner/repo"},...]
 */
import { resolve, join } from "node:path";
import {
  existsSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
import matter from "gray-matter";
import type { CompactManifest, CompactedSkillEntry, CompactionStrategy } from "../src/types.js";

async function main(): Promise<void> {
  const skillsDir = process.argv[2];
  const skillName = process.argv[3];
  const strategy = process.argv[4] as CompactionStrategy;
  const sourcesJson = process.argv[5];

  if (!skillsDir || !skillName || !strategy || !sourcesJson) {
    console.error(
      "Usage: npx tsx scripts/write-compact.ts <skills-dir> <skill-name> <strategy> <sources-json>"
    );
    console.error("Pipe the compacted SKILL.md content to stdin.");
    console.error('sources-json: \'[{"name":"orig","repo":"owner/repo"}]\'');
    process.exit(1);
  }

  const dir = resolve(skillsDir);
  const skillDir = join(dir, skillName);
  let sources: Array<{ name: string; repo?: string }>;

  try {
    sources = JSON.parse(sourcesJson);
  } catch {
    console.error("Invalid sources JSON:", sourcesJson);
    process.exit(1);
  }

  // Read content from stdin
  const content = await readStdin();
  if (!content.trim()) {
    console.error("No content received on stdin. Pipe the compacted SKILL.md content.");
    process.exit(1);
  }

  // Parse the content to inject source tracking
  const { data: frontmatter, content: body } = matter(content);

  // Inject source tracking metadata
  if (!frontmatter.metadata) frontmatter.metadata = {};
  frontmatter.metadata.compacted_by = "skill-compact";
  frontmatter.metadata.compacted_at = new Date().toISOString().split("T")[0];
  frontmatter.metadata.sources = sources.map((s) => ({
    name: s.name,
    ...(s.repo ? { repo: s.repo } : {}),
  }));

  // Reconstruct the file
  const output = matter.stringify(body, frontmatter);

  // Write the skill directory
  mkdirSync(skillDir, { recursive: true });
  writeFileSync(join(skillDir, "SKILL.md"), output, "utf-8");

  // Count lines
  const linesAfter = output.split("\n").length;

  // Compute lines before from sources
  let linesBefore = 0;
  for (const source of sources) {
    const origDir = join(dir, source.name);
    const origFile = join(origDir, "SKILL.md");
    if (existsSync(origFile)) {
      linesBefore += readFileSync(origFile, "utf-8").split("\n").length;
    }
  }

  // Update manifest
  const manifestPath = join(dir, ".skill-compact", "manifest.json");
  const manifest = loadManifest(manifestPath, dir);

  const entry: CompactedSkillEntry = {
    mergedFrom: sources.map((s) => ({
      name: s.name,
      source: s.repo ?? "local",
      hash: hashContent(existsSync(join(dir, s.name, "SKILL.md"))
        ? readFileSync(join(dir, s.name, "SKILL.md"), "utf-8")
        : ""),
      lastUpdated: new Date().toISOString(),
    })),
    strategy,
    linesBefore,
    linesAfter,
    referencesCreated: [],
  };

  // Check for references/ in the output skill
  const refsDir = join(skillDir, "references");
  if (existsSync(refsDir)) {
    entry.referencesCreated = readdirSync(refsDir);
  }

  manifest.skills[skillName] = entry;
  manifest.lastCompaction = new Date().toISOString();
  saveManifest(manifestPath, manifest);

  // If strategy is merge or absorb, remove the original skill dirs (except the target)
  if (strategy === "merge" || strategy === "absorb") {
    for (const source of sources) {
      if (source.name !== skillName) {
        const origDir = join(dir, source.name);
        if (existsSync(origDir)) {
          rmSync(origDir, { recursive: true });
        }
      }
    }
  }

  const result = {
    skillName,
    strategy,
    skillDir,
    linesBefore,
    linesAfter,
    linesSaved: linesBefore - linesAfter,
    sources: sources.map((s) => s.name),
    message: `Wrote compacted skill '${skillName}' (${linesBefore} → ${linesAfter} lines, saved ${linesBefore - linesAfter})`,
  };

  console.log(JSON.stringify(result, null, 2));
}

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) {
      resolve("");
      return;
    }
    const chunks: Buffer[] = [];
    process.stdin.on("data", (chunk) => chunks.push(chunk));
    process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
  });
}

function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex").slice(0, 12);
}

function loadManifest(path: string, skillsDir: string): CompactManifest {
  if (existsSync(path)) {
    return JSON.parse(readFileSync(path, "utf-8"));
  }
  return {
    version: "1.0.0",
    lastCompaction: new Date().toISOString(),
    backupDir: "",
    config: {
      skillsDir,
      lineLimit: 500,
      tokenBudget: 5000,
    },
    skills: {},
  };
}

function saveManifest(path: string, manifest: CompactManifest): void {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, JSON.stringify(manifest, null, 2), "utf-8");
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
