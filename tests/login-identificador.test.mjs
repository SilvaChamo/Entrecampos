import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// O Node não conhece o atalho "@/" do Next.
registerHooks({
  resolve: (spec, context, next) => next(spec.startsWith('@/') ? new URL(`../src/${spec.slice(2)}.ts`, import.meta.url).href : spec, context),
});
const { findSiteEmailByLogin } = await import('../src/lib/site-accounts.ts');

const account = (email, user_metadata = {}, site = 'entrecampos') => ({
  email,
  user_metadata,
  app_metadata: { [site]: { role: 'Editor', approved: true } },
});

const users = [
  account('ana.m@exemplo.test', { username: 'anam', first_name: 'Ana', last_name: 'Matola', full_name: 'Ana Matola', alcunha: 'Aninha', displayNameType: 'alcunha' }),
  account('rui@exemplo.test', { first_name: 'Rui', last_name: 'João', displayNameType: 'last_name', alcunha: 'Repetida' }),
  account('eva@exemplo.test', { full_name: 'Eva Sitoe', alcunha: 'repetida' }),
  account('google@exemplo.test', { name: 'Conta Google' }),
  account('outra@exemplo.test', { username: 'ana matola', alcunha: 'anam' }, 'outrosite'),
  account('copia@exemplo.test', { alcunha: 'anam' }),
];
const db = { auth: { admin: { listUsers: async () => ({ data: { users }, error: null }) } } };
const find = (login) => findSiteEmailByLogin(db, login);

test('entra com nome de utilizador, alcunha, nome da conta ou nome público', async () => {
  for (const login of ['anam', 'ana.m', 'Aninha', 'Ana Matola', '  ana   MATOLA ']) {
    assert.equal(await find(login), 'ana.m@exemplo.test', login);
  }
  assert.equal(await find('João'), 'rui@exemplo.test'); // nome público escolhido, acento escrito em separado
  assert.equal(await find('eva sitoe'), 'eva@exemplo.test');
  assert.equal(await find('conta google'), 'google@exemplo.test');
});

test('nunca adivinha nem sai das contas deste site', async () => {
  assert.equal(await find('Repetida'), null); // alcunha de duas contas
  assert.equal(await find('outra'), null); // conta de outro site
  assert.equal(await find('ana'), null); // primeiro nome que não foi escolhido como nome público
  assert.equal(await find('ninguém'), null);
  assert.equal(await find('   '), null);
});
