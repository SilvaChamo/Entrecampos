'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, Clock, LayoutDashboard, Mail, Thermometer } from 'lucide-react';

const EMAIL = 'geral@entrecamposblog.com';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=-25.97&longitude=32.57&current=temperature_2m&timezone=Africa%2FMaputo';
const item = 'flex items-center gap-2 text-[11px] font-normal tracking-wide text-gray-300';

const LANGS = [
  { code: 'PT', label: 'Português', flag: 'pt' },
  { code: 'IN', label: 'Inglês', flag: 'gb' },
] as const;

/** Bandeiras em SVG (os emojis de bandeira não aparecem no Windows). */
function Flag({ flag }: { flag: 'pt' | 'gb' }) {
  return (
    <svg viewBox="0 0 18 12" className="block h-3 w-[18px] shrink-0 rounded-[1px]" aria-hidden="true">
      {flag === 'pt' ? (
        <>
          <rect width="18" height="12" fill="#d6101c" />
          <rect width="7" height="12" fill="#006600" />
          <circle cx="7" cy="6" r="2.4" fill="#ffd400" />
        </>
      ) : (
        <>
          <rect width="18" height="12" fill="#012169" />
          <path d="M0 0l18 12M18 0L0 12" stroke="#fff" strokeWidth="2.4" />
          <path d="M0 0l18 12M18 0L0 12" stroke="#c8102e" strokeWidth="1" />
          <path d="M9 0v12M0 6h18" stroke="#fff" strokeWidth="4" />
          <path d="M9 0v12M0 6h18" stroke="#c8102e" strokeWidth="2.2" />
        </>
      )}
    </svg>
  );
}

/** Idioma: bandeira + sigla (PT / IN). A escolha fica guardada neste browser. */
function LanguageMenu() {
  const [code, setCode] = useState<(typeof LANGS)[number]['code']>('PT');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('ec-lang');
    if (saved === 'PT' || saved === 'IN') setCode(saved);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = LANGS.find((l) => l.code === code) ?? LANGS[0];
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Idioma: ${current.label}`}
        className={`${item} hover:text-white`}
      >
        <Flag flag={current.flag} />
        <span className="leading-none">{current.code}</span>
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {/* Sempre no DOM: desliza para baixo ao abrir (e para cima ao fechar), sem piscar. */}
      <div className={`absolute right-0 top-full z-[60] overflow-hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <ul
          role="listbox"
          className={`mt-1 divide-y divide-white/10 border border-[#39ff14]/40 bg-[#0c1f08] py-1 shadow-xl transition-[transform,opacity] duration-200 ease-out ${
            open ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
          }`}
        >
          {LANGS.map((l) => (
            <li key={l.code} role="option" aria-selected={l.code === code}>
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  setCode(l.code);
                  localStorage.setItem('ec-lang', l.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 whitespace-nowrap px-3 py-2.5 text-left text-[12px] font-normal ${l.code === code ? 'text-[#39ff14]' : 'text-gray-300 hover:bg-white/5 hover:text-white'}`}
              >
                <Flag flag={l.flag} />
                <span className="leading-none">{l.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** "Domingo, 2 de novembro de 2026" */
function today() {
  const text = new Date().toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Abreviada, para ecrãs estreitos: "Dom, 2 nov 2026" */
function todayShort() {
  const d = new Date();
  const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  return `${weekdays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** Hora de Maputo, ex.: "14:35:07" */
function now() {
  return new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Africa/Maputo' });
}

/**
 * Barra escura do topo: email da empresa, data com dia da semana e, à direita, a temperatura actual de Maputo | hora.
 */
export default function GreenBar() {
  const [date, setDate] = useState('');
  const [dateShort, setDateShort] = useState('');
  const [temp, setTemp] = useState<number | null>(null);
  const [time, setTime] = useState('');
  // Quem fechou o painel sem sair continua com sessão: mostra o botão "Painel" para voltar.
  const [painel, setPainel] = useState<string | null>(null);

  // A data calcula-se no browser: a página pode estar guardada em cache de há uns minutos.
  useEffect(() => {
    setDate(today());
    setDateShort(todayShort());
  }, []);

  // Relógio: actualiza-se a cada segundo (horas, minutos e segundos).
  useEffect(() => {
    setTime(now());
    const id = setInterval(() => setTime(now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let alive = true;
    fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { user?: { role?: string } | null } | null) => {
        const role = d?.user?.role;
        if (alive && role) setPainel(role === 'editor' ? '/admin/editor' : role === 'contribuidor' ? '/admin/contribuidor' : role === 'guest' ? '/admin/guest' : '/admin/dashboard');
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    fetch(WEATHER_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && typeof d?.current?.temperature_2m === 'number' && setTemp(Math.round(d.current.temperature_2m)))
      .catch(() => {}); // sem rede ou sem resposta: simplesmente não aparece
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="relative bg-[#0c1f08] transition-[padding] max-sm:pb-1.5 lg:h-9 duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:pl-16 lg:group-data-[open=true]/frame:pl-[220px]">
      {/* Linha verde fluorescente (2px, sem blur) por baixo da barra: começa onde a barra de menu acaba, para a linha vertical dela (ExpFrame) fechar o contorno. */}
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-0 right-0 z-50 h-0.5 bg-[#39ff14] transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:left-[62px] lg:group-data-[open=true]/frame:left-[218px]"
      />
      {/* Telemóvel e tablet: duas linhas (e-mail e data; depois painel, temperatura, hora e idioma). Computador: uma só linha. */}
      <div className="mx-3 lg:h-full">
        <div className="mx-auto flex max-w-[1280px] flex-col lg:h-full lg:flex-row lg:items-center lg:justify-between lg:gap-3">
          <div className="flex h-8 min-w-0 items-center gap-4 lg:h-auto">
            <a href={`mailto:${EMAIL}`} className={`${item} hover:text-white`}>
              <Mail className="h-3.5 w-3.5 text-[#39ff14]" />
              {EMAIL}
            </a>
            <span className="h-3.5 w-px bg-white/20" />
            <span className={`${item} min-w-0 truncate`} suppressHydrationWarning>
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#39ff14]" />
              {/* Abaixo de 400px (320, 375, 390…) a data vai abreviada: por extenso já não cabia. */}
              <span className="max-[399px]:hidden">{date}</span>
              <span className="min-[400px]:hidden">{dateShort}</span>
            </span>
          </div>

          {/* Telemóvel: o botão Painel (quando há) fica à esquerda e a temperatura logo a seguir; sem o Painel, a temperatura ocupa o lugar dele. O idioma fica à direita. */}
          <div className="flex h-8 items-center gap-3 border-t border-white/10 lg:h-auto lg:shrink-0 lg:border-t-0">
            {painel && (
              <>
                <a
                  href={painel}
                  className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#39ff14]/70 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#39ff14] transition-colors hover:bg-[#39ff14] hover:text-[#0c1f08]"
                >
                  <LayoutDashboard className="h-3 w-3" />
                  Painel
                </a>
                <span className="text-[11px] text-white/30 max-lg:hidden" aria-hidden="true">|</span>
              </>
            )}
            {temp !== null && (
              <>
                <span className={item}>
                  <Thermometer className="h-3.5 w-3.5 text-[#39ff14]" />
                  Maputo {temp}°C
                </span>
                <span className="text-[11px] text-white/30 max-lg:hidden" aria-hidden="true">|</span>
              </>
            )}
            {/* Telemóvel: a hora só aparece quando não há o botão Painel (sem ele há lugar, junto à temperatura). */}
            <span className={`${item} tabular-nums ${painel ? 'max-sm:hidden' : ''}`} suppressHydrationWarning>
              <Clock className="h-3.5 w-3.5 text-[#39ff14]" />
              {time}
            </span>
            <span className="text-[11px] text-white/30 max-lg:hidden" aria-hidden="true">|</span>
            <div className="max-lg:ml-auto">
              <LanguageMenu />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
