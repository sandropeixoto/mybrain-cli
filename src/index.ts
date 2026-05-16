#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { makeConfigCommand } from './commands/config.js';
import { makeNotesCommand } from './commands/notes.js';
import { makeFoldersCommand } from './commands/folders.js';
import { makeImportCommand } from './commands/import.js';
import { makeExportCommand } from './commands/export.js';

const program = new Command();

program
  .name('mybrain')
  .description('CLI for MyBrain note-taking app')
  .version('0.1.0')
  .option('--api-key <key>', 'Override API key from config')
  .option('--base-url <url>', 'Override base URL from config');

program.addCommand(makeConfigCommand());
program.addCommand(makeNotesCommand());
program.addCommand(makeFoldersCommand());
program.addCommand(makeImportCommand());
program.addCommand(makeExportCommand());

program.parseAsync(process.argv).catch((err: unknown) => {
  if (err instanceof Error) {
    console.error(chalk.red(err.message));
  } else {
    console.error(chalk.red(String(err)));
  }
  process.exit(1);
});
