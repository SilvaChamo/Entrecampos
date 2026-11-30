import { NextResponse } from 'next/server';
import { createClient, type User } from '@supabase/supabase-js';
import { requireAuth } from '@/lib/api-guard';
import { siteAccess } from '@/lib/site-accounts';
import { canSignNews } from '@/lib/permissions';
import { displayNameOf } from '@/lib/display-name';

export const dynamic = 'force-dynamic';

/** Contas que podem assinar notícias, para o administrador trocar o autor no editor. */
export async function GET() {
  const guard = await requireAuth('acesso_total');
  if ('error' in guard) return guard.error;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
  const all: User[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    all.push(...data.users);
    if (data.users.length < 1000) break;
  }
  const contas = all.filter((u) => canSignNews(siteAccess(u))).map((u) => ({ id: u.id, nome: displayNameOf(u), conta: String(u.user_metadata?.username || u.email?.split('@')[0] || '') }));
  // Duas contas com o mesmo nome: o selector junta o nome de utilizador para as distinguir.
  const autores = contas
    .map((c) => ({ id: c.id, nome: c.nome, rotulo: contas.filter((o) => o.nome === c.nome).length > 1 ? `${c.nome} (${c.conta})` : c.nome }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt'));
  return NextResponse.json({ autores });
}
