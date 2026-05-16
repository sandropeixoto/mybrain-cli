import { Command } from 'commander';
import chalk from 'chalk';
import readline from 'readline';
import ora from 'ora';
import { getFolders, createFolder, deleteFolder } from '../api.js';
import { printTable, printJSON, formatDate, truncate } from '../utils/output.js';

export function makeFoldersCommand(): Command {
  const folders = new Command('folders');
  folders.description('Manage folders');

  // folders list
  folders
    .command('list')
    .description('List all folders')
    .option('--json', 'Output as JSON')
    .action(async (opts: { json?: boolean }) => {
      const spinner = ora('Fetching folders...').start();
      try {
        const folderList = await getFolders();
        spinner.stop();
        if (opts.json) {
          printJSON(folderList);
        } else {
          printTable(
            ['ID', 'Name', 'Parent', 'Created'],
            folderList.map((f) => [
              chalk.dim(truncate(f.id, 20)),
              truncate(f.name, 40),
              chalk.dim(f.parentId ? truncate(f.parentId, 20) : '—'),
              chalk.dim(formatDate(f.createdAt)),
            ]),
          );
          console.log(chalk.dim(`${folderList.length} folder(s)`));
        }
      } catch (err) {
        spinner.stop();
        throw err;
      }
    });

  // folders create
  folders
    .command('create <name>')
    .description('Create a new folder')
    .option('--parent <id>', 'Parent folder ID')
    .option('--json', 'Output created folder as JSON')
    .action(async (name: string, opts: { parent?: string; json?: boolean }) => {
      const spinner = ora('Creating folder...').start();
      try {
        const folder = await createFolder({ name, parentId: opts.parent });
        spinner.stop();
        if (opts.json) {
          printJSON(folder);
        } else {
          console.log(chalk.green(`Folder created: ${chalk.bold(folder.name)} (${folder.id})`));
        }
      } catch (err) {
        spinner.stop();
        throw err;
      }
    });

  // folders delete
  folders
    .command('delete <id>')
    .description('Delete a folder')
    .option('--force', 'Skip confirmation prompt')
    .action(async (id: string, opts: { force?: boolean }) => {
      if (!opts.force) {
        const fetchSpinner = ora('Fetching folder...').start();
        let folder;
        try {
          const folderList = await getFolders();
          folder = folderList.find((f) => f.id === id);
          fetchSpinner.stop();
        } catch (err) {
          fetchSpinner.stop();
          throw err;
        }

        const folderName = folder ? folder.name : id;
        const confirmed = await confirm(`Delete folder '${folderName}'? (y/N): `);
        if (!confirmed) {
          console.log('Aborted.');
          return;
        }
      }

      const spinner = ora('Deleting folder...').start();
      try {
        await deleteFolder(id);
        spinner.stop();
        console.log(chalk.green('Folder deleted successfully.'));
      } catch (err) {
        spinner.stop();
        throw err;
      }
    });

  return folders;
}

function confirm(prompt: string): Promise<boolean> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(prompt, (answer) => {
      rl.close();
      resolve(answer === 'y' || answer === 'Y');
    });
  });
}
