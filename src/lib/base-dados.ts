import { createClient as criar } from '@supabase/supabase-js';

export type { SupabaseClient, User } from '@supabase/supabase-js';

/** Divisão da base onde estão os dados deste site. Sem a variável, continua na principal (`public`). */
export const ESQUEMA = process.env.NEXT_PUBLIC_DB_SCHEMA || 'public';

/** Site com contas próprias: os pedidos de login (`/auth/v1`) vão para este endereço; dados e ficheiros ficam onde estão. */
export const LOGIN_PROPRIO = process.env.NEXT_PUBLIC_AUTH_URL || '';

const comLoginProprio = (url: string): typeof fetch => {
  const base = url.replace(/\/$/, '');
  return (input, init) => fetch(typeof input === 'string' && input.startsWith(`${base}/auth/v1`) ? LOGIN_PROPRIO + input.slice(base.length) : input, init);
};

/** Igual ao `createClient` do Supabase, mas já a apontar para a divisão do site. Usar sempre este. */
export const createClient = ((url: string, key: string, options?: Parameters<typeof criar>[2]) =>
  criar(url, key, { ...options, db: { schema: ESQUEMA, ...options?.db }, ...(LOGIN_PROPRIO ? { global: { ...options?.global, fetch: comLoginProprio(url) } } : {}) } as unknown as Parameters<typeof criar>[2])) as unknown as typeof criar;
