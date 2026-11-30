/** Limite do título (o mesmo nos jornais): mais comprido não cabe bem nos cartões. A descrição não tem limite: os cartões cortam-na. */
export const TITLE_MAX = 90;

/**
 * Mensagem de erro se o título ou o resumo faltarem ou o título passar o limite; `null` se estiver tudo certo.
 * `summary` undefined = só se valida o título (edição rápida, rascunho). Um título antigo comprido que não mudou continua a passar.
 */
export function checkNewsText(title: unknown, summary: unknown, previousTitle?: unknown): string | null {
  const t = typeof title === 'string' ? title.trim() : '';
  if (!t) return 'A notícia precisa de título.';
  if (summary !== undefined && !String(summary ?? '').trim()) return 'A notícia precisa de uma descrição (resumo) para ser publicada.';
  if (t.length > TITLE_MAX && t !== String(previousTitle ?? '').trim()) return `O título tem ${t.length} caracteres; o máximo é ${TITLE_MAX}.`;
  return null;
}
