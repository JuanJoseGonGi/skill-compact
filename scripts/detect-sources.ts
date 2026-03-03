/**
 * detect-sources.ts - Detect where each skill was installed from.
 *
 * Usage: npx tsx scripts/detect-sources.ts <skills-dir>
 *
 * Checks for:
 * - openskills: ~/.openskills/ config, registry metadata
 * - skills.sh: ~/.config/skills/ symlinks and manifest
 * - skillshare: ~/.config/skillshare/skills/ symlinks
 * - git: .git directory in skills dir or git remote in parent
 * - manual: everything else
 *
 * Outputs JSON mapping skill name → SkillSource.
 */
import { resolve, join, basename } from "node:path";
import {
  existsSync,
  readdirSync,
  lstatSync,
  readlinkSync,
  readFileSync,
} from "node:fs";
import { execSync } from "node:child_process";
import type { SkillSource } from "../src/types.js";

interface SourceReport {
  scannedDir: string;
  timestamp: string;
  sources: Record<string, SkillSource>;
  summary: {
    total: number;
    byManager: Record<string, number>;
  };
}

function main(): void {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: npx tsx scripts/detect-sources.ts <skills-dir>");
    process.exit(1);
  }

  const skillsDir = resolve(dir);
  if (!existsSync(skillsDir)) {
    console.error(`Directory not found: ${skillsDir}`);
    process.exit(1);
  }

  const sources: Record<string, SkillSource> = {};
  const entries = readdirSync(skillsDir, { withFileTypes: true });

  // Gather context about known manager paths
  const openskillsConfig = detectOpenskillsConfig();
  const skillsShConfig = detectSkillsShConfig();
  const skillshareConfig = detectSkillshareConfig();
  const gitRemote = detectGitRemote(skillsDir);

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const skillPath = join(skillsDir, entry.name);

    // Only process directories and symlinks
    const stat = lstatSync(skillPath);
    if (!stat.isDirectory() && !stat.isSymbolicLink()) continue;

    // Check if SKILL.md exists
    const skillFile = join(skillPath, "SKILL.md");
    if (!existsSync(skillFile)) continue;

    sources[entry.name] = detectSource(
      entry.name,
      skillPath,
      stat.isSymbolicLink(),
      openskillsConfig,
      skillsShConfig,
      skillshareConfig,
      gitRemote
    );
  }

  // Build summary
  const byManager: Record<string, number> = {};
  for (const source of Object.values(sources)) {
    byManager[source.manager] = (byManager[source.manager] ?? 0) + 1;
  }

  const report: SourceReport = {
    scannedDir: skillsDir,
    timestamp: new Date().toISOString(),
    sources,
    summary: {
      total: Object.keys(sources).length,
      byManager,
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

function detectSource(
  name: string,
  skillPath: string,
  isSymlink: boolean,
  openskillsConfig: OpenskillsConfig | null,
  skillsShConfig: SkillsShConfig | null,
  skillshareConfig: SkillshareConfig | null,
  gitRemote: string | null
): SkillSource {
  const symlinkTarget = isSymlink ? readlinkSync(skillPath) : undefined;

  // 1. Check if it's a skillshare symlink
  if (isSymlink && symlinkTarget) {
    if (symlinkTarget.includes("skillshare")) {
      return {
        manager: "skillshare",
        isSymlink: true,
        symlinkTarget,
        repo: extractRepoFromPath(symlinkTarget),
      };
    }
  }

  // 2. Check if it's a skills.sh symlink
  if (isSymlink && symlinkTarget) {
    if (
      symlinkTarget.includes(".config/skills") ||
      symlinkTarget.includes("skills-store")
    ) {
      return {
        manager: "skills-sh",
        isSymlink: true,
        symlinkTarget,
        repo: extractRepoFromPath(symlinkTarget),
      };
    }
  }

  // 3. Check skills.sh manifest for this skill
  if (skillsShConfig?.manifest) {
    const entry = skillsShConfig.manifest[name];
    if (entry) {
      return {
        manager: "skills-sh",
        isSymlink,
        symlinkTarget,
        repo: entry.repo,
      };
    }
  }

  // 4. Check openskills registry
  if (openskillsConfig?.registry) {
    const entry = openskillsConfig.registry[name];
    if (entry) {
      return {
        manager: "openskills",
        isSymlink,
        symlinkTarget,
        repo: entry.repo,
      };
    }
  }

  // 5. Check if skill directory has its own .git
  const skillGitDir = join(skillPath, ".git");
  if (existsSync(skillGitDir)) {
    const remote = getGitRemote(skillPath);
    return {
      manager: "git",
      isSymlink,
      symlinkTarget,
      gitRemote: remote ?? undefined,
      repo: remote ? extractRepoFromUrl(remote) : undefined,
    };
  }

  // 6. Check if parent skills dir is a git repo (all skills share the repo)
  if (gitRemote) {
    return {
      manager: "git",
      isSymlink,
      symlinkTarget,
      gitRemote,
      repo: extractRepoFromUrl(gitRemote),
    };
  }

  // 7. Check SKILL.md frontmatter for source metadata
  const skillFile = join(skillPath, "SKILL.md");
  try {
    const content = readFileSync(skillFile, "utf-8");
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    if (frontmatterMatch) {
      const fm = frontmatterMatch[1];
      // Look for compacted_by or source metadata
      if (fm.includes("compacted_by: skill-compact")) {
        const repoMatch = fm.match(/repo:\s*(.+)/);
        return {
          manager: "manual",
          isSymlink,
          symlinkTarget,
          repo: repoMatch?.[1]?.trim(),
        };
      }
    }
  } catch {
    // Ignore parse errors
  }

  // 8. Default: unknown/manual
  return {
    manager: isSymlink ? "unknown" : "manual",
    isSymlink,
    symlinkTarget,
  };
}

// --- Manager config detection ---

interface OpenskillsConfig {
  registry: Record<string, { repo: string; version?: string }>;
}

function detectOpenskillsConfig(): OpenskillsConfig | null {
  const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
  const paths = [
    join(home, ".openskills", "registry.json"),
    join(home, ".config", "openskills", "registry.json"),
  ];

  for (const p of paths) {
    if (existsSync(p)) {
      try {
        return { registry: JSON.parse(readFileSync(p, "utf-8")) };
      } catch {
        continue;
      }
    }
  }
  return null;
}

interface SkillsShConfig {
  manifest: Record<string, { repo: string; path?: string }>;
}

function detectSkillsShConfig(): SkillsShConfig | null {
  const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
  const paths = [
    join(home, ".config", "skills", "manifest.json"),
    join(home, ".skills", "manifest.json"),
  ];

  for (const p of paths) {
    if (existsSync(p)) {
      try {
        return { manifest: JSON.parse(readFileSync(p, "utf-8")) };
      } catch {
        continue;
      }
    }
  }
  return null;
}

interface SkillshareConfig {
  dir: string;
}

function detectSkillshareConfig(): SkillshareConfig | null {
  const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
  const dir = join(home, ".config", "skillshare", "skills");
  if (existsSync(dir)) {
    return { dir };
  }
  return null;
}

// --- Git helpers ---

function detectGitRemote(dir: string): string | null {
  return getGitRemote(dir);
}

function getGitRemote(dir: string): string | null {
  try {
    const result = execSync("git remote get-url origin", {
      cwd: dir,
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
    return result || null;
  } catch {
    return null;
  }
}

function extractRepoFromUrl(url: string): string | undefined {
  // Handle SSH: git@github.com:owner/repo.git
  const sshMatch = url.match(/git@[^:]+:(.+?)(?:\.git)?$/);
  if (sshMatch) return sshMatch[1];

  // Handle HTTPS: https://github.com/owner/repo.git
  const httpsMatch = url.match(/github\.com\/(.+?)(?:\.git)?$/);
  if (httpsMatch) return httpsMatch[1];

  // Handle other git hosts generically
  const genericMatch = url.match(/[/:]([\w-]+\/[\w.-]+?)(?:\.git)?$/);
  if (genericMatch) return genericMatch[1];

  return undefined;
}

function extractRepoFromPath(symlinkPath: string): string | undefined {
  // Attempt to extract an owner/repo pattern from the path
  // e.g. /home/user/.config/skillshare/skills/owner/repo/skill-name
  const parts = symlinkPath.split("/");
  for (let i = 0; i < parts.length - 1; i++) {
    if (
      parts[i] &&
      parts[i + 1] &&
      !parts[i].startsWith(".") &&
      !["home", "Users", "config", "skills", "skillshare", "openskills"].includes(parts[i])
    ) {
      // Heuristic: two consecutive non-system path components might be owner/repo
      if (parts[i].match(/^[\w-]+$/) && parts[i + 1].match(/^[\w.-]+$/)) {
        return `${parts[i]}/${parts[i + 1]}`;
      }
    }
  }
  return undefined;
}

main();
