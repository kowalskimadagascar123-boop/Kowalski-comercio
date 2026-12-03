import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(process.cwd(), "data");
fs.mkdirSync(dir, { recursive: true });

export const db = new DatabaseSync(path.join(dir, "kowalski.db"));
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

type P = string | number | null;
export const get = <T>(sql: string, ...p: P[]) => db.prepare(sql).get(...p) as unknown as T | undefined;
export const all = <T>(sql: string, ...p: P[]) => db.prepare(sql).all(...p) as unknown as T[];
export const run = (sql: string, ...p: P[]) => db.prepare(sql).run(...p);
export const count = (sql: string, ...p: P[]) => get<{ n: number }>(sql, ...p)?.n ?? 0;

export const STAGES = [
  "novo_contato", "aguardando_resposta", "interessado", "orcamento_informado",
  "em_negociacao", "venda_fechada", "recusou", "nao_deseja_contato",
] as const;

db.exec(`
CREATE TABLE IF NOT EXISTS searches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL DEFAULT 'todas',
  region TEXT NOT NULL,
  max_rating REAL NOT NULL DEFAULT 3.5,
  result_limit INTEGER NOT NULL DEFAULT 20,
  prioritize_no_site INTEGER NOT NULL DEFAULT 1,
  found_count INTEGER NOT NULL DEFAULT 0,
  new_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL UNIQUE,
  search_id INTEGER REFERENCES searches(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  category TEXT,
  rating REAL,
  reviews INTEGER,
  phone TEXT,
  phone_intl TEXT,
  address TEXT,
  website TEXT,
  site_status TEXT NOT NULL DEFAULT 'nao_verificado'
    CHECK (site_status IN ('sem_site','com_site','nao_verificado')),
  selected INTEGER NOT NULL DEFAULT 0,
  saved_as_lead INTEGER NOT NULL DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'novo_contato',
  qual_step INTEGER NOT NULL DEFAULT 0,
  budget_note TEXT,
  needs_attention INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('enviada','recebida')),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_companies_stage ON companies(stage);
CREATE INDEX IF NOT EXISTS idx_companies_site ON companies(site_status);
`);

db.exec(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
