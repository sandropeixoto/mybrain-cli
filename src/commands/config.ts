import { Command } from 'commander';
import chalk from 'chalk';
import { readConfig, writeConfig, DEFAULT_BASE_URL } from '../config.js';

export function makeConfigCommand(): Command {
  const config = new Command('config');
  config.description('Manage mybrain-cli configuration');

  config
    .command('set-key <key>')
    .description('Set the API key for authentication')
    .action((key: string) => {
      writeConfig({ apiKey: key });
      console.log(chalk.green('API key saved successfully.'));
    });

  config
    .command('set-url <url>')
    .description('Set the base URL for the MyBrain API')
    .action((url: string) => {
      writeConfig({ baseUrl: url });
      console.log(chalk.green(`Base URL set to: ${url}`));
    });

  config
    .command('show')
    .description('Show current configuration')
    .action(() => {
      try {
        const cfg = readConfig();
        const maskedKey = maskApiKey(cfg.apiKey);
        console.log(chalk.bold('Configuration:'));
        console.log(`  API Key:  ${chalk.dim(maskedKey)}`);
        console.log(`  Base URL: ${cfg.baseUrl}`);
      } catch (err) {
        console.log(chalk.bold('Configuration:'));
        console.log(`  API Key:  ${chalk.dim('(not set)')}`);
        console.log(`  Base URL: ${chalk.dim(DEFAULT_BASE_URL)} (default)`);
        if (err instanceof Error) {
          console.log(chalk.yellow(`\nNote: ${err.message}`));
        }
      }
    });

  return config;
}

function maskApiKey(key: string): string {
  // Show prefix (e.g. "wsk_") plus first few chars, mask the rest
  const prefixMatch = key.match(/^([a-z]+_)/);
  if (prefixMatch) {
    const prefix = prefixMatch[1];
    const rest = key.slice(prefix.length);
    const visible = rest.slice(0, 4);
    const masked = '*'.repeat(Math.max(0, rest.length - 4));
    return `${prefix}${visible}${masked}`;
  }
  // Fallback: show first 4 chars, mask rest
  return key.slice(0, 4) + '*'.repeat(Math.max(0, key.length - 4));
}
