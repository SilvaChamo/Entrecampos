import { NextRequest, NextResponse } from 'next/server';
import { cookieOptions, SESSION_COOKIE, signSession } from '@/lib/local-session';
import { mapRole, translateAuthError } from '@/lib/auth';
import { verifyBootstrapAdmin } from '@/lib/bootstrap-admin';
import { clearAttempts, tooManyAttempts } from '@/lib/rate-limit';
import { eContaDoSite, effectiveRole, findSiteEmailByLogin, MSG_OUTRO_SITE, normalizeLogin, siteAccess } from '@/lib/site-accounts';
import { serverDb } from '@/lib/antispam';

// A mesma resposta quando a conta não existe, o nome é de várias contas ou a senha está errada.
const INVALID = 'Utilizador ou senha incorrectos.';

function startSession(user: { id: string; email: string; name: string; role: 'admin' | 'editor' | 'contribuidor' | 'guest'; colunista?: boolean }, extra: object = {}) {
  const res = NextResponse.json({ user, ...extra });
  res.cookies.set(SESSION_COOKIE, signSession(user), cookieOptions());
  return res;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // Aceita e-mail, nome de utilizador (ex.: "admin"), nome da conta ou alcunha.
    const login = normalizeLogin(body.email ?? body.login);
    const password = String(body.password || '');

    if (!login || !password) {
      return NextResponse.json({ error: 'Utilizador e senha são obrigatórios.' }, { status: 400 });
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const throttleKey = `${ip}|${login}`;
    if (tooManyAttempts(throttleKey)) {
      return NextResponse.json({ error: 'Demasiadas tentativas. Aguarde alguns minutos e tente de novo.' }, { status: 429 });
    }

    // 1) Acesso de emergência do administrador (definido só por variáveis de ambiente).
    const bootstrap = verifyBootstrapAdmin(login, password);
    if (bootstrap) {
      clearAttempts(throttleKey);
      return startSession({ ...bootstrap, role: 'admin' });
    }

    // 2) Utilizadores do painel (Supabase Auth): quem não escreve o e-mail tem-no procurado aqui, no servidor.
    let email = login;
    if (!login.includes('@')) {
      const resolved = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
        ? await Promise.race([
            findSiteEmailByLogin(serverDb(), login).catch(() => null),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 12000)),
          ])
        : null;
      if (!resolved) {
        return NextResponse.json({ error: INVALID }, { status: 401 });
      }
      email = resolved;
    }

    // Os vários identificadores de uma conta partilham o mesmo limite, para não multiplicarem as tentativas.
    const accountKey = `${ip}|conta:${email.toLowerCase()}`;
    if (tooManyAttempts(accountKey)) {
      return NextResponse.json({ error: INVALID }, { status: 401 });
    }

    const mode = process.env.AUTH_MODE || process.env.NEXT_PUBLIC_AUTH_MODE || 'supabase';
    if (mode === 'local') {
      return NextResponse.json({ error: INVALID }, { status: 401 });
    }

    const { createClient } = await import('@/lib/base-dados');
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      return NextResponse.json({ error: 'Supabase não configurado.' }, { status: 500 });
    }

    const supabase = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
      // Tempo-limite: sem resposta do Supabase, o pedido termina com erro em vez de ficar pendurado.
      global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) }) },
    });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      const message = error?.message || '';
      const wrong = !message || /invalid login credentials|invalid_credentials/i.test(message);
      return NextResponse.json({ error: wrong ? INVALID : translateAuthError(message) }, { status: 401 });
    }

    // Papel e aceitação vêm de app_metadata: só o painel/servidor (chave de serviço) os pode escrever.
    // user_metadata é editável pelo próprio utilizador e NUNCA decide permissões.
    // O Supabase Auth é partilhado com outros sites: só entram as contas deste (app_metadata.entrecampos) e já aceites.
    // A sessão do Supabase não se guarda aqui (persistSession: false), por isso recusar basta.
    if (!eContaDoSite(data.user)) {
      return NextResponse.json({ error: MSG_OUTRO_SITE }, { status: 403 });
    }
    const access = siteAccess(data.user);
    const meta = data.user.user_metadata || {};
    if (!access) {
      return NextResponse.json({ error: 'Esta conta não tem acesso ao painel do EntreCAMPOS.' }, { status: 403 });
    }
    if (!access.approved) {
      return NextResponse.json(
        { error: 'A sua conta ainda não foi aceite pelo administrador. Aguarde a aprovação para entrar no painel.' },
        { status: 403 }
      );
    }

    const role = mapRole(effectiveRole(access));
    const name =
      meta.full_name ||
      [meta.first_name, meta.last_name].filter(Boolean).join(' ').trim() ||
      meta.username ||
      login.split('@')[0];

    clearAttempts(throttleKey);
    clearAttempts(accountKey);
    return startSession(
      { id: data.user.id, email: data.user.email || login, name, role, colunista: /^colunista$/i.test(access.role) },
      { access_token: data.session?.access_token }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao autenticar';
    return NextResponse.json(
      { error: /fetch|timeout|abort/i.test(message) ? 'Servidor de autenticação inacessível.' : 'Erro ao autenticar.' },
      { status: 503 }
    );
  }
}
