import assert from 'node:assert/strict';
import { defaultInstitucional, normalizeInstitucional, paletteVars } from '../src/lib/institucional.ts';

const d = defaultInstitucional();
assert.deepEqual(normalizeInstitucional(undefined), d, 'sem nada guardado, vale o de origem');
assert.deepEqual(normalizeInstitucional(JSON.parse(JSON.stringify(d))), d, 'o conteúdo de origem não muda ao normalizar');

const n = normalizeInstitucional({
  cores: { verde: '#ABCDEF', claro: 'vermelho', vermelho: '#12' },
  destaque: { subtitulo: '  minúscula e ponto final.  ', destaque: '', botao1: '' },
  separadores: [{ titulo: 'x' }, { ligacao: 'javascript:alert(1)' }, { ligacao: '/pagina/contactos', itens: ['a', 5, ' b. '] }],
  rodape: { telefone: '+258 82 52 88 318', email: 'isto-nao-e-email' },
  servicos: { itens: [{ ligacao: '//evil.com' }] },
});
assert.equal(n.cores.verde, '#abcdef');
assert.equal(n.cores.claro, d.cores.claro, 'cor inválida volta à de origem');
assert.equal(n.cores.vermelho, d.cores.vermelho);
assert.equal(n.destaque.subtitulo, 'Minúscula e ponto final', 'maiúscula no início e sem ponto final');
assert.equal(n.destaque.destaque, '', 'o realce pode ficar vazio');
assert.equal(n.destaque.botao1, d.destaque.botao1, 'um botão vazio volta ao de origem');
assert.equal(n.separadores[0].titulo, 'X');
assert.equal(n.separadores[1].ligacao, d.separadores[1].ligacao, 'javascript: não passa');
assert.deepEqual(n.separadores[2].itens, ['A', 'B']);
assert.equal(n.separadores.length, 3);
assert.equal(n.rodape.telefone, '+258 82 52 88 318');
assert.equal(n.rodape.email, '', 'e-mail inválido fica vazio');
assert.equal(n.servicos.itens.length, 5, 'o número de serviços é fixo');
assert.equal(n.servicos.itens[0].ligacao, d.servicos.itens[0].ligacao, '//dominio não passa como ligação interna');
assert.equal(paletteVars(d.cores)['--i-verde'], '0 122 76');
console.log('institucional: ok');
