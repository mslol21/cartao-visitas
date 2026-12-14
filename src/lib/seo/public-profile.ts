import { cache } from 'react';
import { createClient } from '@/utils/supabase/server';
import { getNeonSql } from '@/utils/neon/db';

export const getPublicProfile = cache(async (username: string) => {
  if (process.env.NEON_DATABASE_URL || process.env.NEON_READS_ENABLED === 'true') {
    const sql = getNeonSql();
    const rows = await sql`SELECT p.* FROM public.profiles p
      WHERE p.username = ${username}
        AND (to_jsonb(p)->>'ativo')::boolean IS DISTINCT FROM false
      LIMIT 1`;
    return rows[0] || null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from('profiles').select('*').eq('username', username).maybeSingle();
  if (error) throw error;
  return data;
});
