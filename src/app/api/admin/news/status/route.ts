import { NextRequest, NextResponse, after } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAuth } from '@/lib/api-guard';
import { hasPermission } from '@/lib/permissions';
import { refreshNews, refreshSite } from '@/lib/refresh-site';
import { attachToNextSchedule } from '@/lib/newsletter';
import { shareToEnabled } from '@/lib/social';
import { shareEverywhere } from '@/lib/noticias-email';
import { restoredStatus, storedStatus } from '@/lib/news-status';
import { alterarLinha, lerLinha } from '@/lib/assinaturas';
import { EXTRAS_SLUG, lembrarEstados, lembrarPublicacao, type NewsExtras } from '@/lib/news-extras';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Supports both new format (sb_secret_...) and legacy JWT
const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseAdmin = createClient(supabaseUrl, serviceKey);

const SITE_ID = process.env.NEXT_PUBLIC_SITE_ID || 'entrecampos'; // só notícias deste site
// comparados em minúsculas; `restore` tira do lixo e devolve cada notícia ao estado que tinha
const ALLOWED_STATUS = ['published', 'draft', 'pending', 'trash', 'archived', 'restore'];

export async function POST(req: NextRequest) {
  const guard = await requireAuth('publicar_artigos', 'rever_artigos');
  if ('error' in guard) return guard.error;
  try {
    const { id, ids, status, share } = await req.json();

    if (typeof status !== 'string' || !ALLOWED_STATUS.includes(status.toLowerCase())) {
      return NextResponse.json({ error: 'Status inválido' }, { status: 400 });
    }
    // Só quem pode publicar publica; quem só revê não pode pôr a notícia online.
    if (status.toLowerCase() === 'published' && !hasPermission(guard.session.role, 'publicar_artigos')) {
      return NextResponse.json({ error: 'Não tem permissão para publicar.' }, { status: 403 });
    }

    const targetIds: string[] = ((ids ? ids : id ? [id] : []) as unknown[]).map(String);

    if (targetIds.length === 0) {
      return NextResponse.json({ error: 'ID(s) obrigatório(s)' }, { status: 400 });
    }

    // Notícias afectadas (antes de mudar): para refazer só as suas categorias.
    const { data: affected, error: readError } = await supabaseAdmin.from('news').select('*').eq('site_id', SITE_ID).in('id', targetIds);
    if (readError) return NextResponse.json({ error: readError.message }, { status: 500 });
    const rows = affected ?? [];
    const key = status.toLowerCase();
    // Um rascunho pode não ter descrição, mas não vai para o ar sem ela.
    if (key === 'published' && rows.some((r) => String(r.status).toLowerCase() === 'draft' && !String(r.summary ?? '').trim())) {
      return NextResponse.json({ error: 'A notícia precisa de uma descrição (resumo) para ser publicada.' }, { status: 400 });
    }

    // Que notícias passam a cada estado (ao restaurar, cada uma pode voltar a um diferente).
    const groups = new Map<string, string[]>();
    if (key === 'restore') {
      const extras = await lerLinha<NewsExtras>(EXTRAS_SLUG);
      for (const row of rows) {
        const to = restoredStatus(extras?.antesDoLixo?.[String(row.id)]);
        groups.set(to, [...(groups.get(to) ?? []), String(row.id)]);
      }
      if (groups.has('published') && !hasPermission(guard.session.role, 'publicar_artigos')) {
        return NextResponse.json({ error: 'Não tem permissão para publicar.' }, { status: 403 });
      }
    } else groups.set(storedStatus(key), targetIds);

    // Antes de ir para o lixo guarda-se o estado actual; depois de restaurar, esquece-se.
    if (key === 'trash') {
      const antes = rows.filter((r) => String(r.status).toLowerCase() !== 'trash').map((r): [string, string] => [String(r.id), String(r.status || 'published')]);
      if (antes.length) await alterarLinha<NewsExtras>(EXTRAS_SLUG, (c) => lembrarEstados(c, antes));
    }

    let error: { message: string } | null = null;
    for (const [to, group] of groups) {
      ({ error } = await supabaseAdmin.from('news').update({ status: to }).eq('site_id', SITE_ID).in('id', group));
      if (error) break;
    }

    if (error) {
      console.error('Supabase error:', error);
      const missing = /Could not find the 'status' column/i.test(error.message);
      return NextResponse.json(
        { error: missing ? 'A tabela news ainda não tem a coluna status: corra sql/entrecampos-colunas.sql no Supabase.' : error.message },
        { status: 500 }
      );
    }
    if (key === 'restore') {
      await alterarLinha<NewsExtras>(EXTRAS_SLUG, (c) => lembrarEstados(c, targetIds.map((i): [string, null] => [i, null]))).catch(() => {});
    }

    // O que estava por publicar entra agora na fila da newsletter, mesmo escrito há dias.
    if (key === 'published') {
      const porPublicar = rows.filter((r) => ['pending', 'draft'].includes(String(r.status).toLowerCase())).map((r) => String(r.slug));
      if (porPublicar.length) await alterarLinha<NewsExtras>(EXTRAS_SLUG, (c) => lembrarPublicacao(c, porPublicar, new Date().toISOString())).catch((e) => console.error('[newsletter] hora de publicação:', e));
    }

    // Publicar: limpeza dirigida. Restaurar ou retirar do site (rascunho, lixo, arquivo, pendente): limpeza geral, porque outras páginas podem ter o link.
    // Restaurar não é publicar de novo: não volta à newsletter nem às redes.
    let redes = '';
    if (key === 'published') {
      // As que acabam de ser publicadas (antes não estavam) entram no próximo envio agendado da newsletter.
      const novas = rows.filter((n) => String(n.status ?? '').toLowerCase() !== 'published');
      for (const n of novas) await attachToNextSchedule(n.slug);
      refreshNews(rows);
      // Publicada à mão (por exemplo, a partir dos pendentes): as redes ligadas no painel também a recebem, sem travar a resposta.
      // O botão «Publicar» das Pendentes pede a partilha de uma notícia e espera pelo resumo, para o mostrar.
      if (share === true && targetIds.length === 1 && novas.length === 1) redes = await shareEverywhere(targetIds[0]);
      else if (novas.length) after(async () => { for (const n of novas) await shareToEnabled(String(n.id)); });
    }
    else refreshSite();
    return NextResponse.json({ success: true, updated: targetIds.length, redes });
  } catch (err: any) {
    console.error('Erro ao actualizar status:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
