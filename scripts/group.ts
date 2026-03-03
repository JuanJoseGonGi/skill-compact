/**
 * group.ts - Cluster skills by domain similarity using keyword analysis.
 *
 * Usage: npx tsx scripts/group.ts <skills-dir>
 * Output: JSON with clusters, overlap scores, and suggested strategies.
 */
import { resolve } from "node:path";
import { scanSkillsDirectory } from "../src/parser.js";
import type {
  ParsedSkill,
  SkillCluster,
  GroupReport,
  CompactionStrategy,
} from "../src/types.js";

/** Stopwords to ignore in keyword extraction */
const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for",
  "of", "with", "by", "from", "is", "are", "was", "were", "be", "been",
  "being", "have", "has", "had", "do", "does", "did", "will", "would",
  "could", "should", "may", "might", "shall", "can", "this", "that",
  "these", "those", "it", "its", "use", "when", "user", "also", "not",
  "as", "if", "about", "into", "such", "using", "used", "uses",
  "mentions", "asks", "wants", "says", "see", "set", "up", "out",
  "any", "all", "each", "every", "both", "other", "more", "most",
  "than", "then", "just", "only", "very", "too", "so", "no", "nor",
]);

/** Minimum cluster size */
const MIN_CLUSTER_SIZE = 2;
/** Minimum Jaccard similarity to consider two skills related */
const SIMILARITY_THRESHOLD = 0.15;

function main(): void {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: npx tsx scripts/group.ts <skills-dir>");
    process.exit(1);
  }

  const skillsDir = resolve(dir);
  const skills = scanSkillsDirectory(skillsDir);

  // Extract keywords for each skill
  const skillKeywords = new Map<string, Set<string>>();
  for (const skill of skills) {
    const keywords = extractKeywords(skill);
    skillKeywords.set(skill.dirName, keywords);
  }

  // Build similarity matrix
  const similarities = new Map<string, Map<string, number>>();
  for (const a of skills) {
    const row = new Map<string, number>();
    const kwA = skillKeywords.get(a.dirName)!;
    for (const b of skills) {
      if (a.dirName === b.dirName) continue;
      const kwB = skillKeywords.get(b.dirName)!;
      const sim = jaccardSimilarity(kwA, kwB);
      if (sim > 0) row.set(b.dirName, sim);
    }
    similarities.set(a.dirName, row);
  }

  // Greedy clustering: group skills with similarity above threshold
  const clustered = new Set<string>();
  const clusters: SkillCluster[] = [];

  // Sort skills by number of high-similarity connections (most connected first)
  const connectionCounts = skills
    .map((s) => ({
      skill: s,
      connections: Array.from(similarities.get(s.dirName)?.entries() ?? [])
        .filter(([, sim]) => sim >= SIMILARITY_THRESHOLD).length,
    }))
    .sort((a, b) => b.connections - a.connections);

  for (const { skill } of connectionCounts) {
    if (clustered.has(skill.dirName)) continue;

    const neighbors = Array.from(
      similarities.get(skill.dirName)?.entries() ?? []
    )
      .filter(([name, sim]) => sim >= SIMILARITY_THRESHOLD && !clustered.has(name))
      .sort(([, a], [, b]) => b - a);

    if (neighbors.length < MIN_CLUSTER_SIZE - 1) continue;

    const clusterSkills = [skill];
    clustered.add(skill.dirName);

    for (const [neighborName] of neighbors) {
      if (clustered.has(neighborName)) continue;
      const neighborSkill = skills.find((s) => s.dirName === neighborName);
      if (neighborSkill) {
        clusterSkills.push(neighborSkill);
        clustered.add(neighborName);
      }
    }

    if (clusterSkills.length < MIN_CLUSTER_SIZE) {
      // Unclustered - remove from clustered set
      for (const s of clusterSkills) clustered.delete(s.dirName);
      continue;
    }

    // Compute cluster-level metrics
    const allKeywords = clusterSkills.map((s) => skillKeywords.get(s.dirName)!);
    const sharedKeywords = intersectAll(allKeywords);
    const overlapScore = computeClusterOverlap(clusterSkills, skillKeywords);
    const domain = inferDomain(clusterSkills, sharedKeywords);
    const suggestedStrategy = suggestStrategy(clusterSkills, overlapScore);

    clusters.push({
      id: `cluster-${clusters.length + 1}`,
      domain,
      skills: clusterSkills,
      overlapScore: Math.round(overlapScore * 100) / 100,
      sharedKeywords: Array.from(sharedKeywords).slice(0, 15),
      suggestedStrategy,
    });
  }

  const unclustered = skills.filter((s) => !clustered.has(s.dirName));

  const report: GroupReport = {
    scannedDir: skillsDir,
    timestamp: new Date().toISOString(),
    clusters: clusters
      .sort((a, b) => b.overlapScore - a.overlapScore)
      .map((c) => ({
        ...c,
        skills: c.skills.map((s) => ({
          ...s,
          body: `[${s.lineCount} lines]`,
        })),
      })),
    unclustered: unclustered.map((s) => ({
      ...s,
      body: `[${s.lineCount} lines]`,
    })),
    summary: {
      totalClusters: clusters.length,
      totalClusteredSkills: skills.length - unclustered.length,
      totalUnclusteredSkills: unclustered.length,
      highOverlapClusters: clusters.filter((c) => c.overlapScore > 0.3).length,
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

/**
 * Extract meaningful keywords from a skill's name, description, and section headings.
 */
function extractKeywords(skill: ParsedSkill): Set<string> {
  const text = [
    skill.dirName.replace(/-/g, " "),
    skill.frontmatter.name?.replace(/-/g, " ") ?? "",
    skill.frontmatter.description ?? "",
    ...skill.sections,
  ].join(" ");

  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));

  return new Set(words);
}

/**
 * Jaccard similarity between two keyword sets.
 */
function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  const intersection = new Set([...a].filter((x) => b.has(x)));
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

/**
 * Find keywords shared across ALL sets.
 */
function intersectAll(sets: Set<string>[]): Set<string> {
  if (sets.length === 0) return new Set();
  let result = new Set(sets[0]);
  for (let i = 1; i < sets.length; i++) {
    result = new Set([...result].filter((x) => sets[i].has(x)));
  }
  return result;
}

/**
 * Average pairwise similarity within a cluster.
 */
function computeClusterOverlap(
  skills: ParsedSkill[],
  keywordsMap: Map<string, Set<string>>
): number {
  if (skills.length < 2) return 0;
  let total = 0;
  let pairs = 0;
  for (let i = 0; i < skills.length; i++) {
    for (let j = i + 1; j < skills.length; j++) {
      const kwA = keywordsMap.get(skills[i].dirName)!;
      const kwB = keywordsMap.get(skills[j].dirName)!;
      total += jaccardSimilarity(kwA, kwB);
      pairs++;
    }
  }
  return pairs > 0 ? total / pairs : 0;
}

/**
 * Infer a human-readable domain label from cluster contents.
 */
function inferDomain(skills: ParsedSkill[], sharedKeywords: Set<string>): string {
  // Use the most common keyword-based prefix from skill names
  const nameParts = skills.map((s) => s.dirName.split("-"));
  const prefixCounts = new Map<string, number>();
  for (const parts of nameParts) {
    if (parts.length > 0) {
      const prefix = parts[0];
      prefixCounts.set(prefix, (prefixCounts.get(prefix) ?? 0) + 1);
    }
  }
  const topPrefix = Array.from(prefixCounts.entries())
    .sort(([, a], [, b]) => b - a)[0];

  if (topPrefix && topPrefix[1] >= Math.ceil(skills.length / 2)) {
    return topPrefix[0].charAt(0).toUpperCase() + topPrefix[0].slice(1);
  }

  // Fall back to shared keywords
  const kwArray = Array.from(sharedKeywords);
  if (kwArray.length > 0) {
    return kwArray.slice(0, 3).join(" / ");
  }

  return skills.map((s) => s.dirName).join(" + ");
}

/**
 * Suggest a compaction strategy based on cluster properties.
 */
function suggestStrategy(
  skills: ParsedSkill[],
  overlapScore: number
): CompactionStrategy {
  const totalLines = skills.reduce((sum, s) => sum + s.lineCount, 0);
  const maxLines = Math.max(...skills.map((s) => s.lineCount));
  const minLines = Math.min(...skills.map((s) => s.lineCount));

  // If one skill is much larger than the others, suggest absorb
  if (maxLines > minLines * 3 && skills.length <= 4) {
    return "absorb";
  }

  // High overlap and moderate size: merge
  if (overlapScore > 0.25 && totalLines < 1000) {
    return "merge";
  }

  // High overlap but large total: extract shared
  if (overlapScore > 0.2 && totalLines >= 1000) {
    return "extract-shared";
  }

  // Low overlap: probably just need individual refactoring
  if (overlapScore < 0.15) {
    const hasMonolithic = skills.some(
      (s) => s.lineCount > 300 && !s.hasReferences
    );
    return hasMonolithic ? "refactor" : "no-op";
  }

  return "extract-shared";
}

main();
