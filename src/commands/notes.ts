import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import readline from 'readline';
import ora from 'ora';
import { getNotes, getNote, createNote, updateNote, deleteNote } from '../api.js';
import { printTable, printJSON, formatDate, truncate } from '../utils/output.js';
import { openInEditor } from '../utils/editor.js';
import type { Config } from '../config.js';

export function makeNotesCommand(globalConfig?: () => Partial<Config>): Command {
  const notes = new Command('notes');
  notes.description('Manage notes');

  // notes list
  notes
    .command('list')
    .description('List notes')
    .option('--folder <id>', 'Filter by folder ID')
    .option('--tag <tag>', 'Filter by tag')
    .option('--json', 'Output as JSON')
    .action(async (opts: { folder?: string; tag?: string; json?: boolean }) => {
      const spinner = ora('Fetching notes...').start();
      try {
        let notesList = await getNotes(opts.folder);
        if (opts.tag) {
          notesList = notesList.filter((n) => n.tags?.includes(opts.tag!));
        }
        spinner.stop();
        if (opts.json) {
          printJSON(notesList);
        } else {
          printTable(
            ['ID', 'Title', 'Folder', 'Updated'],
            notesList.map((n) => [
              chalk.dim(truncate(n.id, 20)),
              truncate(n.title, 40),
              chalk.dim(n.folderId ? truncate(n.folderId, 20) : '—'),
              chalk.dim(formatDate(n.updatedAt)),
            ]),
          );
          console.log(chalk.dim(`${notesList.length} note(s)`));
        }
      } catch (err) {
        spinner.stop();
        throw err;
      }
    });

  // notes get
  notes
    .command('get <id>')
    .description('Get a note by ID')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: { json?: boolean }) => {
      const spinner = ora('Fetching note...').start();
      try {
        const note = await getNote(id);
        spinner.stop();
        if (opts.json) {
          printJSON(note);
        } else {
          console.log(chalk.bold.underline(note.title));
          console.log();
          console.log(note.content);
        }
      } catch (err) {
        spinner.stop();
        throw err;
      }
    });

  // notes create
  notes
    .command('create <title>')
    .description('Create a new note')
    .option('--folder <id>', 'Folder ID to place the note in')
    .option('--content <text>', 'Note content')
    .option('--file <path>', 'Read content from file')
    .option('--json', 'Output created note as JSON')
    .action(
      async (
        title: string,
        opts: { folder?: string; content?: string; file?: string; json?: boolean },
      ) => {
        let content = opts.content ?? '';
        if (opts.file) {
          content = fs.readFileSync(opts.file, 'utf-8');
        }

        const spinner = ora('Creating note...').start();
        try {
          const note = await createNote({
            title,
            content,
            folderId: opts.folder,
          });
          spinner.stop();
          if (opts.json) {
            printJSON(note);
          } else {
            console.log(chalk.green(`Note created: ${chalk.bold(note.title)} (${note.id})`));
          }
        } catch (err) {
          spinner.stop();
          throw err;
        }
      },
    );

  // notes edit
  notes
    .command('edit <id>')
    .description('Edit a note in $EDITOR')
    .action(async (id: string) => {
      const spinner = ora('Fetching note...').start();
      let note;
      try {
        note = await getNote(id);
        spinner.stop();
      } catch (err) {
        spinner.stop();
        throw err;
      }

      const newContent = openInEditor(note.content);

      const saveSpinner = ora('Saving note...').start();
      try {
        await updateNote(id, { content: newContent });
        saveSpinner.stop();
        console.log(chalk.green('Note updated successfully.'));
      } catch (err) {
        saveSpinner.stop();
        throw err;
      }
    });

  // notes delete
  notes
    .command('delete <id>')
    .description('Delete a note')
    .option('--force', 'Skip confirmation prompt')
    .action(async (id: string, opts: { force?: boolean }) => {
      if (!opts.force) {
        const fetchSpinner = ora('Fetching note...').start();
        let note;
        try {
          note = await getNote(id);
          fetchSpinner.stop();
        } catch (err) {
          fetchSpinner.stop();
          throw err;
        }

        const confirmed = await confirm(`Delete note '${note.title}'? (y/N): `);
        if (!confirmed) {
          console.log('Aborted.');
          return;
        }
      }

      const spinner = ora('Deleting note...').start();
      try {
        await deleteNote(id);
        spinner.stop();
        console.log(chalk.green('Note deleted successfully.'));
      } catch (err) {
        spinner.stop();
        throw err;
      }
    });

  // notes search
  notes
    .command('search <query>')
    .description('Search notes by title or content')
    .option('--json', 'Output as JSON')
    .action(async (query: string, opts: { json?: boolean }) => {
      const spinner = ora('Searching notes...').start();
      try {
        const allNotes = await getNotes();
        const q = query.toLowerCase();
        const results = allNotes.filter(
          (n) =>
            n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q),
        );
        spinner.stop();
        if (opts.json) {
          printJSON(results);
        } else {
          printTable(
            ['ID', 'Title', 'Folder', 'Updated'],
            results.map((n) => [
              chalk.dim(truncate(n.id, 20)),
              truncate(n.title, 40),
              chalk.dim(n.folderId ? truncate(n.folderId, 20) : '—'),
              chalk.dim(formatDate(n.updatedAt)),
            ]),
          );
          console.log(chalk.dim(`${results.length} result(s) for "${query}"`));
        }
      } catch (err) {
        spinner.stop();
        throw err;
      }
    });

  return notes;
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
