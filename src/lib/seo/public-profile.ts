import { cache } from 'react';
import { getNeonSql } from '@/utils/neon/db';

export const getPublicProfile = cache(async (username: string) => {
  const sql = getNeonSql();
  const rows = await sql`SELECT * FROM public.profiles WHERE username = ${username} AND ativo IS DISTINCT FROM false LIMIT 1`;
  return rows[0] || null;
});
