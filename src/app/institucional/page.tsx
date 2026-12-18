import Link from 'next/link';
import { Baloo_2, Figtree } from 'next/font/google';
import { Award, Camera, Check, Crown, Database, FolderOpen, Gem, Handshake, Mail, MapPin, Megaphone, Newspaper, PanelTop, PenLine, Phone, Rocket, Search, Sparkle, Star, ShieldCheck, Target, TrendingUp, Wallet, type LucideIcon } from 'lucide-react';
import ExpShell from '@/components/Expnews/Shell';
import HomesMenu from '@/components/Home/HomesMenu';
import NewsletterForm from '@/components/Forms/NewsletterForm';
import Carousel from '@/components/Common/Carousel';
import { getAllPosts, getCategories, getHomePosts, longDatePt } from '@/lib/news-data';
import { getInstitucional } from '@/lib/institucional-store';
import { paletteVars } from '@/lib/institucional';
import HeroTabs from './HeroTabs';
import styles from './institucional.module.css';

// Fontes da Água Murizane: Figtree no texto e Baloo 2 nos títulos
const texto = Figtree({ subsets: ['latin'], variable: '--font-inst' });
const marca = Baloo_2({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-inst-serif' });

export const metadata = {
  title: 'EntreCAMPOS — O seu parceiro do desenvolvimento',
  description: 'Jornal agrícola e parceiro de comunicação das instituições do sector agrário',
};

export const revalidate = 604800;

const CONTACTOS = '/pagina/contactos';
const NAV = [
  { label: 'Quem somos', href: '#quem-somos' },
  { label: 'Serviços', href: '#servicos' },
  { label: 'Notícias', href: '#noticias' },
  { label: 'Base de dados', href: '#base-de-dados' },
  { label: 'Planos', href: '#planos' },
  { label: 'Contactos', href: CONTACTOS },
];

type CategoryCard = { slug: string; label: string; image: string; count: number };

// Ícone de cada serviço, pela ordem: conteúdo, cobertura, promoção, espaços publicitários, dossiês
const SERVICE_ICONS = [PenLine, Camera, Megaphone, PanelTop, FolderOpen];
// Cores da referência dos serviços: turquesa, azul, índigo e roxo
const SERVICE_COLORS: [string, string][] = [['#1fc8c8', '#1a9fd8'], ['#2b9be8', '#1f6fd6'], ['#4a2bb5', '#241a80'], ['#9b2bb0', '#5a1a90']];
const PERK_ICONS = [Wallet, TrendingUp, Award, Target];
const BENEFIT_ICONS = [MapPin, Award, Database, Handshake];
const PLAN_ICONS = [Rocket, Crown, Gem];

// Cantos arredondados como na Água Murizane: botões em pílula, cartões e caixas a 16 px, campos a 8 px.
const label = 'text-xs font-bold uppercase tracking-wider text-inst-vermelho md:text-sm';
const h2 = 'serif mt-2 text-2xl font-extrabold leading-tight text-inst-titulo sm:text-3xl md:text-4xl';
const lead = 'mt-3 text-base leading-normal text-gray-600';
const btn = 'inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold transition-colors';
const btnVerde = `${btn} bg-inst-verde text-white hover:bg-inst-hover`;
const small = 'text-sm leading-normal text-gray-600 sm:text-[15px] lg:text-base';
const smallTitle = 'serif text-lg font-bold leading-tight text-inst-titulo sm:text-xl lg:text-2xl';

/** Ligação interna (Link), âncora ou externa, conforme o endereço. */
function Anchor({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return href.startsWith('/') ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className}>{children}</a>;
}

/** Linha com três pontos no meio. */
function Dots({ line }: { line: string }) {
  return (
    <div className="mx-auto mt-3 flex items-center justify-center gap-2" aria-hidden>
      <span className={`h-px bg-[#f5a800] ${line}`} />
      {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-[#f5a800]" />)}
      <span className={`h-px bg-[#f5a800] ${line}`} />
    </div>
  );
}

/** Cartão de serviço da referência: corpo branco com sombra; o contorno é feito de duas molduras deslocadas (cima/direita e esquerda/baixo, esta a duas linhas) e pontos nos cantos. */
function ServiceCard({ color, Icon, title, text, href }: { color: [string, string]; Icon: LucideIcon; title: string; text: string; href: string }) {
  const grad = `linear-gradient(135deg, ${color[0]}, ${color[1]})`;
  // Contorno com gradiente: a caixa tem borda transparente e o fundo só aparece na borda (máscara)
  const frame = (clip: string): React.CSSProperties => ({
    border: '3px solid transparent',
    background: `${grad} border-box`,
    WebkitMask: 'linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)',
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude',
    clipPath: clip,
  });
  const box = 'pointer-events-none absolute rounded-[30px]';
  const arc = (g: string): React.CSSProperties => ({ WebkitMaskImage: g, maskImage: g });
  return (
    <Anchor href={href} className="block h-full px-3 pb-6 pt-4">
      <div className="relative h-full">
        <span className={`${box} -right-2 -top-2 bottom-2 left-2`} style={frame('inset(0 0 55% 22%)')} aria-hidden />
        <span className={`${box} -bottom-2 -left-2 right-2 top-2`} style={frame('inset(12% 52% 0 0)')} aria-hidden />
        <span className={`${box} -bottom-3.5 -left-3.5 right-3.5 top-3.5`} style={frame('inset(30% 58% 0 0)')} aria-hidden />
        {/* pontos que contornam o canto de cima à esquerda e o de baixo à direita */}
        <span className={`${box} -left-2 -top-2 bottom-2 right-2`} style={{ border: `3px dotted ${color[0]}`, clipPath: 'inset(0 62% 85% 0)' }} aria-hidden />
        <span className={`${box} -bottom-2 -right-2 left-2 top-2`} style={{ border: `3px dotted ${color[1]}`, clipPath: 'inset(85% 0 0 62%)' }} aria-hidden />
        <div className="relative flex h-full flex-col items-center rounded-[26px] bg-white px-6 py-7 text-center shadow-[-4px_10px_26px_rgba(0,0,0,0.16)]">
          <span className="relative flex h-14 w-14 items-center justify-center">
            {/* contorno do ícone, como o dos cartões: um arco contínuo e outro de pontos */}
            <span className="absolute inset-0 rounded-full" style={{ border: `2px solid ${color[0]}`, ...arc('conic-gradient(from 200deg, #000 0deg 150deg, transparent 150deg 360deg)') }} aria-hidden />
            <span className="absolute inset-0 rounded-full" style={{ border: `3px dotted ${color[1]}`, ...arc('conic-gradient(from 20deg, #000 0deg 110deg, transparent 110deg 360deg)') }} aria-hidden />
            <Icon className="h-7 w-7" style={{ color: color[0] }} strokeWidth={1.5} />
          </span>
          <h3 className="serif mt-4 whitespace-nowrap text-base font-extrabold uppercase leading-tight text-gray-900">{title}</h3>
          <p className="mt-1 min-h-[calc(3*1.375em)] text-xs leading-snug text-gray-500 sm:text-[13px] lg:text-sm">{text}</p>
        </div>
      </div>
    </Anchor>
  );
}

function Head({ tag, title, text, left }: { tag: string; title: string; text?: string; left?: boolean }) {
  return (
    <div className={`max-w-2xl ${left ? '' : 'mx-auto text-center'}`}>
      <p className={label}>{tag}</p>
      <h2 className={h2}>{title}</h2>
      <span className={`mt-3 block h-[3px] w-12 rounded-full bg-inst-claro ${left ? '' : 'mx-auto'}`} />
      {text && <p className={lead}>{text}</p>}
    </div>
  );
}

/** Texto do plano em itens de lista (separados por vírgulas, sem «sob orçamento») e o preço que o texto indica. */
function planInfo(p: { titulo: string; texto: string }) {
  const itens = p.texto.split(',').map((x) => x.trim()).filter((x) => x && !/^sob or[cç]amento$/i.test(x)).map((x) => x.charAt(0).toLocaleUpperCase('pt-PT') + x.slice(1));
  const preco = /sob or[cç]amento/i.test(p.texto) ? 'Sob orçamento' : /gratuito/i.test(p.titulo) ? 'Grátis' : '';
  return { itens, preco };
}

export default async function Institucional() {
  const [{ posts: withImages }, { posts }, allCats, c] = await Promise.all([getHomePosts(), getAllPosts(), getCategories(), getInstitucional()]);
  const cats = allCats.filter((x) => x.slug !== 'sem-categoria'); // "Sem categoria" não é uma área do jornal
  const img = (i: number) => (withImages.length ? withImages[i % withImages.length].image : '');

  // Cada categoria mostra a foto da sua notícia mais recente que ainda não tenha sido usada noutra categoria.
  const used = new Set<string>();
  const cards: CategoryCard[] = cats
    .map((x) => {
      const own = posts.filter((p) => p.image && (p.categorySlug === x.slug || p.extraCategories.some((e) => e.slug === x.slug)));
      const pick = own.find((p) => !used.has(p.image)) ?? own[0];
      if (pick) used.add(pick.image);
      return { slug: x.slug, label: x.label, count: x.count, image: pick?.image ?? '' };
    })
    .filter((x) => x.image);
  if (cards.length % 2) cards.pop(); // colunas de 2: com um número ímpar, sai a categoria com menos notícias

  const latest = posts.filter((p) => p.image).slice(0, 5); // posts vem do mais recente para o mais antigo

  const stats = [
    { n: posts.length, t: 'Notícias publicadas' },
    { n: cats.length, t: 'Categorias' },
    { n: c.servicos.itens.length, t: 'Serviços com valor acrescentado' },
    { n: c.planos.itens.length, t: 'Planos' },
  ];
  const tel = c.rodape.telefone;
  const mail = c.rodape.email;

  return (
    <ExpShell bare>
      <div className={`${texto.variable} ${marca.variable} ${styles.root}`} style={paletteVars(c.cores) as React.CSSProperties}>
        {/* Barra de cima */}
        <div className="bg-inst-escuro text-[13px] text-white/90">
          <div className="mx-auto flex max-w-[1312px] items-center justify-between gap-4 px-4 py-2">
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-inst-claro" />{c.topo.item1}</li>
              <li className="hidden items-center gap-2 md:flex"><Database className="h-4 w-4 text-inst-claro" />{c.topo.item2}</li>
              <li className="hidden items-center gap-2 xl:flex"><Handshake className="h-4 w-4 text-inst-claro" />{c.topo.item3}</li>
            </ul>
            <span className="hidden items-center gap-4 lg:flex">
              {tel && <a href={`tel:${tel.replace(/[^+\d]/g, '')}`} className="flex items-center gap-2 hover:text-white"><Phone className="h-4 w-4 text-inst-claro" />{tel}</a>}
              <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-inst-claro" />{c.topo.morada}</span>
            </span>
          </div>
        </div>

        {/* Cabeçalho */}
        <header className="bg-white shadow-sm">
          <div className="mx-auto flex max-w-[1312px] items-center gap-3 px-4 py-3 xl:grid xl:grid-cols-[1fr_auto_1fr]">
            <Link href="/institucional" className="min-w-0 flex-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logo.png" alt="EntreCAMPOS" className="h-10 w-auto max-w-full object-contain object-left sm:h-12" />
            </Link>
            <nav className="hidden items-center justify-center gap-x-5 text-[15px] font-semibold text-gray-800 xl:flex" aria-label="Principal">
              <HomesMenu label="Início" triggerClassName="hover:text-inst-verde" href="/institucional" />
              {NAV.map((n) => (
                <a key={n.label} href={n.href} className="whitespace-nowrap hover:text-inst-verde">{n.label}</a>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-3 xl:justify-self-end">
              <Link href="/noticias" aria-label="Pesquisar" className="flex h-11 w-11 items-center justify-center text-gray-700 hover:text-inst-verde">
                <Search className="h-5 w-5" />
              </Link>
              <Link href={CONTACTOS} className={`${btnVerde} max-sm:px-4`}>{c.destaque.botao2}</Link>
            </div>
          </div>
        </header>

        {/* Destaque */}
        <section className="relative overflow-hidden bg-inst-escuro">
          {img(0) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img(0)} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-inst-escuro via-inst-escuro/80 to-inst-escuro/20" />
          <div className="relative mx-auto grid max-w-[1312px] items-center gap-8 px-4 pb-36 pt-20 lg:grid-cols-[1fr_460px] lg:pb-44 lg:pt-28">
            <div className="max-w-xl text-white">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#39ff14]">
                <Newspaper className="h-3.5 w-3.5" />{c.destaque.etiqueta}
              </span>
              <h1 className="serif mt-5 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                {c.destaque.titulo} {c.destaque.destaque && <span className="text-inst-claro">{c.destaque.destaque}</span>}
              </h1>
              <p className="mt-3 text-base font-semibold text-inst-claro md:text-lg">{c.destaque.subtitulo}</p>
              <p className="mt-4 text-base leading-normal text-white/90">{c.destaque.texto}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#servicos" className={`${btn} bg-inst-claro text-white hover:bg-inst-verde`}>{c.destaque.botao1}</a>
                <Link href={CONTACTOS} className={`${btn} bg-white text-inst-titulo hover:bg-gray-100`}>{c.destaque.botao2}</Link>
              </div>
            </div>

            <aside className="min-w-0">
              <Carousel
                label="Últimas notícias"
                gap={0}
                visible={1}
                slideClass="w-full"
                slides={latest.map((n) => ({
                  key: n.slug,
                  node: (
                    <Link href={`/noticias/${n.slug}`} className="group relative block aspect-video overflow-hidden rounded-2xl bg-inst-titulo shadow-xl">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={n.image} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 px-14 pb-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-inst-claro">{n.category}</p>
                        <h3 className="mt-1 line-clamp-2 text-lg font-bold leading-tight text-white sm:text-xl lg:text-2xl">{n.title}</h3>
                        <p className="mt-1 text-sm text-white/85 sm:text-[15px] lg:text-base">{longDatePt(n.date)}</p>
                      </div>
                    </Link>
                  ),
                }))}
              />
            </aside>
          </div>
        </section>

        {/* O que procura: separadores */}
        <div className="relative z-10 mx-auto -mt-20 max-w-[1312px] px-4">
          <div className="rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <HeroTabs tabs={c.separadores} categories={cards.map((x) => ({ slug: x.slug, label: x.label }))} />
          </div>
        </div>

        {/* Serviços */}
        <section id="servicos" className="mx-auto max-w-[1312px] px-4 py-16">
          <Head tag={c.servicos.etiqueta} title={c.servicos.titulo} text={c.servicos.texto} />
          <div className="mt-10 px-6">
            <Carousel
              label="Serviços"
              gap={22}
              visible={4}
              below
              slideClass="w-full sm:w-[calc((100%-22px)/2)] lg:w-[calc((100%-66px)/4)]"
              slides={c.servicos.itens.map((s, i) => ({
                key: String(i),
                node: <ServiceCard color={SERVICE_COLORS[i % SERVICE_COLORS.length]} Icon={SERVICE_ICONS[i] ?? Newspaper} title={s.titulo} text={s.texto} href={s.ligacao} />,
              }))}
            />
          </div>
        </section>

        {/* Quem somos */}
        <section id="quem-somos" className="bg-inst-suave">
          <div className="mx-auto grid max-w-[1312px] lg:grid-cols-2">
            <div className="relative min-h-[280px] bg-inst-titulo lg:min-h-[520px] lg:overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {img(6) && <img src={img(6)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
            </div>
            <div className="px-4 py-12 lg:px-12">
              <p className={label}>{c.quemSomos.etiqueta}</p>
              <h2 className={h2}>{c.quemSomos.titulo}</h2>
              <p className={lead}>{c.quemSomos.texto}</p>
              <h3 className={`${smallTitle} mt-6`}>{c.quemSomos.missaoTitulo}</h3>
              <ul className={`mt-3 space-y-2 ${small} text-gray-700`}>
                {c.quemSomos.missoes.map((m) => (
                  <li key={m} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-inst-claro" />{m}</li>
                ))}
              </ul>
              <Link href={CONTACTOS} className={`${btnVerde} mt-7`}>{c.quemSomos.botao}</Link>
            </div>
          </div>
        </section>

        {/* Números */}
        <section className="relative overflow-hidden bg-inst-escuro text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img(8) && <img src={img(8)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-20" />}
          <div className="relative mx-auto max-w-[1312px] px-4 py-14">
            <h2 className="serif text-center text-2xl font-extrabold sm:text-3xl md:text-4xl">{c.numeros.titulo}</h2>
            <ul className="mt-8 grid grid-cols-2 gap-6 text-center lg:grid-cols-4">
              {stats.map((s) => (
                <li key={s.t}>
                  <div className="serif text-3xl font-extrabold text-inst-claro sm:text-4xl md:text-5xl">{s.n.toLocaleString('pt-PT')}</div>
                  <div className="mt-1 text-sm text-white/85 sm:text-[15px] lg:text-base">{s.t}</div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Notícias por categoria */}
        <section id="noticias" className="mx-auto max-w-[1312px] px-4 py-16">
          <Carousel
            label="Categorias"
            gap={12}
            visible={3}
            slideClass="w-full sm:w-[calc((100%-12px)/2)] lg:w-[calc((100%-24px)/3)]"
            header={<Head left tag={c.noticias.etiqueta} title={c.noticias.titulo} text={c.noticias.texto} />}
            actions={<Link href="/noticias" className="whitespace-nowrap text-[15px] font-bold text-inst-verde hover:text-inst-titulo">Ver todas as categorias</Link>}
            slides={Array.from({ length: cards.length / 2 }, (_, i) => [cards[2 * i], cards[2 * i + 1]]).map((col) => ({
              key: col[0].slug,
              node: (
                <div className="flex flex-col gap-3">
                  {col.map((x) => (
                    <Link key={x.slug} href={`/categoria/${x.slug}`} className="group relative block h-[170px] overflow-hidden rounded-2xl bg-inst-titulo sm:h-[190px] lg:h-[210px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={x.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/5" />
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <h3 className="text-lg font-bold leading-tight text-white sm:text-xl lg:text-2xl">{x.label}</h3>
                        <p className="mt-1 text-sm text-white/85 sm:text-[15px] lg:text-base">
                          {x.count} {x.count === 1 ? 'Notícia' : 'Notícias'}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ),
            }))}
          />
        </section>

        {/* Base de dados */}
        <section id="base-de-dados" className="bg-inst-suave">
          <div className="mx-auto max-w-[1312px] px-4 py-16">
            <Head tag={c.baseDados.etiqueta} title={c.baseDados.titulo} text={c.baseDados.texto} />
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {c.baseDados.itens.map((b, i) => {
                const Icon = BENEFIT_ICONS[i] ?? Check;
                return (
                  <li key={i} className="rounded-2xl bg-white p-6 shadow-sm">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-inst-suave2 text-inst-verde"><Icon className="h-6 w-6" /></span>
                    <h3 className={`${smallTitle} mt-4`}>{b.titulo}</h3>
                    <p className={`mt-2 ${small}`}>{b.texto}</p>
                  </li>
                );
              })}
            </ul>
            <p className="mx-auto mt-8 max-w-2xl text-center text-base text-gray-700">{c.baseDados.nota}</p>
            <div className="mt-6 text-center"><Link href={CONTACTOS} className={btnVerde}>{c.baseDados.botao}</Link></div>
          </div>
        </section>

        {/* Planos */}
        <section id="planos" className="relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#ffffff_0%,#f3f3f5_70%)]">
          {/* Fundo da referência: ondas suaves, pontos, brilho dourado e curva dourada no canto */}
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 1000" preserveAspectRatio="none" fill="none" aria-hidden>
            <g stroke="#ffffff" strokeWidth="2" opacity="0.9">
              <path d="M-100 700 C 300 560 600 820 1000 640 S 1500 560 1600 620" />
              <path d="M-100 740 C 300 600 600 860 1000 680 S 1500 600 1600 660" />
              <path d="M-100 780 C 300 640 600 900 1000 720 S 1500 640 1600 700" />
              <path d="M-100 820 C 300 680 600 940 1000 760 S 1500 680 1600 740" />
            </g>
            <g stroke="#e4e4e8" strokeWidth="1.5" opacity="0.8">
              <path d="M900 -40 C 1050 150 1250 80 1500 260" />
              <path d="M940 -40 C 1090 150 1290 80 1540 260" />
              <path d="M980 -40 C 1130 150 1330 80 1580 260" />
            </g>
            <defs>
              <linearGradient id="inst-ouro" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#f29a00" stopOpacity="0" />
                <stop offset="0.6" stopColor="#f5a800" stopOpacity="0.55" />
                <stop offset="1" stopColor="#ffd24d" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <path d="M1100 1000 C 1300 960 1400 860 1440 700 L1440 1000 Z" fill="url(#inst-ouro)" />
            <path d="M1180 1000 C 1330 970 1410 900 1440 800 L1440 1000 Z" fill="#fff" opacity="0.7" />
          </svg>
          <div className="absolute left-0 top-10 hidden h-24 w-28 bg-[radial-gradient(#f5a800_1.5px,transparent_1.5px)] opacity-60 [background-size:14px_14px] lg:block" aria-hidden />
          <Sparkle className="absolute right-10 top-[52%] hidden h-14 w-14 fill-[#ffd24d] text-[#ffd24d] drop-shadow-[0_0_14px_rgba(245,168,0,0.9)] lg:block" aria-hidden />
          <div className="relative mx-auto max-w-[1312px] px-4 pb-12 pt-16">
            <div className="text-center">
              <p className={label}>{c.planos.etiqueta}</p>
              <h2 className="serif mt-2 uppercase leading-none">
                {c.planos.titulo.includes(' ') && <span className="block text-2xl font-light tracking-[0.15em] text-[#0a1a3a] sm:text-3xl md:text-4xl">{c.planos.titulo.slice(0, c.planos.titulo.lastIndexOf(' '))}</span>}
                <span className="mt-1 flex items-center justify-center gap-3 sm:gap-5">
                  <Sparkle className="h-5 w-5 shrink-0 fill-[#f5a800] text-[#f5a800] sm:h-6 sm:w-6" aria-hidden />
                  <span className="bg-gradient-to-b from-[#ffd24d] to-[#e88f00] bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl md:text-4xl">{c.planos.titulo.slice(c.planos.titulo.lastIndexOf(' ') + 1)}</span>
                  <Sparkle className="h-5 w-5 shrink-0 fill-[#f5a800] text-[#f5a800] sm:h-8 sm:w-8" aria-hidden />
                </span>
              </h2>
              <Dots line="w-24 sm:w-56" />
              <p className={lead}>{c.planos.texto}</p>
            </div>
            <ul className="mt-24 grid gap-20 lg:grid-cols-[1fr_1.1fr_1fr] lg:items-center lg:gap-2.5">
              {c.planos.itens.slice(0, 3).map((p, i) => {
                const Icon = PLAN_ICONS[i];
                const { itens, preco } = planInfo(p);
                const mid = i === 1;
                return (
                  <li
                    key={i}
                    className={`relative rounded-[36px] bg-[linear-gradient(180deg,#112a5e_0%,#0a1a3a_55%,#07122b_100%)] px-7 text-center text-white ${
                      mid
                        ? 'border-[3px] border-[#ffb81c] pb-8 pt-12 shadow-[0_0_0_6px_rgba(255,184,28,0.18),0_0_44px_rgba(255,184,28,0.65),inset_0_0_26px_rgba(255,184,28,0.2)] lg:min-h-[640px] lg:pb-10 lg:pt-14'
                        : 'border-b-[6px] border-[#f5a800] pb-10 pt-14 shadow-[0_14px_26px_-6px_rgba(245,168,0,0.55),0_24px_40px_-14px_rgba(10,26,58,0.6)] lg:min-h-[540px]'
                    }`}
                  >
                    {mid ? (
                      <>
                        <Star className="absolute -top-11 left-1/2 h-11 w-11 -translate-x-1/2 rounded-full bg-gradient-to-b from-[#ffd24d] to-[#f29a00] p-2.5 text-white shadow-[0_0_20px_rgba(255,184,28,0.8)]" fill="currentColor" aria-hidden />
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-[#ffe28a] bg-gradient-to-b from-[#ffd24d] to-[#f29a00] px-7 py-1.5 text-xs font-extrabold md:text-sm uppercase tracking-wider text-[#0a1a3a] shadow-[0_0_18px_rgba(255,184,28,0.7)]">Mais popular</span>
                        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-[#ffb81c] bg-[#0a1a3a] text-[#ffb81c] shadow-[0_0_22px_rgba(255,184,28,0.6)]"><Icon className="h-9 w-9" /></span>
                      </>
                    ) : (
                      <span className="absolute -top-10 left-1/2 flex h-20 w-20 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white/70 bg-white text-[#f5a800] shadow-[0_0_24px_rgba(245,168,0,0.45)]"><Icon className="h-9 w-9" /></span>
                    )}
                    <h3 className={`serif mt-4 text-lg font-extrabold uppercase leading-tight tracking-widest sm:text-xl lg:text-2xl ${mid ? 'text-[#ffb81c]' : ''}`}>{p.titulo}</h3>
                    <Dots line="w-12" />
                    {preco && <p className="serif mt-5 text-lg font-extrabold leading-tight sm:text-xl lg:text-2xl">{preco}</p>}
                    <ul className="mt-6 divide-y divide-dashed divide-white/20 text-left text-sm sm:text-[15px] lg:text-base">
                      {itens.map((x) => (
                        <li key={x} className="flex items-center gap-3 py-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#ffd24d] to-[#f29a00] text-[#0a1a3a]"><Check className="h-4 w-4" strokeWidth={3} /></span>
                          {x}
                        </li>
                      ))}
                    </ul>
                    {mid && (
                      <div className="mt-6 flex items-center gap-3">
                        <Sparkle className="h-5 w-5 shrink-0 fill-[#ffb81c] text-[#ffb81c]" aria-hidden />
                        <Link href={CONTACTOS} className={`${btn} flex-1 border-2 border-[#ffe28a] bg-gradient-to-b from-[#ffd24d] to-[#f29a00] text-[#0a1a3a] shadow-[0_0_18px_rgba(255,184,28,0.6)] hover:brightness-110`}>{c.planos.botao}</Link>
                        <Sparkle className="h-5 w-5 shrink-0 fill-[#ffb81c] text-[#ffb81c]" aria-hidden />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-gray-300">
              {c.quemSomos.vantagens.map((v, i) => {
                const Icon = PERK_ICONS[i] ?? Check;
                return (
                  <li key={v} className="flex items-center gap-3 px-4 text-sm font-semibold leading-snug text-[#0a1a3a] sm:text-[15px] lg:text-base">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#f5a800]/60 bg-white text-[#0a1a3a] shadow-[0_0_14px_rgba(245,168,0,0.3)]"><Icon className="h-6 w-6" /></span>
                    {v}
                  </li>
                );
              })}
            </ul>
            {c.planos.itens[3] && (
              <div className="mx-auto mt-8 flex max-w-[760px] flex-wrap items-center justify-between gap-4 rounded-[32px] bg-white px-6 py-3 shadow-[0_10px_30px_rgba(10,26,58,0.15)] sm:rounded-full">
                <div className="flex min-w-0 items-center gap-4">
                  <Star className="h-12 w-12 shrink-0 rounded-full bg-gradient-to-b from-[#ffd24d] to-[#f29a00] p-3 text-white" fill="currentColor" aria-hidden />
                  <p className="serif text-lg font-bold leading-tight text-[#0a1a3a] sm:text-xl lg:text-2xl">
                    {c.planos.itens[3].titulo} <span className="text-[#f5a800]">{(([t, r]) => (r.toLowerCase().startsWith(t.toLowerCase()) ? r.slice(t.length).trim() : r))([c.planos.itens[3].titulo, planInfo(c.planos.itens[3]).itens.join(', ')])}</span>
                  </p>
                </div>
                <Link href={CONTACTOS} className={`${btn} bg-gradient-to-b from-[#ffd24d] to-[#f29a00] text-[#0a1a3a] hover:brightness-110`}>{c.planos.botao}</Link>
              </div>
            )}
          </div>
        </section>

        {/* Newsletter */}
        <section className="relative overflow-hidden bg-inst-suave">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img(7) && <img src={img(7)} alt="" loading="lazy" className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover lg:block" />}
          <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-gradient-to-r from-inst-suave to-transparent lg:block" />
          <div className="relative mx-auto max-w-[1312px] px-4 py-14">
            <div className="max-w-lg">
              <h2 className="serif text-2xl font-extrabold leading-tight text-inst-titulo sm:text-3xl md:text-4xl">{c.newsletter.titulo} {c.newsletter.destaque && <span className="text-inst-verde">{c.newsletter.destaque}</span>}</h2>
              <p className={lead}>{c.newsletter.texto}</p>
              <div className={`mt-5 ${styles.news}`}><NewsletterForm variant="light" /></div>
            </div>
          </div>
        </section>

        {/* Rodapé */}
        <footer className="bg-inst-escuro text-white/85">
          <div className="mx-auto grid max-w-[1312px] gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Link href="/institucional" className="inline-block rounded-xl bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/logo.png" alt="EntreCAMPOS" className="h-10 w-auto" />
              </Link>
              <p className="mt-4 text-sm leading-normal sm:text-[15px]">{c.rodape.frase}</p>
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Ligações úteis</h3>
              <ul className="mt-3 space-y-2 text-[15px]">
                <li><Link href="/institucional" className="hover:text-white">Início</Link></li>
                {NAV.map((n) => (<li key={n.label}><a href={n.href} className="hover:text-white">{n.label}</a></li>))}
              </ul>
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Outros serviços</h3>
              <ul className="mt-3 space-y-2 text-[15px]">{c.rodape.outrosServicos.map((s) => (<li key={s}>{s}</li>))}</ul>
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Informações</h3>
              <ul className="mt-3 space-y-3 text-[15px]">
                <li className="flex gap-2"><MapPin className="mt-1 h-4 w-4 shrink-0 text-inst-claro" />{c.topo.morada}, Moçambique</li>
                {tel && <li className="flex gap-2"><Phone className="mt-1 h-4 w-4 shrink-0 text-inst-claro" /><a href={`tel:${tel.replace(/[^+\d]/g, '')}`} className="hover:text-white">{tel}</a></li>}
                {mail && <li className="flex gap-2"><Mail className="mt-1 h-4 w-4 shrink-0 text-inst-claro" /><a href={`mailto:${mail}`} className="hover:text-white">{mail}</a></li>}
                <li className="flex gap-2"><Mail className="mt-1 h-4 w-4 shrink-0 text-inst-claro" /><Link href={CONTACTOS} className="hover:text-white">Ver todos os contactos</Link></li>
              </ul>
              <Link href={CONTACTOS} className={`${btn} mt-5 bg-inst-claro text-white hover:bg-inst-verde`}>{c.destaque.botao2}</Link>
            </div>
          </div>
          <div className="border-t border-white/10">
            <div className="mx-auto flex max-w-[1312px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-[13px]">
              <span>© {new Date().getFullYear()} EntreCAMPOS. Todos os direitos reservados</span>
              <Link href="/pagina/privacidade" className="hover:text-white">Política de privacidade</Link>
            </div>
          </div>
        </footer>
      </div>
    </ExpShell>
  );
}
