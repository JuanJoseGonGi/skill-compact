# skill-compact

Analyze, deduplicate, and restructure agent skills following the [agentskills.io](https://agentskills.io) specification.

`skill-compact` is itself an agent skill — the hosting agent (Claude Code, Cursor, Gemini CLI, etc.) provides the LLM intelligence, while the skill provides the workflow, scripts, and reference material. No separate API key needed.

## Install

### As a skill (recommended)

Copy this directory into your agent's skills folder:

```bash
# Claude Code
cp -r skill-compact ~/.claude/skills/skill-compact

# Or via openskills
npx openskills install skill-compact

# Or via skills.sh
npx skills add skill-compact
```

### For development

```bash
git clone <repo-url> && cd skill-compact
npm install
npm run build
```

## What it does

When you have dozens of installed agent skills, they accumulate duplication and bloat. `skill-compact`:

1. **Scans** your skills directory and reports line counts, token estimates, and structure
2. **Clusters** skills by domain similarity using keyword overlap (Jaccard)
3. **Compacts** skills using 5 strategies (merge, absorb, extract-shared, refactor, no-op)
4. **Validates** output against the agentskills.io spec (<500 lines, <5000 tokens)
5. **Tracks sources** so you can update from upstream (openskills, skills.sh, skillshare, git) and re-compact

## Compaction strategies

| Strategy | When | Example |
|----------|------|---------|
| **merge** | 2+ skills with >30% content duplication | Two animation audit skills → one |
| **absorb** | Small skill is subset of larger one | Router practices → reference in framework skill |
| **extract-shared** | Group shares boilerplate | 6 CRO skills share template → shared reference file |
| **refactor** | Single skill >300 lines, no references/ | Monolithic skill → body + reference files |
| **no-op** | Already well-structured | No changes |

## Scripts

All scripts are run with `npx tsx` and output JSON:

```bash
# Phase 1: Scan all skills
npx tsx scripts/scan.ts ~/.claude/skills

# Phase 2: Cluster by domain
npx tsx scripts/group.ts ~/.claude/skills

# Phase 3: Backup before changes
npx tsx scripts/backup.ts ~/.claude/skills

# Phase 3: Write compacted skill (pipe content to stdin)
echo "<compacted content>" | npx tsx scripts/write-compact.ts ~/.claude/skills my-skill merge '[{"name":"a"},{"name":"b"}]'

# Phase 4: Validate compliance
npx tsx scripts/validate.ts ~/.claude/skills

# Phase 5: Detect sources
npx tsx scripts/detect-sources.ts ~/.claude/skills

# Update from upstream and check for changes
npx tsx scripts/update-sources.ts ~/.claude/skills

# Restore from backup
npx tsx scripts/restore.ts ~/.claude/skills [backup-name]

# View manifest
npx tsx scripts/manifest.ts status ~/.claude/skills
```

## How it works as a skill

When an agent loads `SKILL.md`, it follows this workflow:

1. Run `scan.ts` to inventory all skills
2. Run `group.ts` to find overlapping clusters
3. For each cluster, the agent reads reference materials (`references/strategies.md`, `references/prompts/`) and applies the appropriate compaction strategy
4. The agent generates compacted SKILL.md content and pipes it to `write-compact.ts`
5. Run `validate.ts` to ensure spec compliance
6. Run `detect-sources.ts` to record provenance

The agent is the LLM — it reads the strategies, analyzes the content, and generates the compacted output. The scripts handle file I/O, backup, validation, and source tracking.

## Project structure

```
skill-compact/
├── SKILL.md                    # The skill workflow (what agents read)
├── references/
│   ├── best-practices.md       # Compaction rules from agentskills.io spec
│   ├── strategies.md           # Detailed strategy definitions
│   ├── spec-checklist.md       # Validation checklist
│   └── prompts/
│       ├── analyze-cluster.md  # Prompt template for cluster analysis
│       └── execute-compact.md  # Prompt template for compaction
├── scripts/
│   ├── scan.ts                 # Scan skills directory → JSON report
│   ├── group.ts                # Cluster by keyword similarity
│   ├── backup.ts               # Timestamped backup
│   ├── restore.ts              # Restore from backup
│   ├── write-compact.ts        # Write compacted files + manifest
│   ├── manifest.ts             # Read/write manifest
│   ├── validate.ts             # Spec compliance validation
│   ├── detect-sources.ts       # Detect openskills/skills.sh/git sources
│   └── update-sources.ts       # Pull updates, detect changes
└── src/
    ├── types.ts                # TypeScript interfaces
    └── parser.ts               # SKILL.md parser + directory scanner
```

## Requirements

- Node.js 20+
- `tsx` (installed as dev dependency, or globally)

## License

MIT
