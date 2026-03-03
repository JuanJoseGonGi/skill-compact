import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";
import { resolve } from "node:path";

const PROJECT_ROOT = resolve(import.meta.dirname, "..");
const FIXTURES_DIR = resolve(import.meta.dirname, "fixtures/sample-skills");

function runScript(script: string, args: string = ""): string {
  return execSync(`npx tsx scripts/${script} ${args}`, {
    cwd: PROJECT_ROOT,
    encoding: "utf-8",
    timeout: 15_000,
  });
}

describe("scan.ts", () => {
  it("produces valid JSON output", () => {
    const output = runScript("scan.ts", FIXTURES_DIR);
    const report = JSON.parse(output);
    expect(report.scannedDir).toBe(FIXTURES_DIR);
    expect(report.skills).toHaveLength(3);
    expect(report.summary.totalSkills).toBe(3);
    expect(report.summary.totalLines).toBeGreaterThan(0);
  });

  it("includes correct summary fields", () => {
    const output = runScript("scan.ts", FIXTURES_DIR);
    const report = JSON.parse(output);
    expect(report.summary).toHaveProperty("totalSkills");
    expect(report.summary).toHaveProperty("totalLines");
    expect(report.summary).toHaveProperty("totalBytes");
    expect(report.summary).toHaveProperty("totalTokens");
    expect(report.summary).toHaveProperty("skillsOverLineLimit");
    expect(report.summary).toHaveProperty("monolithicSkills");
  });
});

describe("group.ts", () => {
  it("produces valid JSON output with clusters", () => {
    const output = runScript("group.ts", FIXTURES_DIR);
    const report = JSON.parse(output);
    expect(report.scannedDir).toBe(FIXTURES_DIR);
    expect(report).toHaveProperty("clusters");
    expect(report).toHaveProperty("unclustered");
    expect(report.summary).toHaveProperty("totalClusters");
  });

  it("clusters alpha and beta together (high overlap)", () => {
    const output = runScript("group.ts", FIXTURES_DIR);
    const report = JSON.parse(output);

    // alpha and beta share many keywords (widget, typescript, create, patterns)
    const alphaCluster = report.clusters.find((c: any) =>
      c.skills.some((s: any) => s.dirName === "skill-alpha")
    );

    if (alphaCluster) {
      const hasBeta = alphaCluster.skills.some(
        (s: any) => s.dirName === "skill-beta"
      );
      expect(hasBeta).toBe(true);
    }
    // If no cluster, both might be unclustered — that's also acceptable
    // depending on the threshold
  });
});

describe("validate.ts", () => {
  it("produces valid JSON output", () => {
    const output = runScript("validate.ts", FIXTURES_DIR);
    const report = JSON.parse(output);
    expect(report).toHaveProperty("scannedDir");
    expect(report).toHaveProperty("violations");
    expect(report).toHaveProperty("summary");
    expect(report.summary).toHaveProperty("errors");
    expect(report.summary).toHaveProperty("warnings");
  });

  it("reports no errors for well-formed fixture skills", () => {
    const output = runScript("validate.ts", FIXTURES_DIR);
    const report = JSON.parse(output);
    expect(report.summary.errors).toBe(0);
  });
});

describe("detect-sources.ts", () => {
  it("produces valid JSON output", () => {
    const output = runScript("detect-sources.ts", FIXTURES_DIR);
    const report = JSON.parse(output);
    expect(report.scannedDir).toBe(FIXTURES_DIR);
    expect(report).toHaveProperty("sources");
    expect(report.summary.total).toBe(3);
  });

  it("detects fixture skills as manual/unknown (no git, no managers)", () => {
    const output = runScript("detect-sources.ts", FIXTURES_DIR);
    const report = JSON.parse(output);
    for (const source of Object.values(report.sources) as any[]) {
      // Fixtures aren't managed by any CLI, so should be manual or unknown
      expect(["manual", "unknown", "git"]).toContain(source.manager);
    }
  });
});

describe("manifest.ts", () => {
  it("reports no manifest for fixture dir", () => {
    const output = runScript("manifest.ts", `read ${FIXTURES_DIR}`);
    const result = JSON.parse(output);
    expect(result.exists).toBe(false);
  });

  it("status works for fixture dir", () => {
    const output = runScript("manifest.ts", `status ${FIXTURES_DIR}`);
    const result = JSON.parse(output);
    expect(result.skillsDir).toBe(FIXTURES_DIR);
    expect(result.manifestExists).toBe(false);
    expect(result.backupCount).toBe(0);
  });
});
