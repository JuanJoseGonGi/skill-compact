/**
 * validate.ts - Validate all skills against the agentskills.io specification.
 *
 * Usage: npx tsx scripts/validate.ts <skills-dir>
 * Output: JSON with violations grouped by severity.
 */
import { resolve } from "node:path";
import { scanSkillsDirectory } from "../src/parser.js";
import type { ParsedSkill } from "../src/types.js";

interface Violation {
  skill: string;
  severity: "error" | "warning" | "info";
  rule: string;
  message: string;
}

const LINE_LIMIT = 500;
const TOKEN_LIMIT = 5000;
const NAME_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const NAME_MAX_LENGTH = 64;
const DESCRIPTION_MAX_LENGTH = 1024;
const MONOLITHIC_THRESHOLD = 300;

function main(): void {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: npx tsx scripts/validate.ts <skills-dir>");
    process.exit(1);
  }

  const skillsDir = resolve(dir);
  const skills = scanSkillsDirectory(skillsDir);
  const violations: Violation[] = [];

  for (const skill of skills) {
    violations.push(...validateSkill(skill));
  }

  const errors = violations.filter((v) => v.severity === "error");
  const warnings = violations.filter((v) => v.severity === "warning");
  const infos = violations.filter((v) => v.severity === "info");

  const report = {
    scannedDir: skillsDir,
    timestamp: new Date().toISOString(),
    totalSkills: skills.length,
    summary: {
      errors: errors.length,
      warnings: warnings.length,
      infos: infos.length,
      totalViolations: violations.length,
      compliantSkills: skills.length - new Set(violations.map((v) => v.skill)).size,
    },
    violations: {
      errors,
      warnings,
      infos,
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

function validateSkill(skill: ParsedSkill): Violation[] {
  const v: Violation[] = [];
  const name = skill.frontmatter.name;
  const desc = skill.frontmatter.description;

  // --- ERRORS (spec violations) ---

  // Name validation
  if (!name) {
    v.push({ skill: skill.dirName, severity: "error", rule: "name-required", message: "Missing 'name' field in frontmatter" });
  } else {
    if (name.length > NAME_MAX_LENGTH) {
      v.push({ skill: skill.dirName, severity: "error", rule: "name-length", message: `Name exceeds ${NAME_MAX_LENGTH} chars: ${name.length}` });
    }
    if (!NAME_REGEX.test(name)) {
      v.push({ skill: skill.dirName, severity: "error", rule: "name-format", message: `Name must be lowercase alphanumeric with hyphens: '${name}'` });
    }
    if (name !== skill.dirName) {
      v.push({ skill: skill.dirName, severity: "error", rule: "name-match-dir", message: `Name '${name}' does not match directory name '${skill.dirName}'` });
    }
    if (name.includes("anthropic") || name.includes("claude")) {
      v.push({ skill: skill.dirName, severity: "error", rule: "name-reserved", message: `Name contains reserved word: '${name}'` });
    }
  }

  // Description validation
  if (!desc) {
    v.push({ skill: skill.dirName, severity: "error", rule: "desc-required", message: "Missing 'description' field in frontmatter" });
  } else {
    if (desc.length > DESCRIPTION_MAX_LENGTH) {
      v.push({ skill: skill.dirName, severity: "error", rule: "desc-length", message: `Description exceeds ${DESCRIPTION_MAX_LENGTH} chars: ${desc.length}` });
    }
    if (/<[^>]+>/.test(desc)) {
      v.push({ skill: skill.dirName, severity: "error", rule: "desc-no-xml", message: "Description contains XML tags" });
    }
  }

  // --- WARNINGS (best practice violations) ---

  // Line count
  if (skill.lineCount > LINE_LIMIT) {
    v.push({ skill: skill.dirName, severity: "warning", rule: "line-limit", message: `SKILL.md exceeds ${LINE_LIMIT} lines: ${skill.lineCount}` });
  }

  // Token estimate
  if (skill.tokenEstimate > TOKEN_LIMIT) {
    v.push({ skill: skill.dirName, severity: "warning", rule: "token-limit", message: `SKILL.md exceeds ~${TOKEN_LIMIT} tokens: ~${skill.tokenEstimate}` });
  }

  // Monolithic (no progressive disclosure)
  if (skill.lineCount > MONOLITHIC_THRESHOLD && !skill.hasReferences && !skill.hasScripts) {
    v.push({ skill: skill.dirName, severity: "warning", rule: "monolithic", message: `${skill.lineCount} lines with no references/ or scripts/ - consider splitting` });
  }

  // --- INFO (quality suggestions) ---

  // Description quality
  if (desc) {
    if (desc.startsWith("I ") || desc.startsWith("You ") || desc.includes("I can")) {
      v.push({ skill: skill.dirName, severity: "info", rule: "desc-third-person", message: "Description should be in third person (not 'I can' or 'You can')" });
    }
    if (!desc.toLowerCase().includes("use when") && !desc.toLowerCase().includes("use for") && !desc.toLowerCase().includes("use this")) {
      v.push({ skill: skill.dirName, severity: "info", rule: "desc-when-to-use", message: "Description should include 'when to use' trigger keywords" });
    }
    if (desc.length < 50) {
      v.push({ skill: skill.dirName, severity: "info", rule: "desc-too-short", message: "Description is very short - consider adding more detail and trigger keywords" });
    }
  }

  // Near line limit
  if (skill.lineCount > LINE_LIMIT * 0.8 && skill.lineCount <= LINE_LIMIT) {
    v.push({ skill: skill.dirName, severity: "info", rule: "near-line-limit", message: `${skill.lineCount} lines - approaching ${LINE_LIMIT}-line limit` });
  }

  // Windows paths
  if (skill.body.includes("\\")) {
    const backslashLines = skill.body.split("\n").filter((l) => /\\\w/.test(l) && !l.includes("\\n") && !l.includes("\\t"));
    if (backslashLines.length > 0) {
      v.push({ skill: skill.dirName, severity: "info", rule: "windows-paths", message: "Possible Windows-style paths detected - use forward slashes" });
    }
  }

  return v;
}

main();
