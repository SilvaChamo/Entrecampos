import { NextResponse } from 'next/server';
import { refreshNews, refreshSite, type NewsRef } from '@/lib/refresh-site';
import { setSuggestion } from '@/lib/suggestions';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/base-dados';
import { SESSION_COOKIE, verifySession } from '@/lib/local-session';
import { canEditNews, canSignNews, hasPermission } from '@/lib/permissions';
import { checkNewsText } from '@/lib/news-limits';
import { isUuid } from '@/lib/api-guard';
import { normalizeSpaces } from '@/lib/normalize-spaces';
import { getSiteUser, siteAccess } from '@/lib/site-accounts';
import { displayNameOf } from '@/lib/display-name';
import { isEditorialCategory } from '@/lib/columnist-utils';
import { attachToNextSchedule } from '@/lib/newsletter';
import { newsStatus } from '@/lib/news-status';
import { alterarLinha } from '@/lib/assinaturas';
import { applyRecorte, lembrarPublicacao, recorteValido, EXTRAS_SLUG, type NewsExtras, type Recorte } from '@/lib/news-extras';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

// Função para determinar o nome de exibição baseado nas preferências do utilizador
function getDisplayName(user: any): string {
  if (!user) return 'Administrador';
  
  const metadata = user.user_metadata || {};
  const displayNameType = metadata.displayNameType || 'full_name';
  const firstName = metadata.first_name || '';
  const lastName = metadata.last_name || '';
  const alcunha = metadata.alcunha || '';
  
  switch (displayNameType) {
    case 'alcunha':
      return alcunha || `${firstName} ${lastName}`.trim() || user.email?.split('@')[0] || 'Administrador';
    case 'first_name_only':
      return firstName || user.email?.split('@')[0] || 'Administrador';
    case 'full_name':
    default:
      return `${firstName} ${lastName}`.trim() || user.email?.split('@')[0] || 'Administrador';
  }
}

const SITE_ID = process.env.NEXT_PUBLIC_SITE_ID || 'entrecampos';

/** Só estes campos vêm do formulário; o resto (site_id, autor, views, datas…) é decidido no servidor. */
const WRITABLE_FIELDS = ['title', 'slug', 'content', 'summary', 'category', 'categories', 'image_url', 'image_caption', 'date'] as const;

const COLUMN_HELP =
  'Algumas colunas ainda não existem na tabela news (ver sql/entrecampos-colunas.sql); a notícia foi guardada sem: ';

/**
 * Grava; se a tabela não tiver alguma coluna (ex.: featured, author_name, status), repete sem ela
 * e devolve um aviso com as colunas que ficaram de fora.
 */
async function saveWithColumnFallback(
  run: (payload: Record<string, unknown>) => PromiseLike<{ data: any; error: any }>,
  payload: Record<string, unknown>,
  required: string[] = [],
) {
  const body = { ...payload };
  const dropped: string[] = [];
  for (let i = 0; i < 6; i++) {
    const result = await run(body);
    const column = /Could not find the '([^']+)' column/i.exec(result.error?.message || '')?.[1];
    if (!result.error || !column || !(column in body)) {
      return { ...result, warning: !result.error && dropped.length ? COLUMN_HELP + dropped.join(', ') : undefined };
    }
    if (required.includes(column)) {
      return {
        data: null,
        error: { message: `A tabela não tem a coluna ${column}: sem ela este utilizador não pode gravar (corra sql/entrecampos-colunas.sql).` },
        warning: undefined as string | undefined,
      };
    }
    delete body[column];
    dropped.push(column);
  }
  return { data: null, error: { message: 'Demasiadas colunas em falta na tabela news.' }, warning: undefined as string | undefined };
}

const isOpinion = (v: unknown) => typeof v === 'string' && v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '') === 'opiniao';
const NOT_OPINION_MSG = 'Só colunistas e o administrador escrevem artigos de Opinião. Escolha outra categoria.';
const NOT_EDITORIAL_MSG = 'Só o administrador escreve o Editorial. Escolha outra categoria.';

/** Categoria reservada que esta conta não pode pôr (a que o artigo já tinha pode manter-se). O colunista nem chega aqui: a sua é forçada. */
function reservedCategoryError(payload: any, before: any, isAdmin: boolean): string | null {
  if (isAdmin) return null;
  const of = (n: any) => [n?.category, ...(Array.isArray(n?.categories) ? n.categories : [])];
  if (of(payload).some(isEditorialCategory) && !of(before).some(isEditorialCategory)) return NOT_EDITORIAL_MSG;
  if (of(payload).some(isOpinion) && !of(before).some(isOpinion)) return NOT_OPINION_MSG;
  return null;
}

/** Faz a home, a categoria e a página de leitura mostrarem logo a notícia nova/editada (só o que mudou). */
function refreshPublicPages(...refs: NewsRef[]) {
  refreshNews(refs);
}

/** Guarda o recorte da foto fora da tabela `news`. A notícia já está gravada: uma falha aqui só dá aviso. */
async function saveRecorte(id: unknown, recorte: Recorte | null | undefined): Promise<string | undefined> {
  if (!id || recorte === undefined) return;
  try {
    await alterarLinha<NewsExtras>(EXTRAS_SLUG, (c) => applyRecorte(c, String(id), recorte));
  } catch (e) {
    console.error('Error saving news crop:', e);
    return 'A notícia foi guardada, mas o recorte da foto não ficou registado. Grave de novo.';
  }
}

const isPublished = (status: unknown) => String(status ?? '').toLowerCase() === 'published';

/** Hora em que a notícia foi para o ar, para entrar na newsletter mesmo escrita antes. Uma falha aqui não impede a publicação. */
async function marcarPublicada(slug: unknown) {
  if (!slug) return;
  await alterarLinha<NewsExtras>(EXTRAS_SLUG, (c) => lembrarPublicacao(c, [String(slug)], new Date().toISOString())).catch((e) => console.error('[newsletter] hora de publicação:', e));
}

/** "Sugestão de leitura": só quem publica a activa; falhar aqui não impede de gravar a notícia. */
async function applySuggestion(flag: unknown, canPublish: boolean, slug: unknown) {
  if (!canPublish || typeof flag !== 'boolean' || typeof slug !== 'string' || !slug) return;
  try {
    await setSuggestion(slug, flag);
  } catch (e) {
    console.error('[sugestoes] não foi possível gravar:', e instanceof Error ? e.message : e);
  }
}

export async function POST(request: Request) {
  try {
    // 1) Autenticação: cookie de sessão assinado, criado no login.
    const session = verifySession((await cookies()).get(SESSION_COOKIE)?.value);
    if (!session) {
      return NextResponse.json({ error: 'Sessão inválida ou expirada. Inicie sessão.' }, { status: 401 });
    }

    const data = await request.json();
    const { isEdit, id } = data as { isEdit?: boolean; id?: string };

    // 2) Autorização pelo papel (mesmas regras de src/lib/permissions.ts).
    // Ao editar, quem não tem «editar artigos» só passa se a notícia for sua e estiver por publicar (confirmado na base, mais abaixo).
    if (!hasPermission(session.role, 'criar_artigos') && !(isEdit && hasPermission(session.role, 'editar_artigos'))) {
      return NextResponse.json({ error: 'Não tem permissão para esta operação.' }, { status: 403 });
    }
    const canPublish = hasPermission(session.role, 'publicar_artigos');

    // 3) Campos permitidos; site e autor vêm do servidor/sessão, nunca do pedido.
    const payload: Record<string, unknown> = {};
    for (const field of WRITABLE_FIELDS) {
      if (data[field] !== undefined) payload[field] = data[field];
    }
    // Várias categorias: lista limpa e sem repetições; a primeira passa a ser a categoria principal.
    if (payload.categories !== undefined) {
      const list = Array.isArray(payload.categories)
        ? [...new Set((payload.categories as unknown[]).map((c) => String(c ?? '').trim().toLowerCase().slice(0, 60)).filter(Boolean))].slice(0, 12)
        : [];
      if (list.length > 0) {
        payload.categories = list;
        payload.category = list[0];
      } else {
        delete payload.categories;
      }
    }
    // O editor grava os espaços como &nbsp;, o que impede o texto de quebrar linha na leitura.
    if (typeof payload.content === 'string') payload.content = normalizeSpaces(payload.content);
    if (payload.image_caption !== undefined) payload.image_caption = String(payload.image_caption ?? '').trim().slice(0, 300);
    payload.site_id = SITE_ID;
    // Só quem publica destaca; o estado decide-se mais abaixo (src/lib/news-status.ts).
    if (canPublish && data.featured !== undefined) payload.featured = !!data.featured;

    // Nome de exibição do autor, segundo as preferências do utilizador autenticado.
    // O acesso de emergência não tem conta no Supabase (id sem formato UUID): fica sem author_id.
    const finalAuthorId = isUuid(session.id) ? session.id : null;
    let finalAuthorName = session.name || 'Administrador';
    let isColumnist = false;
    if (finalAuthorId) {
      const { data: userData } = await supabaseAdmin.auth.admin.getUserById(finalAuthorId);
      if (userData?.user) {
        finalAuthorName = getDisplayName(userData.user);
        // Colunista (nível próprio ou somado a outro papel) escreve só opinião: a categoria é sempre Opinião, sem destaque, venha o que vier do formulário.
        // Quem publica (Editor e colunista) publica direto; o colunista simples fica nos pendentes. Isso decide-o `canPublish`, não este bloco.
        const access = siteAccess(userData.user);
        // O administrador com perfil de colunista não fica limitado: só ganha o card na secção Colunistas.
        isColumnist = access?.role !== 'Administrador' && (access?.colunista === true || /^colunista$/i.test(access?.role ?? ''));
        if (isColumnist) {
          payload.category = 'Opinião';
          payload.categories = [];
          payload.featured = false;
        }
      }
    }

    // Só o editor completo manda `recorte` (a edição rápida não o apaga).
    const recorte = data.recorte === undefined ? undefined : recorteValido(data.recorte, payload.image_url);

    if (isEdit) {
      if (!id) {
        return NextResponse.json({ error: 'ID is required for editing' }, { status: 400 });
      }
      
      const updatePayload: any = { ...payload };
      // Estado e sítio de antes da gravação: a categoria/endereço antigos também têm de se refazer.
      const { data: before } = await supabaseAdmin.from('news').select('*').eq('id', id).eq('site_id', SITE_ID).maybeSingle();
      if (!canEditNews(session.role, session.id, before)) {
        return NextResponse.json({ error: 'Só pode editar as suas notícias enquanto não estão publicadas.' }, { status: 403 });
      }
      // Título sempre obrigatório (até ao limite); a descrição também, menos num rascunho.
      const draft = String(data.status ?? before?.status ?? '').toLowerCase() === 'draft';
      const textError = checkNewsText(payload.title ?? before?.title, draft ? undefined : payload.summary, before?.title);
      if (textError) return NextResponse.json({ error: textError }, { status: 400 });
      // Quem escreve notícias não escreve Opinião nem Editorial (um artigo que já o é pode ser editado por quem tem permissão para o fazer).
      const reserved = isColumnist ? null : reservedCategoryError(payload, before, session.role === 'admin');
      if (reserved) return NextResponse.json({ error: reserved }, { status: 400 });
      const state = newsStatus(data.status, canPublish, before?.status);
      if ('error' in state) return NextResponse.json({ error: state.error }, { status: state.code });
      if (state.status) updatePayload.status = state.status;
      // Editar não muda a assinatura, salvo se o administrador escolher outro autor.
      if (data.autor) {
        if (session.role !== 'admin') return NextResponse.json({ error: 'Só o administrador troca o autor.' }, { status: 403 });
        const autor = isUuid(String(data.autor)) ? await getSiteUser(supabaseAdmin, String(data.autor)) : null;
        if (!autor || !canSignNews(siteAccess(autor))) return NextResponse.json({ error: 'O autor escolhido não pode assinar notícias.' }, { status: 400 });
        updatePayload.author_id = autor.id;
        updatePayload.author_name = displayNameOf(autor);
      }

      const { data: updateData, error, warning } = await saveWithColumnFallback(
        (body) => supabaseAdmin.from('news').update(body).eq('id', id).eq('site_id', SITE_ID).select(),
        updatePayload,
        // Sem a coluna, um rascunho ficaria publicado sem aviso: só a publicação passa sem ela.
        state.status && !isPublished(state.status) ? ['status'] : [],
      );

      if (error) throw error;
      // Nenhuma linha actualizada (id errado ou de outro site): não se diz que gravou.
      if (!updateData || updateData.length === 0) {
        return NextResponse.json({ error: 'Notícia não encontrada: nada foi actualizado.' }, { status: 404 });
      }
      const cropWarning = await saveRecorte(id, recorte);
      await applySuggestion(data.suggest, canPublish, updateData[0]?.slug);
      const was = isPublished(before?.status ?? 'published');
      const now = isPublished(state.status ?? before?.status ?? 'published');
      // Acabou de ser publicada (era rascunho, pendente…): entra no próximo envio agendado da newsletter.
      if (!was && now) await attachToNextSchedule(updateData[0]?.slug);
      if (state.status === 'published' && ['pending', 'draft'].includes(String(before?.status).toLowerCase())) await marcarPublicada(updateData[0]?.slug);
      // Saiu do site: limpeza geral, porque outras páginas podem ter o link.
      if (was && !now) refreshSite();
      else refreshPublicPages(before ?? {}, updateData[0] ?? {});
      return NextResponse.json({ success: true, data: updateData, warning: warning || cropWarning });
    } else {
      const reserved = isColumnist ? null : reservedCategoryError(payload, null, session.role === 'admin');
      if (reserved) return NextResponse.json({ error: reserved }, { status: 400 });
      const state = newsStatus(data.status, canPublish);
      if ('error' in state) return NextResponse.json({ error: state.error }, { status: state.code });
      const textError = checkNewsText(payload.title, String(data.status ?? '').toLowerCase() === 'draft' ? undefined : (payload.summary ?? ''));
      if (textError) return NextResponse.json({ error: textError }, { status: 400 });
      const insertPayload: any = { 
        ...payload, 
        status: state.status,
        author_name: finalAuthorName 
      };
      if (finalAuthorId) {
        insertPayload.author_id = finalAuthorId;
      }
      
      const { data: insertData, error, warning } = await saveWithColumnFallback(
        (body) => supabaseAdmin.from('news').insert([body]).select(),
        insertPayload,
        isPublished(state.status) ? [] : ['status'],
      );

      if (error) throw error;
      const cropWarning = await saveRecorte(insertData?.[0]?.id, recorte);
      await applySuggestion(data.suggest, canPublish, insertData?.[0]?.slug);
      // Notícia nova já publicada: entra no próximo envio agendado da newsletter.
      if (isPublished(insertData?.[0]?.status ?? state.status)) await attachToNextSchedule(insertData?.[0]?.slug);
      if (state.status === 'published') await marcarPublicada(insertData?.[0]?.slug);
      refreshPublicPages(insertData?.[0] ?? {});
      return NextResponse.json({ success: true, data: insertData, warning: warning || cropWarning });
    }
  } catch (error: any) {
    console.error('Error saving news:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
