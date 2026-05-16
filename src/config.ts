import fs from 'fs';
import os from 'os';
import path from 'path';

export const DEFAULT_BASE_URL = 'https://mybrain.web.app/api';

export interface Config {
  apiKey: string;
  baseUrl: string;
}

const CONFIG_DIR = path.join(os.homedir(), '.mybrain');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

export function readConfig(): Config {
  if (!fs.existsSync(CONFIG_FILE)) {
    throw new Error(
      `Config file not found at ${CONFIG_FILE}.\nRun: mybrain config set-key <your-api-key>`,
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
  } catch {
    throw new Error(`Failed to parse config file at ${CONFIG_FILE}. It may be corrupted.`);
  }

  const parsed = raw as Partial<Config>;

  if (!parsed.apiKey) {
    throw new Error(
      `No API key configured.\nRun: mybrain config set-key <your-api-key>`,
    );
  }

  return {
    apiKey: parsed.apiKey,
    baseUrl: parsed.baseUrl ?? DEFAULT_BASE_URL,
  };
}

export function writeConfig(partial: Partial<Config>): void {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });

  let existing: Partial<Config> = {};
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      existing = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8')) as Partial<Config>;
    } catch {
      // Ignore parse errors, overwrite with new config
    }
  }

  const merged: Partial<Config> = { ...existing, ...partial };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(merged, null, 2), 'utf-8');
}
