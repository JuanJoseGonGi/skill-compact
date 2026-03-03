# Prompt: Execute Compaction

Use this template when generating the actual compacted output.

## Instructions

Apply the "{strategy}" strategy to the following skills:

{For each skill: name, full SKILL.md content}

Generate the compacted output following these rules:

### For "merge" strategy:
1. Create a single SKILL.md that combines all unique content
2. Include duplicated content only once
3. Use the most comprehensive version of any shared section
4. Update the name and description to cover all original skills
5. If result exceeds 300 lines, move detailed sections to references/
6. Add `metadata.sources` listing all original skills

### For "absorb" strategy:
1. Identify the base skill (largest/most comprehensive)
2. Extract unique content from the absorbed skill
3. Create a reference file: `references/{absorbed-name}.md`
4. Add a link from the base skill's SKILL.md to the new reference
5. Update the base skill's description to cover the absorbed skill's triggers
6. Add `metadata.sources` listing the absorbed skill

### For "extract-shared" strategy:
1. Identify the shared template/boilerplate sections
2. Create `references/{shared-name}.md` with the shared content
3. In each skill's SKILL.md, replace the shared sections with a link
4. Each skill keeps only its unique domain content + the link
5. Add `metadata.sources` to each skill (self-referencing, noting the extraction)

### For "refactor" strategy:
1. Identify sections suitable for extraction (examples, playbooks, catalogs, templates)
2. Create appropriate reference files in references/
3. Replace extracted sections with descriptive links
4. Keep SKILL.md as a coherent overview with navigation
5. Target: under 250 lines for the body

## Output Format

For each file to be created or modified, output:

```
=== FILE: <relative-path> ===
<full file content>
=== END FILE ===
```

For each file/directory to be deleted:

```
=== DELETE: <relative-path> ===
```

Include the manifest entry for the compacted skill:

```json
{
  "strategy": "...",
  "mergedFrom": [...],
  "linesBefore": N,
  "linesAfter": N,
  "referencesCreated": [...]
}
```
