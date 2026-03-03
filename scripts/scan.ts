/**
 * scan.ts - Scan a skills directory and output a structured JSON report.
 *
 * Usage: npx tsx scripts/scan.ts <skills-dir>
 * Output: JSON to stdout with all skills, statistics, and violations.
 */
import { resolve } from "node:path";
import { scanSkillsDirectory } from "../src/parser.js";
import type { ScanReport } from "../src/types.js";

const LINE_LIMIT = 500;
const MONOLITHIC_THRESHOLD = 300;

function main(): void {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: npx tsx scripts/scan.ts <skills-dir>");
    console.error("Example: npx tsx scripts/scan.ts ~/.claude/skills");
    process.exit(1);
  }

  const skillsDir = resolve(dir);
  const skills = scanSkillsDirectory(skillsDir);

  const totalLines = skills.reduce((sum, s) => sum + s.lineCount, 0);
  const totalBytes = skills.reduce((sum, s) => sum + s.byteSize, 0);
  const totalTokens = skills.reduce((sum, s) => sum + s.tokenEstimate, 0);

  const skillsOverLineLimit = skills.filter((s) => s.lineCount > LINE_LIMIT);
  const skillsWithoutReferences = skills.filter(
    (s) => !s.hasReferences && !s.hasScripts
  );
  const monolithicSkills = skills.filter(
    (s) => s.lineCount > MONOLITHIC_THRESHOLD && !s.hasReferences && !s.hasScripts
  );

  const report: ScanReport = {
    scannedDir: skillsDir,
    timestamp: new Date().toISOString(),
    skills: skills.map((s) => ({
      ...s,
      // Strip the full body from the report to keep output manageable.
      // Agents can read individual SKILL.md files if they need the body.
      body: `[${s.lineCount} lines - read ${s.filePath} for full content]`,
    })),
    summary: {
      totalSkills: skills.length,
      totalLines,
      totalBytes,
      totalTokens,
      skillsOverLineLimit,
      skillsWithoutReferences,
      monolithicSkills,
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

main();
