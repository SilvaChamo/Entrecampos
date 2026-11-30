/** Estados que o editor escolhe e como se guardam: as listas do painel e o site comparam exactamente estes valores. */
const STORED: Record<string, string> = { published: 'published', pending: 'pending', draft: 'Draft', archived: 'Archived' };

type Decision = { status?: string } | { error: string; code: 400 | 403 };

/** Grafia com que cada estado se grava, venha como vier escrito do ecrã. */
export function storedStatus(v: unknown): string {
  const key = String(v ?? '').toLowerCase();
  return Object.hasOwn(STORED, key) ? STORED[key] : key === 'trash' ? 'Trash' : key;
}

/** Estado a que a notícia volta quando sai do lixo; sem saber qual era, fica em rascunho (nunca vai para o ar sozinha). */
export function restoredStatus(previous: unknown): string {
  const key = String(previous ?? '').toLowerCase();
  return Object.hasOwn(STORED, key) ? STORED[key] : 'Draft';
}

/**
 * Redes marcadas no editor: na primeira publicação vão todas, salvo as que se desmarcarem; numa notícia que já esteve
 * no ar (publicada ou arquivada) não vai nenhuma, salvo as que se marcarem. `mexidas` são as que o utilizador trocou.
 */
export function redesMarcadas<T>(disponiveis: T[], mexidas: T[], estadoActual: string): T[] {
  const jaEsteveNoAr = ['published', 'archived'].includes(estadoActual.toLowerCase());
  return disponiveis.filter((n) => mexidas.includes(n) === jaEsteveNoAr);
}

/** Estado a gravar numa notícia. Sem `status` na resposta, fica o que lá está. */
export function newsStatus(asked: unknown, canPublish: boolean, current?: unknown): Decision {
  const now = String(current ?? '').toLowerCase();
  if (asked === undefined) {
    // Sem escolha (edição rápida): quem publica não tira do lixo, do rascunho nem do arquivo; os outros ficam para revisão.
    if (!canPublish) return { status: 'pending' };
    return ['trash', 'archived', 'draft'].includes(now) ? {} : { status: 'published' };
  }
  const key = String(asked).toLowerCase();
  if (!Object.hasOwn(STORED, key)) {
    // Estado que o editor não oferece (agendada, lixo): mantém-se se for o que a notícia já tem.
    return canPublish && now && key === now ? {} : { error: 'Estado inválido.', code: 400 };
  }
  if (key === 'published' && !canPublish) return { error: 'Não tem permissão para publicar.', code: 403 };
  return { status: STORED[key] };
}
