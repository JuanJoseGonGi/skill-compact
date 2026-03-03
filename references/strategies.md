# Compaction Strategies

Detailed instructions for each compaction strategy.

## Strategy: merge

**When to use**: Two or more skills have overlapping domain AND significant content duplication (>30% shared content).

**Process**:
1. Identify the larger/more comprehensive skill as the base
2. Read both skills fully and identify:
   - Content that appears in both (duplicated)
   - Content unique to skill A
   - Content unique to skill B
3. Create a new SKILL.md that:
   - Uses the most descriptive name (or a new combined name)
   - Combines descriptions, covering all trigger keywords from both
   - Includes all unique content from both skills
   - Includes duplicated content only once
   - Moves detailed content to references/ if the result exceeds 300 lines
4. Delete the old skill directories
5. Update the manifest with the merge mapping

**Frontmatter template for merged skill**:
```yaml
---
name: merged-skill-name
description: Combined description covering both originals...
metadata:
  compacted_by: skill-compact
  compacted_at: YYYY-MM-DD
  sources:
    - name: original-skill-a
      repo: owner/repo-a
    - name: original-skill-b
      repo: owner/repo-b
---
```

**Example**: `12-principles-of-animation` + `to-spring-or-not-to-spring` → `animation-audit`

## Strategy: absorb

**When to use**: A small skill (<100 lines) is a subset of a larger skill. The small skill's content is already partially covered by the larger one.

**Process**:
1. Read both skills fully
2. Identify what the small skill adds that the large skill doesn't have
3. Add the unique content as a new reference file in the larger skill's directory: `references/<absorbed-skill-name>.md`
4. Update the larger skill's SKILL.md to link to the new reference
5. Delete the absorbed skill's directory
6. Update the manifest

**Example**: `vue-router-best-practices` (23 lines) absorbed into `vue-best-practices` as `references/router-patterns.md`

## Strategy: extract-shared

**When to use**: A group of skills (3+) share significant structural boilerplate (same template, same output format, same assessment flow) but each has genuinely unique domain content.

**Process**:
1. Read all skills in the group
2. Identify the shared template sections (often: assessment flow, output format, measurement framework)
3. Create a shared reference file that each skill can point to:
   - Place it in a location accessible to all (e.g., a new `shared-references/` skill or in each skill's own references/)
4. Strip the shared boilerplate from each skill's SKILL.md
5. Add a link to the shared reference at the appropriate point
6. Each skill retains only its unique domain-specific content
7. Update the manifest

**Important**: Since skills are isolated directories, the shared reference must either:
- Be duplicated into each skill's references/ (pragmatic, maintains independence)
- Be placed in a new "framework" skill that others reference by name (cleaner, but adds dependency)

**Example**: 6 CRO skills share ~30% assessment/output template → extract into `references/cro-framework.md` within each skill

## Strategy: refactor

**When to use**: A single skill exceeds 300 lines and has no references/ directory. The content is valid but monolithic.

**Process**:
1. Read the full SKILL.md
2. Identify sections that are:
   - Detailed examples → move to `references/examples.md`
   - Experiment ideas / playbooks → move to `references/playbooks.md`
   - Detailed templates → move to `references/templates.md`
   - Domain-specific catalogs → move to `references/<domain>.md`
3. Replace extracted sections with links: `See [examples.md](references/examples.md)`
4. Ensure the SKILL.md body remains a coherent overview/navigation guide
5. Target: SKILL.md under 250 lines, with references/ handling the rest
6. Update the manifest

**Example**: `popup-cro` (453 lines) → 200-line SKILL.md + `references/experiments.md` + `references/trigger-strategies.md`

## Strategy: no-op

**When to use**: The skill is already well-structured, under line limits, and uses progressive disclosure appropriately.

**Process**: No changes. Record in manifest that this skill was reviewed and found compliant.

## Post-Compaction Checklist

After applying any strategy:

- [ ] New SKILL.md is under 500 lines
- [ ] Frontmatter has valid name (lowercase, hyphens, max 64 chars)
- [ ] Frontmatter has specific third-person description with "when to use"
- [ ] Frontmatter includes `metadata.sources` listing original skills
- [ ] References are one level deep (no chains)
- [ ] Reference files have descriptive names
- [ ] Consistent terminology throughout
- [ ] No time-sensitive information
- [ ] All code examples are correct and minimal
- [ ] The skill's description still matches its content after compaction
