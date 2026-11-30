import { revalidateTag, unstable_cache } from 'next/cache';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder',
  { auth: { autoRefreshToken: false, persistSession: false } }
);
const BUCKET = () => process.env.NEXT_PUBLIC_STORAGE_BUCKET || process.env.STORAGE_BUCKET || 'entrecampos-media';
const FILE = 'partilhado/_config/categoria-nomes.json';

/**
 * `names`: nome escolhido no painel para cada categoria ({ slug: nome }). `aliases`: o endereço do nome novo aponta para a categoria de sempre ({ nome-novo: slug }).
 * `added` e `removed`: categorias acrescentadas ou eliminadas no painel; `descriptions`: a descrição escrita para cada uma.
 */
export type CategoryNames = { names: Record<string, string>; aliases: Record<string, string>; added: string[]; removed: string[]; descriptions: Record<string, string> };

const EMPTY: CategoryNames = { names: {}, aliases: {}, added: [], removed: [], descriptions: {} };
const keyOf = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function parse(raw: unknown): CategoryNames {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (v: unknown) =>
    Object.fromEntries(Object.entries((v && typeof v === 'object' ? v : {}) as Record<string, unknown>).filter(([, x]) => typeof x === 'string' && x)) as Record<string, string>;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x !== '') : []);
  return { names: pick(r.names), aliases: pick(r.aliases), added: list(r.added), removed: list(r.removed), descriptions: pick(r.descriptions) };
}

/**
 * Nomes das categorias escolhidos no painel. Ficam num ficheiro pequeno no armazenamento (como as cores das etiquetas) e na
 * cache de dados com a etiqueta `category-names`, que gravar limpa. O slug (endereço) da categoria nunca muda: só o nome.
 */
const cachedNames = unstable_cache(
  async (): Promise<CategoryNames> => {
    const { data, error } = await supabaseAdmin.storage.from(BUCKET()).download(FILE);
    if (error || !data) return EMPTY;
    try {
      return parse(JSON.parse(await data.text()));
    } catch {
      return EMPTY;
    }
  },
  ['category-names'],
  { tags: ['category-names'], revalidate: 3600 },
);

export async function getCategoryNames(): Promise<CategoryNames> {
  try {
    return await cachedNames();
  } catch {
    return EMPTY;
  }
}

/** Muda o ficheiro das categorias. Lê directamente (sem cache) e, se a leitura falhar, não grava por cima do que lá está. */
async function change(update: (current: CategoryNames) => CategoryNames): Promise<CategoryNames> {
  const { data } = await supabaseAdmin.storage.from(BUCKET()).download(FILE);
  if (!data) {
    // Sem leitura só se segue se o ficheiro ainda não existir.
    const { data: found, error: listError } = await supabaseAdmin.storage.from(BUCKET()).list('partilhado/_config', { search: 'categoria-nomes.json' });
    if (listError || found?.some((f) => f.name === 'categoria-nomes.json')) throw new Error('Não foi possível ler as categorias. Tente de novo.');
  }
  let current = EMPTY;
  try {
    if (data) current = parse(JSON.parse(await data.text()));
  } catch {
    current = EMPTY;
  }
  const next = update(current);
  const { error } = await supabaseAdmin.storage
    .from(BUCKET())
    .upload(FILE, Buffer.from(JSON.stringify(next)), { upsert: true, contentType: 'application/json' });
  if (error) throw new Error(error.message);
  try {
    revalidateTag('category-names', { expire: 0 });
  } catch {
    /* fora de um pedido */
  }
  return next;
}

/** Grava (ou, com `name` nulo, retira) o nome de uma categoria. */
export function setCategoryName(slug: string, name: string | null): Promise<CategoryNames> {
  return change((current) => {
    const next: CategoryNames = { ...current, names: { ...current.names }, aliases: { ...current.aliases } };
    for (const [k, v] of Object.entries(next.aliases)) if (v === slug) delete next.aliases[k]; // o nome antigo deixa de apontar para aqui
    if (name) {
      next.names[slug] = name;
      const alias = keyOf(name);
      if (alias && alias !== slug) next.aliases[alias] = slug;
    } else {
      delete next.names[slug];
    }
    return next;
  });
}

/** Acrescenta uma categoria (ou volta a trazer uma eliminada) com o nome e a descrição. */
export function addCategory(slug: string, name: string, description: string): Promise<CategoryNames> {
  return change((c) => ({
    ...c,
    names: { ...c.names, [slug]: name },
    descriptions: { ...c.descriptions, [slug]: description },
    added: [...new Set([...c.added, slug])],
    removed: c.removed.filter((s) => s !== slug),
  }));
}

export function setCategoryDescription(slug: string, description: string): Promise<CategoryNames> {
  return change((c) => ({ ...c, descriptions: { ...c.descriptions, [slug]: description } }));
}

/** Elimina da lista do painel (só se chama para categorias sem artigos). */
export function removeCategory(slug: string): Promise<CategoryNames> {
  return change((c) => {
    const next: CategoryNames = { ...c, names: { ...c.names }, descriptions: { ...c.descriptions }, aliases: { ...c.aliases }, added: c.added.filter((s) => s !== slug), removed: [...new Set([...c.removed, slug])] };
    delete next.names[slug];
    delete next.descriptions[slug];
    for (const [k, v] of Object.entries(next.aliases)) if (v === slug) delete next.aliases[k];
    return next;
  });
}
