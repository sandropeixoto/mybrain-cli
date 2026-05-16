import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import ora from 'ora';
import { createNote, createFolder } from '../api.js';

export function makeImportCommand(): Command {
  const importCmd = new Command('import');
  importCmd
    .description('Import a directory of markdown files as notes')
    .argument('<dir>', 'Directory to import from')
    .action(async (dir: string) => {
      const absDir = path.resolve(dir);

      if (!fs.existsSync(absDir)) {
        throw new Error(`Directory not found: ${absDir}`);
      }

      const stats = fs.statSync(absDir);
      if (!stats.isDirectory()) {
        throw new Error(`Not a directory: ${absDir}`);
      }

      const spinner = ora('Importing...').start();

      // Map from absolute dir path -> folderId
      const folderMap = new Map<string, string>();
      let notesCreated = 0;
      let notesFailed = 0;
      let foldersCreated = 0;

      await walkAndImport(absDir, absDir, folderMap, spinner, {
        onFolderCreated: () => foldersCreated++,
        onNoteCreated: () => notesCreated++,
        onNoteFailed: () => notesFailed++,
      });

      spinner.stop();
      console.log(chalk.green('\nImport complete:'));
      console.log(`  Folders created: ${foldersCreated}`);
      console.log(`  Notes created:   ${notesCreated}`);
      if (notesFailed > 0) {
        console.log(chalk.yellow(`  Notes failed:    ${notesFailed}`));
      }
    });

  return importCmd;
}

interface ImportCallbacks {
  onFolderCreated: () => void;
  onNoteCreated: () => void;
  onNoteFailed: () => void;
}

async function walkAndImport(
  rootDir: string,
  currentDir: string,
  folderMap: Map<string, string>,
  spinner: ReturnType<typeof ora>,
  callbacks: ImportCallbacks,
): Promise<void> {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });

  // Process subdirectories first (depth-first)
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const subDir = path.join(currentDir, entry.name);
      spinner.text = `Creating folder: ${entry.name}`;

      // Get parent folder ID if this isn't directly under root
      const parentFolderId =
        currentDir !== rootDir ? folderMap.get(currentDir) : undefined;

      try {
        const folder = await createFolder({
          name: entry.name,
          parentId: parentFolderId,
        });
        folderMap.set(subDir, folder.id);
        callbacks.onFolderCreated();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(chalk.yellow(`\nWarning: Failed to create folder '${entry.name}': ${msg}`));
      }

      // Recurse into subdirectory
      await walkAndImport(rootDir, subDir, folderMap, spinner, callbacks);
    }
  }

  // Process markdown files in this directory
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.md')) {
      const filePath = path.join(currentDir, entry.name);
      spinner.text = `Importing: ${entry.name}`;

      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const title = extractTitle(content, entry.name);
        const folderId =
          currentDir !== rootDir ? folderMap.get(currentDir) : undefined;

        await createNote({ title, content, folderId });
        callbacks.onNoteCreated();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(chalk.yellow(`\nWarning: Failed to import '${entry.name}': ${msg}`));
        callbacks.onNoteFailed();
      }
    }
  }
}

function extractTitle(content: string, filename: string): string {
  const lines = content.split('\n');
  for (const line of lines) {
    const match = line.match(/^#\s+(.+)/);
    if (match) {
      return match[1].trim();
    }
  }
  // Fallback to filename without extension
  return path.basename(filename, '.md');
}
