import { revalidateTag, unstable_cache } from 'next/cache';
import { createClient } from '@/lib/base-dados';
import { defaultInstitucional, normalizeInstitucional, type InstContent } from '@/lib/institucional';

/** Conteúdo da página institucional (painel, Layout): um ficheiro pequeno no armazenamento e a cache de dados `institucional`. */
const db = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co', process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder', {
    auth: { autoRefreshToken: false, persistSession: false },
  });
const BUCKET = () => process.env.NEXT_PUBLIC_STORAGE_BUCKET || process.env.STORAGE_BUCKET || 'entrecampos-media';
const FILE = 'partilhado/_config/pagina-institucional.json';

async function read(): Promise<InstContent> {
  try {
    const { data } = await db().storage.from(BUCKET()).download(FILE);
    if (!data) return defaultInstitucional();
    return normalizeInstitucional(JSON.parse(await data.text()));
  } catch {
    return defaultInstitucional();
  }
}

const cached = unstable_cache(read, ['institucional', 'v1'], { tags: ['institucional'], revalidate: 3600 });

export async function getInstitucional(): Promise<InstContent> {
  try {
    return normalizeInstitucional(await cached());
  } catch {
    return defaultInstitucional();
  }
}

/** Lê o que está guardado, sem a cache (para o painel). */
export const readInstitucional = read;

/** Grava o conteúdo (já validado) e limpa a cache. `null` volta ao de origem. */
export async function saveInstitucional(content: unknown | null): Promise<InstContent> {
  const next = content === null ? defaultInstitucional() : normalizeInstitucional(content);
  const { error } = await db().storage.from(BUCKET()).upload(FILE, Buffer.from(JSON.stringify(next)), { upsert: true, contentType: 'application/json' });
  if (error) throw new Error(error.message);
  try {
    revalidateTag('institucional', { expire: 0 });
  } catch {
    /* fora de um pedido */
  }
  return next;
}
