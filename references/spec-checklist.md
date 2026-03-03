# agentskills.io Specification Checklist

Use this checklist to validate skills against the official specification.

## Required Checks

### Frontmatter

- [ ] `name` field is present and non-empty
- [ ] `name` is 1-64 characters
- [ ] `name` contains only lowercase letters, numbers, and hyphens
- [ ] `name` does not start or end with a hyphen
- [ ] `name` does not contain consecutive hyphens (--)
- [ ] `name` matches the parent directory name
- [ ] `description` field is present and non-empty
- [ ] `description` is 1-1024 characters
- [ ] `description` does not contain XML tags
- [ ] `name` does not contain XML tags

### Structure

- [ ] SKILL.md file exists in the skill directory
- [ ] SKILL.md starts with valid YAML frontmatter (--- delimited)
- [ ] SKILL.md body follows the frontmatter

### Progressive Disclosure

- [ ] SKILL.md body is under 500 lines (recommended)
- [ ] SKILL.md body is under ~5000 tokens (recommended)
- [ ] Reference files are one level deep from SKILL.md
- [ ] No deeply nested reference chains (A → B → C)

## Quality Checks

### Description Quality

- [ ] Description is written in third person
- [ ] Description includes what the skill does
- [ ] Description includes when to use it (trigger keywords)
- [ ] Description is specific (not vague like "helps with files")

### Content Quality

- [ ] No unnecessary explanations of concepts the agent already knows
- [ ] Code examples are concise and correct
- [ ] Consistent terminology throughout
- [ ] No time-sensitive information
- [ ] One recommended approach per task (not menus of options)

### File Organization

- [ ] Reference files have descriptive names
- [ ] Scripts include error handling
- [ ] All file paths use forward slashes
- [ ] No Windows-style backslash paths

## Severity Levels

| Level | Meaning | Action |
|-------|---------|--------|
| **error** | Violates spec requirement | Must fix |
| **warning** | Exceeds recommended limits | Should fix |
| **info** | Style or quality suggestion | Consider fixing |
