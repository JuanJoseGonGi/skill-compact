/**
 * restore.ts - Restore skills from a backup.
 *
 * Usage: npx tsx scripts/restore.ts <skills-dir> [backup-name]
 *   If backup-name is omitted, uses the latest backup.
 * Output: Restoration summary.
 */
import { resolve, join } from "node:path";
import {
  existsSync,
  mkdirSync,
  cpSync,
  rmSync,
  readdirSync,
  statSync,
} from "node:fs";

function main(): void {
  const dir = process.argv[2];
  const backupName = process.argv[3];

  if (!dir) {
    console.error("Usage: npx tsx scripts/restore.ts <skills-dir> [backup-name]");
    process.exit(1);
  }

  const skillsDir = resolve(dir);
  const backupsDir = join(skillsDir, ".skill-compact", "backups");

  if (!existsSync(backupsDir)) {
    console.error("No backups found. Run backup.ts first.");
    process.exit(1);
  }

  // Find the backup to restore
  let backupPath: string;
  if (backupName) {
    backupPath = join(backupsDir, backupName);
    if (!existsSync(backupPath)) {
      console.error(`Backup not found: ${backupPath}`);
      console.error("Available backups:");
      listBackups(backupsDir);
      process.exit(1);
    }
  } else {
    // Use latest backup
    const backups = readdirSync(backupsDir)
      .filter((name) => {
        const p = join(backupsDir, name);
        return statSync(p).isDirectory();
      })
      .sort()
      .reverse();

    if (backups.length === 0) {
      console.error("No backups found.");
      process.exit(1);
    }

    backupPath = join(backupsDir, backups[0]);
  }

  // Restore: remove current skills, copy backup back
  const backupEntries = readdirSync(backupPath, { withFileTypes: true });
  let restored = 0;

  for (const entry of backupEntries) {
    if (!entry.isDirectory()) continue;

    const src = join(backupPath, entry.name);
    const dest = join(skillsDir, entry.name);

    // Remove current version
    if (existsSync(dest)) {
      rmSync(dest, { recursive: true });
    }

    // Copy from backup
    cpSync(src, dest, { recursive: true });
    restored++;
  }

  const result = {
    restoredFrom: backupPath,
    skillsRestored: restored,
    message: `Restored ${restored} skills from ${backupPath}`,
  };

  console.log(JSON.stringify(result, null, 2));
}

function listBackups(backupsDir: string): void {
  const backups = readdirSync(backupsDir)
    .filter((name) => statSync(join(backupsDir, name)).isDirectory())
    .sort()
    .reverse();
  for (const b of backups) {
    console.error(`  ${b}`);
  }
}

main();
