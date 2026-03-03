# skill-compact

**Deduplicate and optimize your agent skills.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/node-20%2B-green.svg)](https://nodejs.org)
[![agentskills.io](https://img.shields.io/badge/spec-agentskills.io-purple.svg)](https://agentskills.io)

---

## The problem

Agent skills accumulate fast. Install a few collections from [openskills](https://github.com/numman-ali/openskills), [skills.sh](https://github.com/vercel-labs/skills), or [skillshare](https://github.com/runkids/skillshare) and you end up with 100+ skills competing for context.

We ran `skill-compact` against a real collection of **120 installed skills**:

| Metric | Before |
|--------|--------|
| Total SKILL.md lines | **25,874** |
| Estimated tokens | **~222,000** |
| Skills with duplicated content | **16** across 4 clusters |
| Shared boilerplate (CRO skills alone) | **~30-40%** copy-pasted verbatim |

The CRO/marketing cluster (6 skills) shares the same assessment template, output format, and measurement framework word-for-word. The animation cluster (4 skills) duplicates 5-6 rules between files. That's context budget burned on redundancy.

**skill-compact finds the duplication, suggests a strategy, and lets your agent do the rewriting.** No separate API key needed — the tool is itself a skill, and the hosting agent is the LLM.

## Quick start

```bash
# Copy into your skills directory
git clone https://github.com/JuanJoseGonGi/skill-compact.git
cp -r skill-compact ~/.claude/skills/skill-compact

# Or install via skills.sh / openskills
npx skills add JuanJoseGonGi/skill-compact
npx openskills install JuanJoseGonGi/skill-compact
```

Then tell your agent: **"Compact my skills"**

The agent reads `SKILL.md`, runs the scripts, and walks you through each compaction decision.

## How it works

`skill-compact` is an [agentskills.io](https://agentskills.io)-compliant skill. There's no CLI binary to run — your agent (Claude Code, Cursor, Gemini CLI, OpenCode, Codex, etc.) loads the skill and executes the workflow:

```
Agent loads SKILL.md
    |
    v
Phase 1: scan.ts    --> JSON inventory of all skills (lines, tokens, structure)
Phase 2: group.ts   --> Clusters by keyword similarity (Jaccard), suggests strategies
Phase 3: backup.ts  --> Timestamped snapshot before any changes
         compact    --> Agent reads prompt templates, generates compacted output
         write-compact.ts --> Writes files, updates manifest, injects source tracking
Phase 4: validate.ts --> Checks against agentskills.io spec (<500 lines, <5K tokens)
Phase 5: detect-sources.ts --> Records provenance (openskills/skills.sh/skillshare/git)
```

The agent provides the intelligence. The scripts handle file I/O, backup, validation, and source tracking.

## Strategies

Five compaction strategies, applied per-cluster:

| Strategy | When | Real example |
|----------|------|--------------|
| **merge** | 2+ skills with >30% content duplication | `12-principles-of-animation` + `to-spring-or-not-to-spring` &rarr; single `animation-audit` skill |
| **absorb** | Small skill is a subset of a larger one | `vue-router-best-practices` (23 lines) &rarr; reference in `vue-best-practices` |
| **extract-shared** | Group shares boilerplate template | 6 CRO skills share ~30% template &rarr; shared `references/cro-framework.md` |
| **refactor** | Single skill >300 lines, no references/ | `popup-cro` (454 lines) &rarr; body + reference files using progressive disclosure |
| **no-op** | Already well-structured | `cloudflare` hub skill (gold standard) &rarr; no changes |

## Example: CRO cluster compaction

The scanner found 6 CRO/marketing skills sharing identical boilerplate:

```
page-cro         (382 lines)  ─┐
signup-flow-cro  (398 lines)   │  Assessment template: identical
form-cro         (371 lines)   ├─ Output format: identical
popup-cro        (454 lines)   │  Measurement framework: identical
onboarding-cro   (403 lines)   │  Unique content: 60-70% each
paywall-upgrade-cro (389 lines)─┘
```

**Strategy: extract-shared** — Pull the shared assessment template, output format, and measurement framework into `references/cro-framework.md`. Each skill references it instead of duplicating it.

**Result:** ~800 lines eliminated, ~7K tokens freed, zero information lost.

## Integration with skill managers

`skill-compact` detects how each skill was installed and can trigger updates before re-compacting:

| Manager | Detection method | Update command |
|---------|-----------------|----------------|
| [openskills](https://github.com/numman-ali/openskills) | `~/.openskills/registry.json` | `npx openskills update` |
| [skills.sh](https://github.com/vercel-labs/skills) | `~/.config/skills/manifest.json`, symlinks | `npx skills update` |
| [skillshare](https://github.com/runkids/skillshare) | `~/.config/skillshare/skills/` symlinks | `skillshare update` |
| git | `.git` in skills dir, `git remote` | `git pull` |
| manual | Everything else | Manual reinstall |

The update-then-recompact workflow:
1. `update-sources.ts` pulls fresh copies from upstream
2. Compares content hashes against the manifest to detect what changed
3. Reports which compacted skills need to be re-run
4. Agent re-applies the stored merge decisions from the manifest

## Scripts reference

All scripts output JSON and are run via `npx tsx`:

```bash
# Scan: inventory all skills
npx tsx scripts/scan.ts ~/.claude/skills

# Cluster: find overlapping groups
npx tsx scripts/group.ts ~/.claude/skills

# Backup: snapshot before changes
npx tsx scripts/backup.ts ~/.claude/skills

# Write: save compacted output (agent pipes content to stdin)
echo "$CONTENT" | npx tsx scripts/write-compact.ts <dir> <name> <strategy> '<sources>'

# Validate: check spec compliance
npx tsx scripts/validate.ts ~/.claude/skills

# Detect sources: record provenance
npx tsx scripts/detect-sources.ts ~/.claude/skills

# Update: pull upstream changes, report what's stale
npx tsx scripts/update-sources.ts ~/.claude/skills

# Restore: roll back from backup
npx tsx scripts/restore.ts ~/.claude/skills [backup-name]

# Manifest: view compaction history
npx tsx scripts/manifest.ts status ~/.claude/skills
```

## How this differs from existing tools

| Tool | What it does | What it doesn't do |
|------|-------------|-------------------|
| **openskills** | Installs and syncs skills | No dedup, no merging, no compaction |
| **skills.sh** | Installs to 40+ agents, updates | No content analysis, no overlap detection |
| **skillshare** | Shares skills between projects | No semantic grouping, no compaction |
| **skill-compact** | Finds duplication, merges, validates, tracks sources | Doesn't install skills (use the above for that) |

They install. We optimize. They complement each other.

## Project structure

```
skill-compact/
├── SKILL.md                    # The skill (what agents read and follow)
├── references/
│   ├── best-practices.md       # Compaction rules from agentskills.io spec + Anthropic guide
│   ├── strategies.md           # Detailed process for each strategy
│   ├── spec-checklist.md       # Validation checklist
│   └── prompts/
│       ├── analyze-cluster.md  # Prompt template for cluster analysis
│       └── execute-compact.md  # Prompt template for generating compacted output
├── scripts/
│   ├── scan.ts                 # Phase 1: Scan skills directory
│   ├── group.ts                # Phase 2: Cluster by keyword similarity
│   ├── backup.ts               # Phase 3: Timestamped backup
│   ├── write-compact.ts        # Phase 3: Write compacted files + manifest
│   ├── validate.ts             # Phase 4: Spec compliance validation
│   ├── detect-sources.ts       # Phase 5: Detect skill sources
│   ├── update-sources.ts       # Update from upstream, detect changes
│   ├── restore.ts              # Restore from backup
│   └── manifest.ts             # Read/write compaction manifest
└── src/
    ├── types.ts                # TypeScript interfaces
    └── parser.ts               # SKILL.md parser + directory scanner
```

## Development

```bash
git clone https://github.com/JuanJoseGonGi/skill-compact.git
cd skill-compact
npm install
npm run build   # Build with tsup
npm test        # Run vitest (16 tests)
npm run lint    # Type-check with tsc
```

## Requirements

- Node.js 20+
- `tsx` (included as dev dependency)

## License

[MIT](LICENSE)
