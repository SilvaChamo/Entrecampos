import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columnistCards, isEditorialCategory, isOpinionCategory } from '../src/lib/columnist-utils.ts';
import { normalizeHomeLayout } from '../src/lib/home-sections.ts';

const post = (slug, categorySlug, author, date) => ({ slug, title: slug, date, author, categorySlug, extraCategories: [] });

test('Opinião e Editorial são categorias reservadas', () => {
  assert.ok(isOpinionCategory('Opinião'));
  assert.ok(isOpinionCategory('editorial'));
  assert.ok(isEditorialCategory('Editorial'));
  assert.ok(!isEditorialCategory('opiniao'));
  assert.ok(!isOpinionCategory('agricultura'));
});

test('secção Colunistas: editorial mais recente primeiro, depois a opinião mais recente de cada um', () => {
  const posts = [
    post('velho', 'opiniao', 'Ana', '2026-01-01'),
    post('novo', 'opiniao', 'ana', '2026-02-01'),
    post('noticia', 'agricultura', 'Ana', '2026-03-01'),
    post('editorial-1', 'editorial', 'Admin', '2026-01-01'),
    post('editorial-2', 'editorial', 'Admin', '2026-02-01'),
  ];
  const cards = columnistCards([{ autor: 'Ana' }, { autor: 'Rui' }], posts, { autor: '' });
  assert.deepEqual(cards.map((c) => c.post?.slug ?? null), ['editorial-2', 'novo', null]);
  assert.equal(columnistCards([], [], { autor: '' }).length, 0);
  // O administrador sem nível de colunista só aparece depois de escrever opinião.
  const admins = [{ autor: 'Ana', soComArtigos: true }, { autor: 'Admin', soComArtigos: true }];
  assert.deepEqual(columnistCards(admins, posts.slice(0, 3), { autor: '' }).map((c) => c.columnist.autor), ['Ana']);
});

test('Colunistas entra logo a seguir a Ver agora numa disposição já guardada', () => {
  const layout = normalizeHomeLayout({ main2: ['ver-agora', 'agro-negocio', 'oportunidades'] });
  assert.deepEqual(layout.main2, ['ver-agora', 'colunistas', 'agro-negocio', 'oportunidades']);
  assert.deepEqual(normalizeHomeLayout({ side: ['ver-agora'] }).side.slice(0, 2), ['ver-agora', 'colunistas']);
  assert.deepEqual(normalizeHomeLayout({ main2: ['ver-agora'], bottom: ['colunistas'] }).bottom.slice(0, 1), ['colunistas']);
});
