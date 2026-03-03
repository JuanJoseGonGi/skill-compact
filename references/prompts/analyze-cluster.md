# Prompt: Analyze a Skill Cluster for Overlap

Use this template when analyzing a cluster of skills for duplication.

## Instructions

For the following cluster of {N} skills in the "{domain}" domain:

{For each skill, list: name, line count, description, section headings}

Analyze them and report:

1. **Duplicated content**: List specific sections, paragraphs, or code blocks that appear in multiple skills. Quote exact phrases where possible.

2. **Unique content per skill**: For each skill, what does it contain that NO other skill in the cluster has?

3. **Structural similarity**: Do the skills follow the same template/structure? List shared section headings or patterns.

4. **Overlap score assessment**: Rate the content overlap as:
   - **High (>50%)**: Most content is shared, skills are nearly interchangeable
   - **Medium (20-50%)**: Significant shared boilerplate but each has unique domain content
   - **Low (<20%)**: Minimal overlap, skills are mostly distinct

5. **Recommended strategy**: Based on the analysis, which strategy from references/strategies.md should be applied?

## Output Format

```
## Cluster: {domain}
Skills: {list}

### Duplicated Content
- {description of overlap 1}
- {description of overlap 2}

### Unique Content
- {skill-a}: {what's unique}
- {skill-b}: {what's unique}

### Structural Similarity
{assessment}

### Overlap Assessment
{High/Medium/Low} - {reasoning}

### Recommended Strategy
{strategy} - {reasoning}

### Estimated Savings
Lines before: {N}, Lines after: {N}, Saved: {N} ({percent}%)
```
