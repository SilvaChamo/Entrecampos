'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRight, Check, Handshake, Megaphone, Newspaper, Search } from 'lucide-react';
import type { InstTab } from '@/lib/institucional';
import styles from './institucional.module.css';

const ICONS = [Newspaper, Megaphone, Handshake];
const btn = 'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-inst-verde px-6 text-[15px] font-bold text-white transition-colors hover:bg-inst-hover';

/** Ligação interna (Link), âncora ou externa, conforme o endereço. */
function Anchor({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return href.startsWith('/') ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className}>{children}</a>;
}

/** Pesquisa de notícias: por texto (arquivo) ou, sem texto, por categoria. */
function Search_({ categories, button }: { categories: { slug: string; label: string }[]; button: string }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = q.trim();
    if (text) router.push(`/noticias?q=${encodeURIComponent(text)}`);
    else router.push(cat ? `/categoria/${cat}` : '/noticias');
  }
  return (
    <form onSubmit={submit} className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr_auto] lg:items-end">
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold text-gray-700">O que procura</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar notícias" className={styles.campo} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold text-gray-700">Categoria</span>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={styles.campo}>
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
        </select>
      </label>
      <button type="submit" className={btn}><Search className="h-4 w-4" />{button}</button>
    </form>
  );
}

/** Cartão de cima: três separadores (um por título), cada um com o seu conteúdo. O primeiro leva a pesquisa de notícias. */
export default function HeroTabs({ tabs, categories }: { tabs: InstTab[]; categories: { slug: string; label: string }[] }) {
  const [active, setActive] = useState(0);
  const t = tabs[active];
  return (
    <div>
      <div role="tablist" aria-label="O que procura" className="flex flex-wrap justify-start gap-x-8 gap-y-1 border-b border-gray-200">
        {tabs.map((tab, i) => {
          const Icon = ICONS[i] ?? Newspaper;
          const on = i === active;
          return (
            <button
              key={i}
              type="button"
              role="tab"
              id={`inst-tab-${i}`}
              aria-selected={on}
              aria-controls="inst-painel"
              onClick={() => setActive(i)}
              className={`-mb-px flex h-11 items-center gap-2 border-b-[3px] px-1 text-[15px] font-bold transition-colors ${on ? 'border-inst-verde text-inst-verde' : 'border-transparent text-gray-600 hover:text-inst-verde'}`}
            >
              <Icon className="h-5 w-5" />
              {tab.titulo}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id="inst-painel" aria-labelledby={`inst-tab-${active}`} className="mt-5">
        <h3 className="serif text-lg font-bold leading-tight text-inst-titulo sm:text-xl lg:text-2xl">{t.cabecalho}</h3>
        <p className="mt-1 text-sm text-gray-600 sm:text-[15px] lg:text-base">{t.texto}</p>
        {active === 0 ? (
          <Search_ categories={categories} button={t.botao} />
        ) : (
          <>
            {t.itens.length > 0 && (
              <ul className="mt-4 grid gap-x-6 gap-y-2 text-[15px] text-gray-800 sm:grid-cols-2">
                {t.itens.map((item) => (
                  <li key={item} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-inst-claro" />{item}</li>
                ))}
              </ul>
            )}
            <Anchor href={t.ligacao} className={`${btn} mt-5`}>{t.botao}<ArrowRight className="h-4 w-4" /></Anchor>
          </>
        )}
      </div>
    </div>
  );
}
