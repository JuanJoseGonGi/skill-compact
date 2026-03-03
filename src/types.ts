/** Parsed representation of a single SKILL.md file */
export interface ParsedSkill {
  /** Skill directory name */
  dirName: string;
  /** Absolute path to the skill directory */
  dirPath: string;
  /** Absolute path to SKILL.md */
  filePath: string;
  /** YAML frontmatter fields */
  frontmatter: SkillFrontmatter;
  /** Markdown body (after frontmatter) */
  body: string;
  /** Total line count of SKILL.md */
  lineCount: number;
  /** Total byte size of SKILL.md */
  byteSize: number;
  /** Estimated token count (~4 chars per token) */
  tokenEstimate: number;
  /** Whether the skill has a references/ directory */
  hasReferences: boolean;
  /** Number of files in references/ */
  referenceFileCount: number;
  /** Whether the skill has a scripts/ directory */
  hasScripts: boolean;
  /** Number of files in scripts/ */
  scriptFileCount: number;
  /** Whether the skill has an assets/ directory */
  hasAssets: boolean;
  /** Extracted section headings from the body */
  sections: string[];
}

export interface SkillFrontmatter {
  name: string;
  description: string;
  license?: string;
  compatibility?: string;
  metadata?: Record<string, unknown>;
  "allowed-tools"?: string;
  [key: string]: unknown;
}

/** A cluster of skills grouped by domain similarity */
export interface SkillCluster {
  /** Cluster identifier */
  id: string;
  /** Human-readable domain label */
  domain: string;
  /** Skills in this cluster */
  skills: ParsedSkill[];
  /** Overlap score 0-1 (1 = identical descriptions) */
  overlapScore: number;
  /** Keywords shared across skills in this cluster */
  sharedKeywords: string[];
  /** Suggested compaction strategy */
  suggestedStrategy: CompactionStrategy;
}

export type CompactionStrategy =
  | "merge"
  | "absorb"
  | "extract-shared"
  | "refactor"
  | "no-op";

/** Full scan report output */
export interface ScanReport {
  /** Directory that was scanned */
  scannedDir: string;
  /** Timestamp of the scan */
  timestamp: string;
  /** All parsed skills */
  skills: ParsedSkill[];
  /** Summary statistics */
  summary: {
    totalSkills: number;
    totalLines: number;
    totalBytes: number;
    totalTokens: number;
    skillsOverLineLimit: ParsedSkill[];
    skillsWithoutReferences: ParsedSkill[];
    monolithicSkills: ParsedSkill[];
  };
}

/** Group report output */
export interface GroupReport {
  /** Directory that was scanned */
  scannedDir: string;
  /** Timestamp */
  timestamp: string;
  /** Identified clusters */
  clusters: SkillCluster[];
  /** Skills that don't belong to any cluster */
  unclustered: ParsedSkill[];
  /** Summary */
  summary: {
    totalClusters: number;
    totalClusteredSkills: number;
    totalUnclusteredSkills: number;
    highOverlapClusters: number;
  };
}

/** Source information for a skill */
export interface SkillSource {
  /** Which CLI tool manages this skill */
  manager: "openskills" | "skills-sh" | "skillshare" | "git" | "manual" | "unknown";
  /** Repository identifier (e.g. "owner/repo") */
  repo?: string;
  /** Whether the skill dir is a symlink */
  isSymlink: boolean;
  /** Symlink target (if applicable) */
  symlinkTarget?: string;
  /** Git remote URL (if applicable) */
  gitRemote?: string;
}

/** Manifest tracking all compaction decisions */
export interface CompactManifest {
  version: string;
  lastCompaction: string;
  backupDir: string;
  config: {
    skillsDir: string;
    lineLimit: number;
    tokenBudget: number;
  };
  skills: Record<string, CompactedSkillEntry>;
}

export interface CompactedSkillEntry {
  mergedFrom: Array<{
    name: string;
    source: string;
    hash: string;
    lastUpdated: string;
  }>;
  strategy: CompactionStrategy;
  linesBefore: number;
  linesAfter: number;
  referencesCreated: string[];
}
