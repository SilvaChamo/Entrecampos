import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/api-guard';
import { categoryAliases, getCategories, getCategoryOptions } from '@/lib/news-data';
import { getCategoryColors } from '@/lib/category-colors';
import { addCategory, getCategoryNames, removeCategory, setCategoryDescription } from '@/lib/category-names';
import { refreshSite } from '@/lib/refresh-site';

/** Categorias com o número real de notícias publicadas (as mesmas contas que o site público usa). */
export async function GET() {
  const guard = await requireAuth('ler_artigos');
  if ('error' in guard) return guard.error;

  const [categories, options, colors, panel] = await Promise.all([getCategories(), getCategoryOptions(), getCategoryColors(), getCategoryNames()]);
  // `aliases`: nome novo (em forma de endereço) → categoria de sempre, para o formulário de notícias.
  const { names, added, removed, descriptions } = panel;
  return NextResponse.json({ items: categories, options, colors, aliases: categoryAliases(), names, added, removed, descriptions });
}

const SLUG = /^[a-z0-9-]{1,60}$/;
const clean = (v: unknown, max: number) => String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

async function save(work: () => Promise<unknown>) {
  try {
    await work();
    refreshSite();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Não foi possível guardar.' }, { status: 502 });
  }
}

/** Acrescenta uma categoria. */
export async function POST(req: NextRequest) {
  const guard = await requireAuth('editar_artigos');
  if ('error' in guard) return guard.error;
  const body = await req.json().catch(() => ({}));
  const slug = String(body.slug ?? '');
  const name = clean(body.name, 60);
  if (!SLUG.test(slug) || name.length < 2) return NextResponse.json({ error: 'Escreva o nome da categoria (2 a 60 letras).' }, { status: 400 });
  if (slug === 'opiniao') return NextResponse.json({ error: 'Opinião é só para colunistas.' }, { status: 400 });
  if ((await getCategoryOptions()).some((c) => c.slug === slug)) return NextResponse.json({ error: `«${name}» já existe.` }, { status: 409 });
  return save(() => addCategory(slug, name, clean(body.description, 160)));
}

/** Guarda a descrição (o nome e a cor têm rotas próprias). */
export async function PUT(req: NextRequest) {
  const guard = await requireAuth('editar_artigos');
  if ('error' in guard) return guard.error;
  const body = await req.json().catch(() => ({}));
  const slug = String(body.slug ?? '');
  if (!SLUG.test(slug)) return NextResponse.json({ error: 'Categoria inválida.' }, { status: 400 });
  return save(() => setCategoryDescription(slug, clean(body.description, 160)));
}

/** Elimina uma categoria sem artigos (com artigos, primeiro mudam-se para outra). */
export async function DELETE(req: NextRequest) {
  const guard = await requireAuth('editar_artigos');
  if ('error' in guard) return guard.error;
  const slug = String(req.nextUrl.searchParams.get('slug') ?? '');
  if (!SLUG.test(slug)) return NextResponse.json({ error: 'Categoria inválida.' }, { status: 400 });
  // As contagens são das notícias publicadas.
  const count = (await getCategories()).find((c) => c.slug === slug)?.count ?? 0;
  if (count > 0) return NextResponse.json({ error: `Esta categoria tem ${count} artigo${count === 1 ? '' : 's'}: passe-os para outra categoria antes de a eliminar.` }, { status: 409 });
  return save(() => removeCategory(slug));
}
