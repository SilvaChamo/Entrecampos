import test from 'node:test';
import assert from 'node:assert/strict';

const { newsStatus } = await import('../src/lib/news-status.ts');

test('quem publica escolhe os quatro estados, guardados como as listas os lêem', () => {
  for (const [pedido, gravado] of [['published', 'published'], ['pending', 'pending'], ['draft', 'Draft'], ['archived', 'Archived']]) {
    assert.deepEqual(newsStatus(pedido, true, 'Draft'), { status: gravado });
  }
});

test('quem não publica nunca põe a notícia no ar', () => {
  for (const pedido of ['published', 'Published', 'PUBLISHED']) assert.equal(newsStatus(pedido, false).code, 403);
  assert.deepEqual(newsStatus(undefined, false), { status: 'pending' });
  assert.deepEqual(newsStatus('draft', false), { status: 'Draft' });
  assert.deepEqual(newsStatus('archived', false), { status: 'Archived' });
  assert.equal(newsStatus('scheduled', false, 'scheduled').code, 400);
});

test('sem escolha, rascunho, arquivo e lixo mantêm-se', () => {
  for (const actual of ['Draft', 'Archived', 'Trash']) assert.deepEqual(newsStatus(undefined, true, actual), {});
  assert.deepEqual(newsStatus(undefined, true, 'pending'), { status: 'published' });
});

test('estados fora da lista só se mantêm se já forem os da notícia', () => {
  assert.deepEqual(newsStatus('trash', true, 'Trash'), {});
  assert.deepEqual(newsStatus('scheduled', true, 'scheduled'), {});
  assert.equal(newsStatus('trash', true, 'published').code, 400);
  assert.equal(newsStatus('toString', true).code, 400);
  assert.equal(newsStatus('', true).code, 400);
});

test('cada estado grava-se sempre com a mesma grafia', async () => {
  const { storedStatus } = await import('../src/lib/news-status.ts');
  for (const [escrito, gravado] of [['Published', 'published'], ['PENDING', 'pending'], ['draft', 'Draft'], ['archived', 'Archived'], ['trash', 'Trash'], ['Trash', 'Trash']]) assert.equal(storedStatus(escrito), gravado);
});

test('do lixo volta ao estado anterior; sem ele, a rascunho', async () => {
  const { restoredStatus } = await import('../src/lib/news-status.ts');
  assert.equal(restoredStatus('published'), 'published');
  assert.equal(restoredStatus('pending'), 'pending');
  for (const v of [undefined, null, '', 'Trash', 'toString']) assert.equal(restoredStatus(v), 'Draft');
});

test('título obrigatório até 90 letras e resumo para publicar; título antigo comprido sem mudanças passa', async () => {
  const { checkNewsText } = await import('../src/lib/news-limits.ts');
  const long = 'a'.repeat(100);
  assert.equal(checkNewsText('Título', 'Resumo'), null);
  assert.equal(checkNewsText('Título', undefined), null);
  assert.ok(checkNewsText('', 'Resumo'));
  assert.ok(checkNewsText('Título', ' '));
  assert.ok(checkNewsText(long, 'Resumo'));
  assert.ok(checkNewsText(long, 'Resumo', 'outro'));
  assert.equal(checkNewsText(long, 'Resumo', long), null);
});

test('o estado de antes do lixo guarda-se e esquece-se depois de restaurar', async () => {
  const { lembrarEstados } = await import('../src/lib/news-extras.ts');
  const guardado = lembrarEstados({ recortes: {} }, [['n1', 'pending'], ['n2', 'Draft']]);
  assert.deepEqual(guardado, { recortes: {}, antesDoLixo: { n1: 'pending', n2: 'Draft' } });
  assert.deepEqual(lembrarEstados(guardado, [['n1', null]]).antesDoLixo, { n2: 'Draft' });
});

test('as redes vêm marcadas só na primeira publicação', async () => {
  const { redesMarcadas } = await import('../src/lib/news-status.ts');
  const redes = ['facebook', 'threads'];
  for (const estado of ['', 'draft', 'pending', 'scheduled']) assert.deepEqual(redesMarcadas(redes, ['threads'], estado), ['facebook']);
  for (const estado of ['published', 'Archived']) {
    assert.deepEqual(redesMarcadas(redes, [], estado), []);
    assert.deepEqual(redesMarcadas(redes, ['threads'], estado), ['threads']);
  }
});
