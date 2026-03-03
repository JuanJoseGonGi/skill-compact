import { describe, it, expect } from "vitest";
import { resolve } from "node:path";
import { parseSkillFile, scanSkillsDirectory } from "../src/parser.js";

const FIXTURES_DIR = resolve(import.meta.dirname, "fixtures/sample-skills");

describe("parseSkillFile", () => {
  it("parses a valid SKILL.md file", () => {
    const skill = parseSkillFile(resolve(FIXTURES_DIR, "skill-alpha"));
    expect(skill.dirName).toBe("skill-alpha");
    expect(skill.frontmatter.name).toBe("skill-alpha");
    expect(skill.frontmatter.description).toContain("alpha testing");
    expect(skill.lineCount).toBeGreaterThan(10);
    expect(skill.byteSize).toBeGreaterThan(0);
    expect(skill.tokenEstimate).toBeGreaterThan(0);
    expect(skill.hasReferences).toBe(false);
    expect(skill.hasScripts).toBe(false);
    expect(skill.sections.length).toBeGreaterThan(0);
    expect(skill.sections).toContain("Skill Alpha");
  });

  it("extracts section headings", () => {
    const skill = parseSkillFile(resolve(FIXTURES_DIR, "skill-alpha"));
    expect(skill.sections).toContain("When to use");
    expect(skill.sections).toContain("Workflow");
    expect(skill.sections).toContain("Best Practices");
  });

  it("throws for non-existent directory", () => {
    expect(() => parseSkillFile("/nonexistent/path")).toThrow("SKILL.md not found");
  });
});

describe("scanSkillsDirectory", () => {
  it("finds all skills in a directory", () => {
    const skills = scanSkillsDirectory(FIXTURES_DIR);
    expect(skills.length).toBe(3);
    const names = skills.map((s) => s.dirName).sort();
    expect(names).toEqual(["skill-alpha", "skill-beta", "skill-gamma"]);
  });

  it("sorts skills by line count descending", () => {
    const skills = scanSkillsDirectory(FIXTURES_DIR);
    for (let i = 1; i < skills.length; i++) {
      expect(skills[i - 1].lineCount).toBeGreaterThanOrEqual(skills[i].lineCount);
    }
  });

  it("throws for non-existent directory", () => {
    expect(() => scanSkillsDirectory("/nonexistent/path")).toThrow(
      "Skills directory not found"
    );
  });
});
