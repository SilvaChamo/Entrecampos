'use client';

import { Share2 } from 'lucide-react';

export type SocialNet = 'facebook' | 'reels' | 'instagram' | 'linkedin' | 'twitter' | 'threads' | 'bluesky';
export type SocialInfo = { network: SocialNet; enabled: boolean; configured: boolean; shared: boolean };
export type MetricoolInfo = { configured: boolean; error: string | null };

/** Ícones; as redes sem ícone próprio mostram a inicial do nome num círculo. */
const ICONES: Record<string, string> = {
  facebook: 'M24 12.07C24 5.45 18.63.07 12 .07S0 5.45 0 12.07c0 5.99 4.39 10.95 10.13 11.85v-8.38H7.08v-3.47h3.05V9.43c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.69.23 2.69.23v2.95h-1.52c-1.49 0-1.96.93-1.96 1.87v2.25h3.33l-.53 3.47h-2.8v8.38C19.61 23.03 24 18.06 24 12.07',
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H7zm5 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17.2 5.8a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z',
  linkedin: 'M5 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3.5 9h3v12h-3zM9.5 9h2.9v1.7h.1c.5-.9 1.7-1.9 3.5-1.9 3.1 0 3.8 2 3.8 4.7V21h-3v-6.6c0-1.6 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V21h-3z',
  x: 'M17.8 3h3L14.2 10.5 22 21h-6.1l-4.8-6.3L5.6 21h-3l7-8L2.3 3h6.3l4.3 5.8L17.8 3zm-1 16.2h1.7L7.5 4.7H5.7l11.1 14.5z',
  threads: 'M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z',
  bluesky: 'M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026',
};

/** Nome, ícone e cor própria de cada rede. */
const REDES: Record<SocialNet, { nome: string; icone: string; cor: string }> = {
  facebook: { nome: 'Facebook (Página)', icone: 'facebook', cor: '#1877F2' },
  reels: { nome: 'Facebook Reels', icone: 'facebook', cor: '#1877F2' },
  instagram: { nome: 'Instagram', icone: 'instagram', cor: '#E4405F' },
  linkedin: { nome: 'LinkedIn (Página)', icone: 'linkedin', cor: '#0A66C2' },
  twitter: { nome: 'X (Twitter)', icone: 'x', cor: '#000000' },
  threads: { nome: 'Threads', icone: 'threads', cor: '#000000' },
  bluesky: { nome: 'Bluesky', icone: 'bluesky', cor: '#0085FF' },
};
export const SOCIAL_LABEL = Object.fromEntries(Object.entries(REDES).map(([k, v]) => [k, v.nome])) as Record<SocialNet, string>;
export const isActive = (n: SocialInfo) => n.enabled && n.configured;

const METRICOOL = 'https://app.metricool.com';
const linha = 'flex w-full items-center gap-2 whitespace-nowrap';

function Icone({ rede, cor }: { rede: SocialNet; cor?: string }) {
  const { icone, nome } = REDES[rede];
  return (
    <span className="flex shrink-0" style={cor ? { color: cor } : undefined}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
        {ICONES[icone] ? <path d={ICONES[icone]} fillRule={icone === 'threads' || icone === 'bluesky' ? 'nonzero' : 'evenodd'} /> : (
          <>
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <text x="12" y="16.2" textAnchor="middle" fontSize="11">{nome.charAt(0).toUpperCase()}</text>
          </>
        )}
      </svg>
    </span>
  );
}

interface Props {
  networks: SocialInfo[];
  metricool: MetricoolInfo;
  picked: SocialNet[];
  /** Notícia que já esteve no ar: as redes vêm desmarcadas. */
  jaPublicada: boolean;
  onToggle: (n: SocialNet) => void;
  onActivate: (n: SocialNet) => void;
  busy: SocialNet | null;
  canConfigure: boolean;
}

/** Corpo do card «Redes sociais»: as activas (com a cor da rede) para escolher e as inactivas (desfocadas) para activar. */
export default function SocialNetworks({ networks, metricool, picked, jaPublicada, onToggle, onActivate, busy, canConfigure }: Props) {
  const activas = networks.filter(isActive);
  // Os Reels não passam pela Metricool: sem os dados da Página não há o que activar.
  const inactivas = networks.filter((n) => !isActive(n) && (n.network !== 'reels' || n.configured));
  return (
    <>
      {activas.length === 0 && <p className="text-[#50575e]">Ainda não há redes activas.</p>}
      {activas.map((n) => (
        <label key={n.network} className={`${linha} ${n.shared ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
          <input
            type="checkbox"
            className="rounded border-[#8c8f94] text-[#00a651] focus:ring-[#00a651]"
            disabled={n.shared}
            checked={picked.includes(n.network)}
            onChange={() => onToggle(n.network)}
          />
          <Icone rede={n.network} cor={REDES[n.network].cor} />
          <span className="text-[#2c3338]">{REDES[n.network].nome}</span>
          {n.shared && <span className="ml-auto text-[11px] text-[#646970]">já partilhada</span>}
        </label>
      ))}

      {inactivas.length > 0 && (
        <div className="space-y-2 border-t border-[#f0f0f1] pt-2">
          <p className="text-[12px] text-[#1d2327]">Active mais redes</p>
          {inactivas.map((n) => {
            const apagada = (
              <span className="flex items-center gap-2 text-[#50575e] opacity-60 blur-[1px] grayscale">
                <Icone rede={n.network} />
                {REDES[n.network].nome}
              </span>
            );
            const accao = <span className="ml-auto text-[12px] text-[#008f45]">{busy === n.network ? 'A activar…' : 'Activar'}</span>;
            // Já ligada mas desligada nas definições: activa-se aqui. Por ligar: liga-se na Metricool.
            if (!n.configured) {
              return <a key={n.network} href={METRICOOL} target="_blank" rel="noopener noreferrer" aria-label={`Activar ${REDES[n.network].nome} em app.metricool.com`} className={linha}>{apagada}{accao}</a>;
            }
            return (
              <button key={n.network} type="button" disabled={!canConfigure || busy !== null} title={canConfigure ? undefined : 'Só o administrador activa redes'} onClick={() => onActivate(n.network)} aria-label={`Activar ${REDES[n.network].nome}`} className={`${linha} text-left disabled:cursor-not-allowed`}>
                {apagada}{canConfigure ? accao : <span className="ml-auto text-[11px] text-[#646970]">desligada</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-1.5 border-t border-[#f0f0f1] pt-2 text-[12px] empty:hidden">
        {metricool.error && <p className="text-[#d63638]">{metricool.error}</p>}
        {!metricool.configured && canConfigure && (
          <a href="/admin/redes-sociais" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 whitespace-nowrap text-[#2271b1] underline">
            <Share2 className="h-3.5 w-3.5 shrink-0" /> Ligar todas as redes sociais
          </a>
        )}
        {activas.length > 0 && <p className="text-[#646970]">{jaPublicada ? 'Notícia já publicada: marque as redes para onde a quer enviar.' : 'Ao publicar, a notícia segue para as redes marcadas.'} Uma falha numa rede nunca impede a publicação no site.</p>}
      </div>
    </>
  );
}
