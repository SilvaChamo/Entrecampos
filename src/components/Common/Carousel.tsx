'use client';

import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const SLIDE_MS = 500;

/**
 * Carrossel genérico: passa um slide de cada vez, em loop infinito nos dois sentidos (o slide que sai passa para o
 * outro lado, sem voltar atrás nem piscar). `slideClass` dá a largura de cada slide por ecrã; `visible` é o número de
 * slides à vista no computador (as setas só aparecem se houver mais). Com `header`, as setas ficam no canto superior
 * direito, seguidas de `actions`; sem `header`, ficam sobre os lados.
 */
export default function Carousel({ slides, slideClass, gap, visible, header, actions, below, label = 'Carrossel' }: {
  slides: { key: string; node: ReactNode }[];
  slideClass: string;
  gap: number;
  visible: number;
  header?: ReactNode;
  actions?: ReactNode;
  /** Setas pequenas por baixo dos slides, à direita (em vez de sobre os lados). */
  below?: boolean;
  label?: string;
}) {
  const [order, setOrder] = useState(() => slides.map((s) => s.key));
  const track = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  if (slides.length === 0) return null;
  const nodes = new Map(slides.map((s) => [s.key, s.node]));

  const move = (direction: 1 | -1) => {
    const el = track.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first || busy.current) return;
    busy.current = true;
    const step = first.offsetWidth + gap;
    const slide = (to: number, then: () => void) => {
      el.style.transition = `transform ${SLIDE_MS}ms ease`;
      el.style.transform = `translateX(${to}px)`;
      window.setTimeout(then, SLIDE_MS + 30);
    };
    if (direction === 1) {
      // A fila roda e a posição volta ao início no mesmo instante (flushSync + sem transição): não há quadro intermédio.
      slide(-step, () => {
        flushSync(() => setOrder((a) => [...a.slice(1), a[0]]));
        el.style.transition = 'none';
        el.style.transform = 'translateX(0)';
        busy.current = false;
      });
    } else {
      // O último slide passa para o início, já deslocado para fora, e desliza para o lugar.
      flushSync(() => setOrder((a) => [a[a.length - 1], ...a.slice(0, -1)]));
      el.style.transition = 'none';
      el.style.transform = `translateX(${-step}px)`;
      void el.offsetWidth; // fixa a posição antes de animar
      slide(0, () => {
        busy.current = false;
      });
    }
  };

  const showArrows = slides.length > visible;
  const arrow = 'z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-inst-verde shadow-lg transition-colors hover:bg-inst-verde hover:text-white';
  const prev = (cls: string) => (
    <button type="button" aria-label={`${label}: anterior`} onClick={() => move(-1)} className={`${arrow} ${cls}`}><ChevronLeft className="h-6 w-6" /></button>
  );
  const next = (cls: string) => (
    <button type="button" aria-label={`${label}: seguinte`} onClick={() => move(1)} className={`${arrow} ${cls}`}><ChevronRight className="h-6 w-6" /></button>
  );
  const side = 'absolute top-1/2 -translate-y-1/2';

  return (
    <div className="relative">
      {header && (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">{header}</div>
          <div className="flex items-center gap-3">
            {showArrows && <>{prev('border border-gray-200 shadow-none')}{next('border border-gray-200 shadow-none')}</>}
            {actions}
          </div>
        </div>
      )}
      <div className="relative">
        <div className="overflow-hidden">
          <div ref={track} className="flex" style={{ gap }}>
            {order.map((k) => (
              <div key={k} className={`shrink-0 ${slideClass}`}>{nodes.get(k)}</div>
            ))}
          </div>
        </div>
        {!header && !below && showArrows && <>{prev(`${side} left-2`)}{next(`${side} right-2`)}</>}
      </div>
      {below && showArrows && (
        <div className="mt-4 flex justify-end gap-2">{prev('!h-9 !w-9 border border-gray-200 !shadow-none')}{next('!h-9 !w-9 border border-gray-200 !shadow-none')}</div>
      )}
    </div>
  );
}
