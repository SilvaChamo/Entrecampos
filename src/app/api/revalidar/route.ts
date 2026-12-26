import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

/** Tudo o que o site guarda em cache e o painel pode mudar. */
const ETIQUETAS = ['news', 'comments', 'columnists', 'reading-suggestions', 'category-colors', 'category-names', 'home-categories', 'home-layout', 'home-options', 'inner-layout', 'institucional'];

/** O painel único chama isto quando publica ou grava, para o site mostrar já a alteração. */
export async function POST(req: NextRequest) {
  const segredo = process.env.REVALIDATE_SECRET || '';
  if (!segredo || req.headers.get('x-revalidar') !== segredo) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }
  revalidatePath('/', 'layout');
  for (const etiqueta of ETIQUETAS) revalidateTag(etiqueta, { expire: 0 });
  return NextResponse.json({ ok: true });
}
