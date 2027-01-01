import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StoreDatabase } from '../shared/types.ts';
import { createInitialSeedData } from './seedData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'store.json');

let memoryCache: StoreDatabase | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): StoreDatabase {
  if (memoryCache) {
    return memoryCache;
  }
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    const seeded = createInitialSeedData();
    saveDatabase(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreDatabase;
    memoryCache = parsed;
    return parsed;
  } catch (err) {
    console.error('Failed to read store.json, re-seeding:', err);
    const seeded = createInitialSeedData();
    saveDatabase(seeded);
    return seeded;
  }
}

export function saveDatabase(db: StoreDatabase): void {
  ensureDataDir();
  memoryCache = db;
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_PATH);
}

export function resetDatabaseToSeed(): StoreDatabase {
  const seeded = createInitialSeedData();
  saveDatabase(seeded);
  return seeded;
}
