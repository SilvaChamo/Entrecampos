'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { CalendarCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Post } from '@/lib/news-data';
import CategoryBadge from '@/components/Expnews/CategoryBadge';

export type EmblaVariant = 'deslizar' | 'miniaturas' | 'multiplo';

function formatDate(iso: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
}

const arrowBtn = 'flex h-9 w-9 items-center justify-center rounded-none border border-white/50 bg-black/50 text-white hover:border-[#d6101c] hover:bg-[#d6101c]';

/** Slides feitos com Embla: deslizar (um por vez), com miniaturas e vários por vista. */
export default function EmblaSlides({ posts, variant = 'deslizar', className = '' }: { posts: Post[]; variant?: EmblaVariant; className?: string }) {
  const [autoplay] = useState(() => Autoplay({ delay: 5000, stopOnInteraction: false, stopOnMouseEnter: true }));
  const [viewport, api] = useEmblaCarousel({ loop: true, align: 'start' }, [autoplay]);
  const [selected, setSelected] = useState(0);
  const [snaps, setSnaps] = useState<number[]>([]);

  const refresh = useCallback(() => {
    if (!api) return;
    setSnaps(api.scrollSnapList());
    setSelected(api.selectedScrollSnap());
  }, [api]);

  useEffect(() => {
    if (!api) return;
    refresh();
    api.on('select', refresh);
    api.on('reInit', refresh);
    return () => {
      api.off('select', refresh);
      api.off('reInit', refresh);
    };
  }, [api, refresh]);

  if (posts.length === 0) return null;
  const multi = variant === 'multiplo';
  const height = multi ? 'h-[300px]' : variant === 'miniaturas' ? 'h-[360px] md:h-[372px]' : 'h-[360px] md:h-[432px]';

  return (
    <section aria-roledescription="carrossel" aria-label="Notícias em destaque" className={`relative ${className}`}>
      <div ref={viewport} className={`overflow-hidden bg-black ${height}`}>
        <div className={`flex h-full ${multi ? '-ml-3' : ''}`}>
          {posts.map((p, i) => (
            <div key={`${p.slug}-${i}`} className={multi ? 'min-w-0 shrink-0 grow-0 basis-full pl-3 sm:basis-1/2 lg:basis-1/3' : 'min-w-0 shrink-0 grow-0 basis-full'}>
              <div className="relative h-full w-full overflow-hidden bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" decoding="async" loading={i === 0 ? 'eager' : 'lazy'} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                {multi ? (
                  <div className="absolute inset-x-0 bottom-0 flex flex-col p-4 text-white">
                    <CategoryBadge label={p.category} slug={p.categorySlug} className="self-start text-[10px]" />
                    <Link href={`/noticias/${p.slug}`} className="block">
                      <h2 className="mt-2 line-clamp-3 text-[18px] font-bold leading-tight hover:underline">{p.title}</h2>
                    </Link>
                    <span className="mt-2 flex items-center gap-2 text-[12px] text-[#39ff14] [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">
                      <CalendarCheck className="h-3.5 w-3.5" />
                      {formatDate(p.date)}
                    </span>
                  </div>
                ) : (
                  <div className="absolute inset-y-0 left-0 flex w-full flex-col justify-end p-3 text-white sm:p-[30px] md:w-3/4">
                    <CategoryBadge label={p.category} slug={p.categorySlug} tabIndex={i === selected ? 0 : -1} className="self-start text-[11px]" />
                    <Link href={`/noticias/${p.slug}`} tabIndex={i === selected ? 0 : -1} className="block">
                      <h2 className="mt-3 text-[22px] font-bold leading-tight hover:underline sm:text-[24px] lg:text-[30px]">{p.title}</h2>
                    </Link>
                    {p.excerpt && <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-white/85">{p.excerpt}</p>}
                    <span className="mt-2 flex h-7 items-center gap-2 text-[13px] text-[#39ff14] [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">
                      <CalendarCheck className="h-4 w-4" />
                      Publicado a {formatDate(p.date)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {posts.length > 1 && (
        <div className="absolute right-3 top-3 flex items-center">
          <button type="button" onClick={() => api?.scrollPrev()} aria-label="Notícia anterior" className={arrowBtn}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => api?.scrollNext()} aria-label="Notícia seguinte" className={`${arrowBtn} border-l-0`}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {variant === 'deslizar' && snaps.length > 1 && (
        <div className="absolute bottom-3 right-3 flex gap-1.5">
          {snaps.map((_, i) => (
            <button key={i} type="button" aria-label={`Ir para a notícia ${i + 1}`} onClick={() => api?.scrollTo(i)} className={`h-2 w-2 rounded-full ${i === selected ? 'bg-[#d6101c]' : 'bg-white/60'}`} />
          ))}
        </div>
      )}

      {variant === 'miniaturas' && (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {posts.map((p, i) => (
            <button key={`${p.slug}-t${i}`} type="button" aria-label={p.title} onClick={() => api?.scrollTo(i)} className={`relative h-[64px] w-[104px] shrink-0 overflow-hidden border-2 ${i === selected ? 'border-[#d6101c]' : 'border-transparent opacity-70 hover:opacity-100'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
