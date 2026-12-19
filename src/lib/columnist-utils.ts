/* Ajudantes sem dependências do servidor: servem o painel (navegador), a API e a home. */
/** Mesmo autor? (sem maiúsculas, acentos nem espaços a mais) */
const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const sameAuthor = (a: string, b: string) => norm(a) !== '' && norm(a) === norm(b);

/** Artigos publicados da categoria Opinião (principal ou extra), os mais recentes primeiro. */
export function opinionPosts<T extends { categorySlug: string; extraCategories: { slug: string }[]; date: string }>(posts: T[]): T[] {
  return posts
    .filter((p) => p.categorySlug === 'opiniao' || p.extraCategories.some((c) => c.slug === 'opiniao'))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Categorias reservadas: Opinião (colunistas e administrador) e Editorial (só o administrador). */
export const isOpinionCategory = (v: unknown) => typeof v === 'string' && ['opiniao', 'editorial'].includes(norm(v));
export const isEditorialCategory = (v: unknown) => typeof v === 'string' && norm(v) === 'editorial';

type Article = { slug: string; title: string; excerpt?: string; date: string; author: string; categorySlug: string; extraCategories: { slug: string }[] };

/** Cards da secção Colunistas: o Editorial mais recente (se houver) e, por colunista, o artigo de Opinião mais recente. */
export function columnistCards<C extends { autor: string; soComArtigos?: boolean }>(columnists: C[], posts: Article[], editorialCard: C) {
  const opinion = opinionPosts(posts);
  const editorial = posts
    .filter((p) => p.categorySlug === 'editorial' || p.extraCategories.some((c) => c.slug === 'editorial'))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const short = (p?: Article) => (p ? { slug: p.slug, title: p.title, excerpt: (p.excerpt ?? '').slice(0, 220).replace(/[.\s]+$/, '') } : null);
  return [
    ...(editorial ? [{ columnist: editorialCard, post: short(editorial) }] : []),
    ...columnists
      .map((columnist) => ({ columnist, post: short(opinion.find((p) => sameAuthor(p.author, columnist.autor))) }))
      .filter((c) => c.post || !c.columnist.soComArtigos),
  ];
}
