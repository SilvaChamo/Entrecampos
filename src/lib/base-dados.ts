import { createClient as criar } from '@supabase/supabase-js';

export type { SupabaseClient, User } from '@supabase/supabase-js';

/** Divisão da base onde estão os dados deste site. Sem a variável, continua na principal (`public`). */
export const ESQUEMA = process.env.NEXT_PUBLIC_DB_SCHEMA || 'public';

/** Igual ao `createClient` do Supabase, mas já a apontar para a divisão do site. Usar sempre este. */
export const createClient = ((url: string, key: string, options?: Parameters<typeof criar>[2]) =>
  criar(url, key, { ...options, db: { schema: ESQUEMA, ...options?.db } } as unknown as Parameters<typeof criar>[2])) as unknown as typeof criar;
