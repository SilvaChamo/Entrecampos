'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

/** Volta a pedir o desafio do Turnstile (um token só vale para um envio). Chamar depois de cada envio. */
export function resetAntiSpam() {
  try {
    window.turnstile?.reset();
  } catch {
    /* sem widget */
  }
}

/**
 * Campos anti-spam para pôr DENTRO de qualquer <form> público (menos o de login):
 *  - honeypot: campo escondido ("ec_hp_k7q2") que só os robôs preenchem;
 *  - `_ts`: hora a que o formulário abriu (o servidor rejeita envios instantâneos);
 *  - Cloudflare Turnstile: o widget escreve o token em `cf-turnstile-response`.
 * Os campos vão no FormData do formulário e são verificados no servidor por guardForm().
 */
export default function AntiSpamFields({ theme = 'light', fullWidth = false }: { theme?: 'light' | 'dark' | 'auto'; /** O desafio ocupa a largura toda do contentor (mínimo 300px) em vez dos 300px de origem. */ fullWidth?: boolean }) {
  const [ts, setTs] = useState('');
  const [token, setToken] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => setTs(String(Date.now())), []);

  useEffect(() => {
    if (!SITE_KEY || !scriptReady || !box.current || widget.current || !window.turnstile) return;
    widget.current = window.turnstile.render(box.current, {
      sitekey: SITE_KEY,
      theme,
      size: fullWidth ? 'flexible' : 'normal',
      language: 'pt',
      callback: (t: string) => setToken(t),
      'expired-callback': () => setToken(''),
      'error-callback': () => {
        setToken('');
        if (box.current) {
          box.current.style.display = 'none';
        }
      },
    });
  }, [scriptReady, theme, fullWidth]);

  // Se o script já estava carregado por outro formulário da mesma página.
  useEffect(() => {
    if (window.turnstile) setScriptReady(true);
  }, []);

  return (
    <>
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>
          Não preencha este campo
          <input type="text" name="ec_hp_k7q2" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore data-form-type="other" defaultValue="" />
        </label>
      </div>
      <input type="hidden" name="_ts" value={ts} />
      {SITE_KEY && (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
            // onLoad também: com vários formulários na página, só o primeiro Script recebe o onReady; os outros só recebem o onLoad.
            onLoad={() => setScriptReady(true)}
            onReady={() => setScriptReady(true)}
          />
          <div ref={box} className={`min-h-[65px]${fullWidth ? ' w-full' : ''}`} />
          <input type="hidden" name="cf-turnstile-response" value={token} />
        </>
      )}
    </>
  );
}
