import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export function storageRoot() {
  return join(process.cwd(), 'storage');
}

export async function writeStoredFile(relativePath: string, contents: Buffer | string) {
  const path = join(storageRoot(), relativePath);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
  return path;
}
