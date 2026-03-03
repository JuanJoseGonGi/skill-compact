/**
 * backup.ts - Create a timestamped backup of the skills directory.
 *
 * Usage: npx tsx scripts/backup.ts <skills-dir>
 * Output: Path to the backup directory.
 */
import { resolve, join } from "node:path";
import {
  existsSync,
  mkdirSync,
  cpSync,
  readdirSync,
} from "node:fs";

function main(): void {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: npx tsx scripts/backup.ts <skills-dir>");
    process.exit(1);
  }

  const skillsDir = resolve(dir);
  if (!existsSync(skillsDir)) {
    console.error(`Skills directory not found: ${skillsDir}`);
    process.exit(1);
  }

  const compactDir = join(skillsDir, ".skill-compact");
  const backupsDir = join(compactDir, "backups");
  mkdirSync(backupsDir, { recursive: true });

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "_")
    .slice(0, 19);
  const backupPath = join(backupsDir, timestamp);

  if (existsSync(backupPath)) {
    console.error(`Backup already exists: ${backupPath}`);
    process.exit(1);
  }

  mkdirSync(backupPath, { recursive: true });

  // Copy each skill directory (skip .skill-compact and hidden dirs)
  const entries = readdirSync(skillsDir, { withFileTypes: true });
  let copied = 0;

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;

    const src = join(skillsDir, entry.name);
    const dest = join(backupPath, entry.name);

    try {
      cpSync(src, dest, { recursive: true, dereference: true });
      copied++;
    } catch (err) {
      console.error(`Warning: Failed to backup ${entry.name}: ${(err as Error).message}`);
    }
  }

  const result = {
    backupPath,
    timestamp,
    skillsCopied: copied,
    message: `Backed up ${copied} skills to ${backupPath}`,
  };

  console.log(JSON.stringify(result, null, 2));
}

main();
