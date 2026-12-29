import { Client } from 'pg';

export async function forceTenantRls(connectionString = process.env['DATABASE_URL']) {
  if (!connectionString) throw new Error('DATABASE_URL is required to force row-level security');

  const client = new Client({ connectionString });
  await client.connect();
  try {
    const { rows } = await client.query<{ relname: string }>(`
      SELECT c.relname
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity
    `);
    for (const row of rows) {
      await client.query(`ALTER TABLE public.${quoteIdent(row.relname)} FORCE ROW LEVEL SECURITY`);
    }
    return rows.length;
  } finally {
    await client.end();
  }
}

function quoteIdent(name: string) {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) {
    throw new Error(`Refusing to alter unexpected table name ${name}`);
  }
  return name;
}
