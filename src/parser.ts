import matter from "gray-matter";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ParsedSkill, SkillFrontmatter } from "./types.js";

/**
 * Parse a single SKILL.md file into a structured representation.
 */
export function parseSkillFile(skillDir: string): ParsedSkill {
  const dirPath = resolve(skillDir);
  const filePath = join(dirPath, "SKILL.md");

  if (!existsSync(filePath)) {
    throw new Error(`SKILL.md not found in ${dirPath}`);
  }

  const raw = readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);
  const frontmatter = data as SkillFrontmatter;

  const lineCount = raw.split("\n").length;
  const byteSize = Buffer.byteLength(raw, "utf-8");
  const tokenEstimate = Math.ceil(byteSize / 4);

  const refsDir = join(dirPath, "references");
  const hasReferences = existsSync(refsDir) && statSync(refsDir).isDirectory();
  const referenceFileCount = hasReferences
    ? countFilesRecursive(refsDir)
    : 0;

  const scriptsDir = join(dirPath, "scripts");
  const hasScripts = existsSync(scriptsDir) && statSync(scriptsDir).isDirectory();
  const scriptFileCount = hasScripts
    ? countFilesRecursive(scriptsDir)
    : 0;

  const assetsDir = join(dirPath, "assets");
  const hasAssets = existsSync(assetsDir) && statSync(assetsDir).isDirectory();

  const sections = extractSections(content);

  return {
    dirName: dirPath.split("/").pop()!,
    dirPath,
    filePath,
    frontmatter,
    body: content,
    lineCount,
    byteSize,
    tokenEstimate,
    hasReferences,
    referenceFileCount,
    hasScripts,
    scriptFileCount,
    hasAssets,
    sections,
  };
}

/**
 * Scan a directory for all skill subdirectories containing SKILL.md.
 */
export function scanSkillsDirectory(dir: string): ParsedSkill[] {
  const dirPath = resolve(dir);
  if (!existsSync(dirPath)) {
    throw new Error(`Skills directory not found: ${dirPath}`);
  }

  const entries = readdirSync(dirPath, { withFileTypes: true });
  const skills: ParsedSkill[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    if (entry.name.startsWith(".")) continue;

    const skillDir = join(dirPath, entry.name);
    const skillFile = join(skillDir, "SKILL.md");

    if (existsSync(skillFile)) {
      try {
        skills.push(parseSkillFile(skillDir));
      } catch (err) {
        console.error(`Warning: Failed to parse ${skillDir}: ${(err as Error).message}`);
      }
    }
  }

  return skills.sort((a, b) => b.lineCount - a.lineCount);
}

/**
 * Extract markdown section headings from body content.
 */
function extractSections(body: string): string[] {
  const headingRegex = /^#{1,3}\s+(.+)$/gm;
  const sections: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = headingRegex.exec(body)) !== null) {
    sections.push(match[1].trim());
  }
  return sections;
}

/**
 * Recursively count files in a directory.
 */
function countFilesRecursive(dir: string): number {
  let count = 0;
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile()) {
      count++;
    } else if (entry.isDirectory()) {
      count += countFilesRecursive(join(dir, entry.name));
    }
  }
  return count;
}
