# Compaction Best Practices

Rules derived from the agentskills.io specification and Anthropic's skill authoring guide.

## Line and Token Limits

- SKILL.md body: **under 500 lines** (spec recommendation)
- SKILL.md body: **under 5000 tokens** (spec recommendation for Level 2 content)
- Frontmatter metadata (Level 1): ~100 tokens per skill
- If approaching the limit, split into reference files

## Progressive Disclosure

Three levels of content loading:

1. **Level 1 (always loaded)**: YAML frontmatter only. Keep name + description concise.
2. **Level 2 (loaded when triggered)**: SKILL.md body. This is the main instruction set.
3. **Level 3 (loaded as needed)**: Files in references/, scripts/, assets/. Only loaded when the agent reads them.

### When to extract into references/

- Detailed API docs or technical references
- Long example collections
- Domain-specific lookup tables or schemas
- Template content shared across workflows
- Experiment ideas, detailed playbooks
- Any section that's only needed for a subset of tasks

### Reference file guidelines

- Keep references **one level deep** from SKILL.md (no nested chains)
- Name files descriptively: `form-validation-rules.md` not `doc2.md`
- Include a table of contents in files over 100 lines
- Link from SKILL.md with relative paths: `See [FORMS.md](references/FORMS.md)`

## Frontmatter Rules

### name field
- Max 64 characters
- Lowercase letters, numbers, and hyphens only
- Must not start or end with hyphen
- No consecutive hyphens
- Must match parent directory name
- Cannot contain "anthropic" or "claude"

### description field
- Max 1024 characters, non-empty
- **Third person** (not "I can help" or "You can use")
- Include BOTH what the skill does AND when to use it
- Include specific keywords and trigger terms
- Cannot contain XML tags

## Content Rules

### Conciseness
- Default assumption: Claude is smart. Only add what it doesn't already know.
- Challenge each paragraph: does this justify its token cost?
- Prefer code examples over explanations of concepts

### Terminology
- Choose one term and use it consistently
- Bad: mix "API endpoint", "URL", "API route"
- Good: always "API endpoint"

### No time-sensitive information
- Avoid "as of 2025" or "before August"
- Use "current" / "deprecated" sections instead

### Defaults over options
- Provide ONE recommended approach, not a menu of choices
- Mention alternatives only when the default genuinely doesn't work

## Structural Duplication Patterns

Common patterns that indicate compaction opportunities:

### Shared template structure
Multiple skills following the same structural template (same section headings, same output format, same assessment flow). Extract the shared template into a reference file.

### Copy-pasted paragraphs
Identical or near-identical paragraphs appearing in multiple skills. Factor out into a shared reference.

### Overlapping code examples
Same code snippets (especially config blocks, setup code) repeated across skills. Consolidate into one skill or shared reference.

### Subset relationships
Small skill (< 60 lines) that covers a topic already addressed by a larger skill. Absorb into the larger skill as a reference file.

### Hub-and-spoke redundancy
Multiple skills that reference each other but share foundational content. Create a hub skill with the shared foundation, keep spokes focused on their unique contribution.
