import { getNeonSql } from '@/utils/neon/db';

const reserved = new Set(['admin', 'dashboard', 'management', 'login', 'signup', 'auth', 'api', 'pricing', 'servicos', 'streetup']);
export async function publicProfileEntries(): Promise<{username: string; updated_at?: string}[]> {
    try {
      const sql = getNeonSql();
      const rows = await sql`SELECT username, updated_at FROM public.profiles
        WHERE username IS NOT NULL AND ativo IS DISTINCT FROM false ORDER BY username`;
      return rows.filter(row => typeof row.username === 'string' && /^[a-zA-Z0-9_-]+$/.test(row.username) && !reserved.has(row.username.toLowerCase()))
        .map(row => ({ username: String(row.username), updated_at: row.updated_at ? String(row.updated_at) : undefined }));
    } catch {
      console.warn('Sitemap: consulta Neon indisponível');
      return [];
    }
}
