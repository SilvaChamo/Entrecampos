import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todasAsLinhas } from '../src/lib/todas-as-linhas.ts';

const base = (n) => async (de, ate) => ({ data: Array.from({ length: n }, (_, i) => i).slice(de, ate + 1), error: null });

test('lê todas as linhas, para lá das 1000 de cada pedido', async () => {
  for (const n of [0, 999, 1000, 1266, 2000]) assert.equal((await todasAsLinhas(base(n))).data.length, n);
});

test('um erro numa página não devolve uma lista a meio', async () => {
  const r = await todasAsLinhas(async (de) => (de ? { data: null, error: { message: 'falhou' } } : base(1500)(0, 999)));
  assert.equal(r.data, null);
  assert.equal(r.error.message, 'falhou');
});
