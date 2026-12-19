'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Facebook, Instagram, Linkedin, Twitter } from 'lucide-react';
import { CardTitle } from '@/components/Expnews/blocks';
import Avatar from '@/components/Avatar';
import type { Columnist } from '@/lib/columnists';

export type ColumnistItem = { columnist: Columnist; post: { slug: string; title: string; excerpt?: string } | null };

const SOCIALS = [
  { key: 'facebook', label: 'Facebook', Icon: Facebook },
  { key: 'instagram', label: 'Instagram', Icon: Instagram },
  { key: 'linkedin', label: 'LinkedIn', Icon: Linkedin },
  { key: 'x', label: 'X', Icon: Twitter },
] as const;

const AUTOPLAY_MS = 8000;
/** Sulcos do campo: onde cada um chega à base do desenho (todos partem do mesmo ponto no horizonte). */
const FURROWS = [-310, -190, -105, -40, 10, 50, 90, 140, 205, 290, 410];

/**
 * Colunistas da home: um card de cada vez, à largura da coluna. À esquerda, um campo lavrado onde o retrato nasce no
 * horizonte como o sol (verde nos colunistas, vermelho no Editorial); à direita, o artigo e a assinatura. Os retratos por
 * baixo escolhem o colunista. Os cards ficam sobrepostos na mesma célula, para a altura não saltar ao mudar.
 */
export default function Columnists({ items, label = 'Colunistas' }: { items: ColumnistItem[]; label?: string }) {
  const [active, setActive] = useState(0);
  const paused = useRef(false);
  const touchX = useRef<number | null>(null);
  const count = items.length;

  useEffect(() => {
    if (count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (!paused.current && document.visibilityState === 'visible') setActive((i) => (i + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [count]);

  if (count === 0) return null;
  const current = active % count;

  return (
    <section
      className="ec-reveal [container-type:inline-size]"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
    >
      <div className="mb-3">
        <CardTitle>{label}</CardTitle>
      </div>

      <div
        className="grid"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) setActive((current + (dx < 0 ? 1 : count - 1)) % count);
        }}
      >
        {items.map(({ columnist: c, post }, i) => {
          const editorial = c.id === 'editorial';
          const socials = SOCIALS.filter((s) => c[s.key]);
          return (
            <article
              key={c.id}
              className={`flex min-w-0 flex-col bg-white shadow-sm transition-[opacity,visibility] duration-500 [grid-area:1/1] [@container(min-width:520px)]:flex-row ${i === current ? '' : 'invisible opacity-0'}`}
            >
              {/* O campo: céu em cima, terra lavrada em baixo, o retrato no horizonte. */}
              <div className={`relative h-[150px] shrink-0 overflow-hidden [@container(min-width:520px)]:h-auto [@container(min-width:520px)]:min-h-[260px] [@container(min-width:520px)]:w-[34%] ${editorial ? 'bg-[#a51c22]' : 'bg-[#0f6b36]'}`}>
                <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-1/2 w-full">
                  <rect width="100" height="100" className={editorial ? 'fill-[#6e1015]' : 'fill-[#08431f]'} />
                  {FURROWS.map((x) => (
                    <path key={x} d={`M50 0L${x} 100`} fill="none" stroke="#d9cdbb" strokeOpacity="0.45" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  ))}
                </svg>
                <Avatar
                  src={c.foto}
                  name={c.nome}
                  className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white object-cover ring-4 ring-[#d9cdbb] [@container(min-width:700px)]:h-32 [@container(min-width:700px)]:w-32"
                  initialsClassName="text-[30px] text-[#231f20]"
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col p-4 md:p-5">
                {post ? (
                  <>
                    <Link href={`/noticias/${post.slug}`} className="block">
                      <h4 className="line-clamp-3 text-[18px] font-normal leading-tight text-[#222] hover:text-[#d6101c] md:text-[20px] lg:text-[24px]">{post.title}</h4>
                    </Link>
                    {post.excerpt && <p className="mt-2 line-clamp-2 text-[14px] leading-normal text-gray-600 md:text-[15px] lg:text-[16px]">{post.excerpt}</p>}
                  </>
                ) : (
                  <p className="text-[14px] leading-normal text-gray-500 md:text-[15px] lg:text-[16px]">Ainda sem artigos de opinião publicados</p>
                )}

                {/* Assinatura: quem escreve, sempre no fundo do card. */}
                <div className="mt-auto pt-4">
                  <div className={`border-l-4 pl-3 ${editorial ? 'border-[#a51c22]' : 'border-[#0f6b36]'}`}>
                    <p className="truncate text-[16px] leading-tight text-[#222]">{c.nome}</p>
                    {c.handle && <p className="truncate text-[12px] leading-tight text-gray-500">@{c.handle}</p>}
                  </div>
                  {(post || socials.length > 0) && (
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                      {post && (
                        <Link href={`/noticias/${post.slug}`} className="flex h-11 items-center bg-[#d6101c] px-6 text-[15px] text-white hover:bg-[#b50d17]">
                          Ler artigo
                        </Link>
                      )}
                      {socials.map(({ key, label: social, Icon }) => (
                        <a key={key} href={c[key]} target="_blank" rel="noopener noreferrer nofollow" aria-label={`${social} de ${c.nome}`} className="flex h-9 w-9 items-center justify-center text-[#222] transition-colors hover:text-[#d6101c]">
                          <Icon className="h-4 w-4" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {count > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {items.map(({ columnist: c }, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Ver ${c.nome}`}
              aria-pressed={i === current}
              title={c.nome}
              className={`h-11 w-11 overflow-hidden rounded-full border-2 bg-white transition-opacity ${i === current ? 'border-[#d6101c]' : 'border-transparent opacity-60 hover:opacity-100'}`}
            >
              <Avatar src={c.foto} name={c.nome} className="h-full w-full object-cover" initialsClassName="text-[13px] text-[#231f20]" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
