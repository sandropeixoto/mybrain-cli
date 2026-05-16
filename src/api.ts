import { readConfig, type Config } from './config.js';

export interface Note {
  id: string;
  title: string;
  content: string;
  folderId?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Folder {
  id: string;
  name: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
}

export async function apiFetch<T>(
  method: string,
  path: string,
  body?: unknown,
  config?: Config,
): Promise<T> {
  const cfg = config ?? readConfig();
  const url = `${cfg.baseUrl}${path}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${cfg.apiKey}`,
    'Content-Type': 'application/json',
  };

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let errorBody: string;
    try {
      errorBody = await response.text();
    } catch {
      errorBody = response.statusText;
    }
    throw new Error(`API error ${response.status}: ${errorBody}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function getNotes(folderId?: string, config?: Config): Promise<Note[]> {
  const query = folderId ? `?folderId=${encodeURIComponent(folderId)}` : '';
  return apiFetch<Note[]>('GET', `/notes${query}`, undefined, config);
}

export async function getNote(id: string, config?: Config): Promise<Note> {
  return apiFetch<Note>('GET', `/notes/${encodeURIComponent(id)}`, undefined, config);
}

export async function createNote(
  data: { title: string; content?: string; folderId?: string },
  config?: Config,
): Promise<Note> {
  return apiFetch<Note>('POST', '/notes', data, config);
}

export async function updateNote(
  id: string,
  data: Partial<Pick<Note, 'title' | 'content' | 'folderId'>>,
  config?: Config,
): Promise<Note> {
  return apiFetch<Note>('PATCH', `/notes/${encodeURIComponent(id)}`, data, config);
}

export async function deleteNote(id: string, config?: Config): Promise<void> {
  return apiFetch<void>('DELETE', `/notes/${encodeURIComponent(id)}`, undefined, config);
}

export async function getFolders(config?: Config): Promise<Folder[]> {
  return apiFetch<Folder[]>('GET', '/folders', undefined, config);
}

export async function createFolder(
  data: { name: string; parentId?: string },
  config?: Config,
): Promise<Folder> {
  return apiFetch<Folder>('POST', '/folders', data, config);
}

export async function deleteFolder(id: string, config?: Config): Promise<void> {
  return apiFetch<void>('DELETE', `/folders/${encodeURIComponent(id)}`, undefined, config);
}
