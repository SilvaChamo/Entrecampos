import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAuth } from '@/lib/api-guard';
import { refreshSite } from '@/lib/refresh-site';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  const guard = await requireAuth('eliminar_artigos');
  if ('error' in guard) return guard.error;
  try {
    const { id, ids } = await req.json();
    const targetIds: string[] = ((ids ? ids : id ? [id] : []) as unknown[]).map(String);

    if (targetIds.length === 0) {
      return NextResponse.json({ error: 'ID(s) obrigatório(s)' }, { status: 400 });
    }

    // Aos bocados: uma selecção grande não cabe num só pedido à base.
    let error: { message: string } | null = null;
    for (let i = 0; i < targetIds.length && !error; i += 100) {
      ({ error } = await supabaseAdmin
        .from('news')
        .delete()
        .eq('site_id', process.env.NEXT_PUBLIC_SITE_ID || 'entrecampos') // só notícias deste site
        .in('id', targetIds.slice(i, i + 100)));
    }

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    refreshSite();
    return NextResponse.json({ success: true, deleted: targetIds.length });
  } catch (err: any) {
    console.error('Erro ao eliminar:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
