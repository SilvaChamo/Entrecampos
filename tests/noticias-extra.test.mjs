import test from 'node:test';
import assert from 'node:assert/strict';

const { recorteValido, applyRecorte, EXTRAS_SLUG } = await import('../src/lib/news-extras.ts');
const rect = { x: 1, y: 2, width: 30, height: 40 };

test('a linha é só deste site', () => assert.equal(EXTRAS_SLUG, 'entrecampos_noticias_extra'));

test('recorte só é aceite com foto, original diferente e área válida', () => {
  assert.deepEqual(recorteValido({ original: '/a.webp', rect }, '/b.webp'), { url: '/b.webp', original: '/a.webp', rect });
  assert.equal(recorteValido({ original: '/a.webp', rect }, '/a.webp'), null);
  assert.equal(recorteValido({ original: 'javascript:x', rect }, '/b.webp'), null);
  assert.equal(recorteValido({ original: '/a.webp', rect: { ...rect, width: 0 } }, '/b.webp'), null);
  assert.equal(recorteValido(null, '/b.webp'), null);
});

test('guardar e apagar o recorte não mexe nos das outras notícias', () => {
  const r = { url: '/b.webp', original: '/a.webp', rect };
  const row = applyRecorte(applyRecorte(null, '1', r), '2', r);
  assert.deepEqual(Object.keys(applyRecorte(row, '1', null).recortes), ['2']);
});
