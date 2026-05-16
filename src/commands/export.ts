import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import ora from 'ora';
import { getFolders, getNotes, type Folder } from '../api.js';

export function makeExportCommand(): Command {
  const exportCmd = new Command('export');
  exportCmd
    .description('Export notes to a directory of markdown files')
    .argument('<output-dir>', 'Directory to export to')
    .option('--folder <id>', 'Only export notes from this folder ID')
    .action(async (outputDir: string, opts: { folder?: string }) => {
      const absOutputDir = path.resolve(outputDir);
      const spinner = ora('Fetching data...').start();

      try {
        // Fetch all folders and build maps
        const allFolders = await getFolders();
        const folderById = new Map<string, Folder>();
        for (const f of allFolders) {
          folderById.set(f.id, f);
        }

        // Build path map: folderId -> relative path
        const folderPathMap = new Map<string, string>();
        for (const folder of allFolders) {
          folderPathMap.set(folder.id, buildFolderPath(folder.id, folderById));
        }

        // Fetch notes
        const notes = await getNotes(opts.folder);
        spinner.stop();

        // Create output directory
        fs.mkdirSync(absOutputDir, { recursive: true });

        let exported = 0;
        let failed = 0;

        for (const note of notes) {
          const exportSpinner = ora(`Exporting: ${note.title}`).start();

          try {
            // Determine the output subdirectory based on folder
            let noteDir = absOutputDir;
            if (note.folderId && folderPathMap.has(note.folderId)) {
              noteDir = path.join(absOutputDir, folderPathMap.get(note.folderId)!);
            }

            fs.mkdirSync(noteDir, { recursive: true });

            const sanitizedTitle = sanitizeFilename(note.title);
            const filePath = path.join(noteDir, `${sanitizedTitle}.md`);

            // Handle duplicate filenames
            const finalPath = resolveConflict(filePath);
            fs.writeFileSync(finalPath, note.content, 'utf-8');

            exported++;
            exportSpinner.stop();
          } catch (err) {
            exportSpinner.stop();
            const msg = err instanceof Error ? err.message : String(err);
            console.warn(chalk.yellow(`Warning: Failed to export '${note.title}': ${msg}`));
            failed++;
          }
        }

        console.log(chalk.green('\nExport complete:'));
        console.log(`  Notes exported: ${exported}`);
        if (failed > 0) {
          console.log(chalk.yellow(`  Notes failed:   ${failed}`));
        }
        console.log(`  Output dir:     ${absOutputDir}`);
      } catch (err) {
        spinner.stop();
        throw err;
      }
    });

  return exportCmd;
}

function buildFolderPath(
  folderId: string,
  folderById: Map<string, Folder>,
  visited = new Set<string>(),
): string {
  if (visited.has(folderId)) {
    // Circular reference guard
    return folderId;
  }
  visited.add(folderId);

  const folder = folderById.get(folderId);
  if (!folder) return folderId;

  if (folder.parentId && folderById.has(folder.parentId)) {
    const parentPath = buildFolderPath(folder.parentId, folderById, visited);
    return path.join(parentPath, folder.name);
  }

  return folder.name;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[/\\:*?"<>|]/g, '-').trim() || 'untitled';
}

function resolveConflict(filePath: string): string {
  if (!fs.existsSync(filePath)) return filePath;

  const dir = path.dirname(filePath);
  const ext = path.extname(filePath);
  const base = path.basename(filePath, ext);

  let counter = 1;
  let candidate = path.join(dir, `${base}-${counter}${ext}`);
  while (fs.existsSync(candidate)) {
    counter++;
    candidate = path.join(dir, `${base}-${counter}${ext}`);
  }
  return candidate;
}
