import fs from 'fs';
import { spawnSync } from 'child_process';

export function openInEditor(content: string): string {
  const tmpFile = `/tmp/mybrain-edit-${Date.now()}.md`;

  fs.writeFileSync(tmpFile, content, 'utf-8');

  const editor = process.env['EDITOR'] ?? 'nano';
  spawnSync(editor, [tmpFile], { stdio: 'inherit' });

  const result = fs.readFileSync(tmpFile, 'utf-8');

  try {
    fs.unlinkSync(tmpFile);
  } catch {
    // Ignore cleanup errors
  }

  return result;
}
