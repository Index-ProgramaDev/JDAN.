import { neon } from '@neondatabase/serverless';

export function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL não configurada nas variáveis de ambiente.');
  }
  return neon(databaseUrl);
}

let schemaInitialized = false;

export async function ensureSchema() {
  if (schemaInitialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      titulo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      techs TEXT[] NOT NULL DEFAULT '{}',
      categoria TEXT NOT NULL DEFAULT 'Fullstack',
      github TEXT DEFAULT '',
      demo TEXT DEFAULT '',
      demo_disabled BOOLEAN NOT NULL DEFAULT FALSE,
      imagem TEXT DEFAULT '',
      destaque BOOLEAN NOT NULL DEFAULT FALSE,
      ordem INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      titulo TEXT NOT NULL,
      resumo TEXT NOT NULL DEFAULT '',
      conteudo TEXT NOT NULL DEFAULT '',
      categoria TEXT NOT NULL DEFAULT 'Engenharia',
      tags TEXT[] NOT NULL DEFAULT '{}',
      imagem TEXT DEFAULT '',
      imagens TEXT[] NOT NULL DEFAULT '{}',
      publicado BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    ALTER TABLE posts ADD COLUMN IF NOT EXISTS imagens TEXT[] NOT NULL DEFAULT '{}'
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      empresa TEXT DEFAULT '',
      projeto TEXT DEFAULT '',
      servico TEXT DEFAULT '',
      texto TEXT DEFAULT '',
      print_url TEXT DEFAULT '',
      ordem INTEGER NOT NULL DEFAULT 0,
      ativo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS certificates (
      id TEXT PRIMARY KEY,
      titulo TEXT NOT NULL,
      instituicao TEXT NOT NULL,
      arquivo TEXT NOT NULL DEFAULT '',
      formato TEXT NOT NULL DEFAULT 'imagem',
      emitido_em TEXT NOT NULL DEFAULT '',
      credencial_url TEXT NOT NULL DEFAULT '',
      categoria TEXT NOT NULL DEFAULT 'Software',
      ordem INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS subscribers (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  schemaInitialized = true;
}
