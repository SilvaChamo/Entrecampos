import test from 'node:test';
import assert from 'node:assert/strict';

const { changeSettings, metricoolConnected, metricoolPublish, metricoolText, networkOn, scheduledPost } = await import('../src/lib/metricool.ts');

const keys = { token: 'segredo', userId: '7', blogId: '42' };
const news = { title: 'Título', summary: 'Resumo', url: 'https://entrecamposblog.com/noticias/x', image: 'https://entrecamposblog.com/imagem-social/1' };

/** fetch falso: guarda os pedidos e responde pelo caminho. */
function fake(routes) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: new URL(url), init });
    const [status, body] = routes[new URL(url).pathname] ?? [404, 'nada'];
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  };
  return calls;
}

test('redes ligadas: só as que a marca indicada tem na Metricool', async () => {
  const calls = fake({ '/api/v2/settings/brands': [200, { data: [{ id: 1, networksData: { twitterData: 'a' } }, { id: 42, networksData: { facebookData: 'p', instagramData: 'i', linkedinData: null, tiktokData: 't' } }] }] });
  assert.deepEqual(await metricoolConnected(keys), ['facebook', 'instagram']);
  assert.equal(calls[0].init.headers['X-Mc-Auth'], 'segredo');
  assert.equal(calls[0].url.searchParams.get('blogId'), '42');
  assert.ok(!calls[0].url.href.includes('segredo'));
  await assert.rejects(metricoolConnected({ ...keys, blogId: '9' }), /marca/);
});

test('publica já (dois minutos à frente, hora de Maputo) com a foto normalizada', async () => {
  assert.deepEqual(scheduledPost('facebook', 't', 'i', new Date('2026-11-30T23:59:00Z')).publicationDate, { dateTime: '2026-12-01T02:01:00', timezone: 'Africa/Maputo' });
  const calls = fake({ '/api/actions/normalize/image/url': [200, 'https://static.metricool.com/f.jpg'], '/api/v2/scheduler/posts': [200, { data: { id: 99 } }] });
  assert.equal(await metricoolPublish(keys, 'facebook', news), '99');
  const post = JSON.parse(calls[1].init.body);
  assert.equal(calls[1].init.method, 'POST');
  assert.deepEqual(post.providers, [{ network: 'facebook' }]);
  assert.deepEqual(post.media, ['https://static.metricool.com/f.jpg']);
  assert.equal(post.autoPublish, true);
});

test('sem normalização segue a foto pública, e o erro nunca mostra o token', async () => {
  const calls = fake({ '/api/v2/scheduler/posts': [200, { data: { id: 1 } }] });
  await metricoolPublish(keys, 'linkedin', news);
  assert.deepEqual(JSON.parse(calls[1].init.body).media, [news.image]);
  fake({ '/api/v2/scheduler/posts': [401, 'token segredo inválido'] });
  await assert.rejects(metricoolPublish(keys, 'linkedin', news), (e) => /401/.test(e.message) && !e.message.includes('segredo'));
});

test('o texto respeita o limite de cada rede', () => {
  const long = { ...news, summary: 'a'.repeat(1000) };
  assert.ok(metricoolText('twitter', long).length - long.url.length + 23 <= 280);
  assert.ok(metricoolText('bluesky', long).length <= 300);
  assert.ok(metricoolText('threads', long).length <= 500);
  assert.ok(!metricoolText('instagram', news).includes('https://'));
});

test('o Instagram publica sozinho', () => {
  assert.deepEqual(scheduledPost('instagram', 't', 'i').instagramData, { autoPublish: true });
});

test('rede ligada na Metricool partilha sozinha até ser desligada à mão', () => {
  assert.equal(networkOn({ facebook: false }, ['facebook'], 'facebook'), true);
  assert.equal(networkOn(null, [], 'facebook'), false);
  const off = changeSettings({ linkedin: true }, { facebook: false });
  assert.equal(networkOn(off, ['facebook'], 'facebook'), false);
  assert.equal(networkOn(off, [], 'linkedin'), true);
  assert.equal(networkOn(changeSettings(off, { facebook: true }), ['facebook'], 'facebook'), true);
});
