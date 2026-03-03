---
name: skill-alpha
description: A sample skill for testing. Use when the user mentions alpha testing, widget creation, or component design patterns.
---

# Skill Alpha

A sample skill for testing the scan and group scripts.

## When to use

- User wants to create widgets
- User mentions alpha testing

## Workflow

1. Analyze the request
2. Generate widget code
3. Validate output

## Common Patterns

### Pattern 1: Basic Widget

```typescript
function createWidget(name: string) {
  return { name, type: "basic" };
}
```

### Pattern 2: Advanced Widget

```typescript
function createAdvancedWidget(name: string, options: WidgetOptions) {
  return { name, type: "advanced", ...options };
}
```

## Best Practices

- Always validate input
- Use TypeScript for type safety
- Follow naming conventions
