import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/api-guard';
import { readInstitucional, saveInstitucional } from '@/lib/institucional-store';
import { refreshSite } from '@/lib/refresh-site';

/** Conteúdo da página institucional: o que está guardado, sem a cache de 1 hora. */
export async function GET() {
  const guard = await requireAuth('editar_definicoes');
  if ('error' in guard) return guard.error;
  return NextResponse.json({ content: await readInstitucional() });
}

/** Guarda o conteúdo da página institucional. `null` volta ao de origem. */
export async function POST(req: NextRequest) {
  const guard = await requireAuth('editar_definicoes');
  if ('error' in guard) return guard.error;

  const body = await req.json().catch(() => ({}));
  if (!('content' in body) || (body.content !== null && (typeof body.content !== 'object' || Array.isArray(body.content)))) {
    return NextResponse.json({ error: 'Dados da página inválidos.' }, { status: 400 });
  }
  try {
    const content = await saveInstitucional(body.content);
    refreshSite(); // a página está em cache (7 dias): refaz-se já com o novo conteúdo
    return NextResponse.json({ ok: true, content });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Não foi possível guardar.' }, { status: 502 });
  }
}
