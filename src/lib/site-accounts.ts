import type { SupabaseClient, User } from '@supabase/supabase-js';
import { ESQUEMA, LOGIN_PROPRIO } from '@/lib/base-dados';
import { displayNameOf } from '@/lib/display-name';

/**
 * As contas (Supabase Auth) são partilhadas por vários sites. O EntreCAMPOS só reconhece as suas:
 * as que têm `app_metadata.entrecampos = { role, approved }`. app_metadata só o servidor (chave de serviço)
 * escreve, por isso ninguém se pode dar acesso a si próprio. Contas dos outros sites nunca entram aqui:
 * não entram no painel, não aparecem na lista e não podem ser editadas, repostas nem apagadas.
 */
export const SITE_KEY = 'entrecampos';

/**
 * Segundos níveis, somados ao papel: `colunista` (Editor/Administrador que também é colunista) e `editor` (Colunista que também é editor).
 */
export type SiteAccess = { role: string; approved: boolean; colunista?: boolean; editor?: boolean };

export function siteAccess(user: Pick<User, 'app_metadata'> | null | undefined): SiteAccess | null {
  const raw = user?.app_metadata?.[SITE_KEY];
  if (!raw || typeof raw !== 'object') return null;
  const { role, approved, colunista, editor } = raw as { role?: unknown; approved?: unknown; colunista?: unknown; editor?: unknown };
  return { role: typeof role === 'string' && role ? role : 'Subscritor', approved: approved === true, colunista: colunista === true, editor: editor === true };
}

/** Mensagem da porta: conta criada noutro site. */
export const MSG_OUTRO_SITE = 'Esta conta não foi criada neste site';

/** A conta nasceu aqui: `app_metadata.sites` (só o servidor escreve) tem o site, ou tem o marcador antigo `app_metadata.entrecampos`. */
export function eContaDoSite(user: Pick<User, 'app_metadata'> | null | undefined) {
  const sites = user?.app_metadata?.sites;
  return (Array.isArray(sites) && sites.includes(SITE_KEY)) || isSiteAccount(user);
}

/** Conta marcada para outros sites e não para este: nunca se adopta. (Sem nenhuma marca = conta antiga, ainda por marcar.) */
export function contaDeOutroSite(user: Pick<User, 'app_metadata'> | null | undefined) {
  const sites = user?.app_metadata?.sites;
  return Array.isArray(sites) && sites.length > 0 && !eContaDoSite(user);
}

/** Papel que decide as permissões: Colunista que também é editor tem as do Editor. */
export const effectiveRole = (a: Pick<SiteAccess, 'role' | 'editor'>) => (a.editor === true && /^colunista$/i.test(a.role) ? 'Editor' : a.role);

export const isSiteAccount = (user: Pick<User, 'app_metadata'> | null | undefined) => siteAccess(user) !== null;

/** app_metadata com a parte do EntreCAMPOS actualizada (o resto, que é de outros sites, fica intacto). */
export function withSiteAccess(user: Pick<User, 'app_metadata'>, patch: Partial<SiteAccess>) {
  const current = siteAccess(user) ?? { role: 'Subscritor', approved: false };
  const raw = (user.app_metadata?.[SITE_KEY] as Record<string, unknown> | undefined) ?? {}; // mantém campos extra (ex.: subscription)
  return { ...(user.app_metadata || {}), [SITE_KEY]: { ...raw, ...current, ...patch } };
}

/** A conta serve só o EntreCAMPOS? (sem dados de outros sites, pode ser apagada de vez; senão só se retira o acesso) */
export function onlyThisSite(user: Pick<User, 'app_metadata'>) {
  const ignore = new Set(['provider', 'providers', SITE_KEY]);
  const sites = user.app_metadata?.sites;
  if (Array.isArray(sites) && sites.every((s) => s === SITE_KEY)) ignore.add('sites');
  return Object.keys(user.app_metadata || {}).every((k) => ignore.has(k));
}

/** Utilizador pedido por id, mas só se for conta do EntreCAMPOS; senão `null` (como se não existisse). */
export async function getSiteUser(db: SupabaseClient, id: string): Promise<User | null> {
  const { data, error } = await db.auth.admin.getUserById(id);
  if (error || !data?.user || !isSiteAccount(data.user)) return null;
  return data.user;
}

/**
 * Conta (de qualquer site) pelo e-mail. Usa a função SQL `user_id_by_email` (sql/procurar-utilizador-por-email.sql);
 * sem ela, percorre a lista de utilizadores, o que só chega até às primeiras 10 000 contas.
 */
export async function findUserByEmail(db: SupabaseClient, email: string): Promise<User | null> {
  const wanted = email.trim().toLowerCase();
  const { data: id, error: rpcError } = await db.schema(LOGIN_PROPRIO ? ESQUEMA : 'public').rpc('user_id_by_email', { p_email: wanted });
  if (!rpcError) {
    if (!id) return null;
    const { data } = await db.auth.admin.getUserById(String(id));
    return data?.user ?? null;
  }
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) return null;
    const hit = data.users.find((u) => (u.email || '').toLowerCase() === wanted);
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
  return null;
}

/** Utilizador do EntreCAMPOS pelo e-mail (null se não existir ou se for de outro site). */
export async function findSiteUserByEmail(db: SupabaseClient, email: string): Promise<User | null> {
  const user = await findUserByEmail(db, email);
  return user && isSiteAccount(user) ? user : null;
}

/** Texto de entrada normalizado: maiúsculas, espaços a mais e a forma de escrever os acentos não contam. */
export const normalizeLogin = (value: unknown) => String(value ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * E-mail da conta deste site que corresponde ao que se escreveu na entrada, por esta ordem: nome de utilizador
 * (user_metadata.username); parte do e-mail antes do @ (o "Nome de utilizador" que o painel mostra); alcunha, nome
 * da conta ou nome público. Só contas deste site; se a ordem que acerta tiver mais do que uma, não adivinha (null).
 */
export async function findSiteEmailByLogin(db: SupabaseClient, login: string): Promise<string | null> {
  const wanted = normalizeLogin(login);
  if (!wanted) return null;
  const is = (value: unknown) => normalizeLogin(value) === wanted;
  const byUsername: string[] = [];
  const byLocal: string[] = [];
  const byName: string[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) return null;
    for (const u of data.users) {
      if (!isSiteAccount(u) || !u.email) continue;
      const m = u.user_metadata || {};
      // O painel grava "first_name" e "last_name" como escolha do nome público.
      const chosen = m.displayNameType === 'first_name' ? m.first_name : m.displayNameType === 'last_name' ? m.last_name : '';
      if (is(m.username)) byUsername.push(u.email);
      else if (is(u.email.split('@')[0])) byLocal.push(u.email);
      else if ([m.alcunha, m.full_name, m.name, `${m.first_name || ''} ${m.last_name || ''}`, displayNameOf(u), chosen].some(is)) byName.push(u.email);
    }
    if (data.users.length < 1000) break;
  }
  const hits = [byUsername, byLocal, byName].find((list) => list.length) ?? [];
  return hits.length === 1 ? hits[0] : null;
}
