/**
 * Conteúdo e cores da página institucional (/institucional), editados no painel (Layout > Página institucional).
 * Código partilhado pelo painel e pela página: sem nada de servidor.
 */
export type InstTab = { titulo: string; cabecalho: string; texto: string; itens: string[]; botao: string; ligacao: string };
export type InstContent = {
  cores: { verde: string; claro: string; vermelho: string };
  topo: { item1: string; item2: string; item3: string; morada: string };
  destaque: {
    etiqueta: string; titulo: string; destaque: string; subtitulo: string; texto: string; botao1: string; botao2: string;
    cartaoTitulo: string; cartaoTexto: string; cartaoItens: string[]; cartaoBotao: string;
  };
  separadores: [InstTab, InstTab, InstTab];
  servicos: { etiqueta: string; titulo: string; texto: string; saberMais: string; itens: { titulo: string; texto: string; ligacao: string }[] };
  quemSomos: { etiqueta: string; titulo: string; texto: string; missaoTitulo: string; missoes: string[]; vantagens: string[]; botao: string };
  numeros: { titulo: string };
  noticias: { etiqueta: string; titulo: string; texto: string; botao: string };
  baseDados: { etiqueta: string; titulo: string; texto: string; itens: { titulo: string; texto: string }[]; nota: string; botao: string };
  planos: { etiqueta: string; titulo: string; texto: string; itens: { titulo: string; texto: string }[]; botao: string };
  newsletter: { titulo: string; destaque: string; texto: string };
  rodape: { frase: string; outrosServicos: string[]; telefone: string; email: string };
};

const CONTACTOS = '/pagina/contactos';

export function defaultInstitucional(): InstContent {
  return {
    // Cores do logótipo do EntreCAMPOS: verde escuro, verde claro e vermelho
    cores: { verde: '#007a4c', claro: '#4fba5b', vermelho: '#f3352e' },
    topo: { item1: 'Informação credível e de interesse público', item2: 'Base de dados agrícola', item3: 'Conectamos a cadeia de valor', morada: 'Av. Karl Marx Nº 177, Maputo' },
    destaque: {
      etiqueta: 'Jornal agrícola',
      titulo: 'Mais do que notícias, o seu parceiro',
      destaque: 'do desenvolvimento',
      subtitulo: 'Onde os actores do sector agrário desfilam',
      texto: 'Informações sobre o desenvolvimento de projectos para o desenvolvimento comunitário, tendo como foco a agricultura',
      botao1: 'Conhecer os serviços',
      botao2: 'Falar connosco',
      cartaoTitulo: 'Promova a sua instituição',
      cartaoTexto: 'Soluções de comunicação e visibilidade para o sector agrário',
      cartaoItens: ['Plano gratuito', 'Plano básico', 'Plano prémium', 'Parceria'],
      cartaoBotao: 'Falar connosco',
    },
    separadores: [
      { titulo: 'Informamos', cabecalho: 'Informamos sobre os principais acontecimentos agrícolas', texto: 'Pesquise as notícias do jornal por texto ou por categoria', itens: [], botao: 'Pesquisar', ligacao: '/noticias' },
      {
        titulo: 'Promovemos',
        cabecalho: 'Promovemos instituições, produtos e serviços do sector',
        texto: 'Soluções de comunicação e visibilidade para as instituições do sector agrário',
        itens: ['Produção de conteúdos especiais', 'Cobertura integral de actividades', 'Promoção digital', 'Espaços publicitários', 'Dossiês temáticos'],
        botao: 'Conhecer os serviços',
        ligacao: '#servicos',
      },
      {
        titulo: 'Conectamos',
        cabecalho: 'Conectamos a cadeia de valor da produção agrícola',
        texto: 'A Base de Dados Agrícola dá visibilidade a instituições, empresas, projectos e actores-chave do sector',
        itens: ['Reconhecimento nacional em acções do desenvolvimento agrário', 'Integração na base de dados nacional de referência', 'Potencial para estabelecer novas parcerias e atrair investimentos'],
        botao: 'Ver a base de dados',
        ligacao: '#base-de-dados',
      },
    ],
    servicos: {
      etiqueta: 'O que fazemos',
      titulo: 'Serviços com valor acrescentado',
      texto: 'Disponibilizamos soluções profissionais de comunicação e visibilidade que permitem às instituições destacarem-se no mercado agrário nacional',
      saberMais: 'Saber mais',
      itens: [
        { titulo: 'Produção de conteúdo', texto: 'Entrevistas exclusivas, artigos aprofundados e reportagens multimédia (texto, fotografia e vídeo)', ligacao: CONTACTOS },
        { titulo: 'Cobertura integral', texto: 'Dias de campo, feiras, seminários, projectos, lançamentos de produtos e outros eventos', ligacao: CONTACTOS },
        { titulo: 'Promoção digital', texto: 'Através do nosso site, newsletter e redes sociais', ligacao: CONTACTOS },
        { titulo: 'Espaços publicitários', texto: 'Espaços dedicados nas nossas plataformas online para dar visibilidade à sua instituição', ligacao: '/espacos-de-publicidade' },
        { titulo: 'Dossiês temáticos', texto: 'Sobre áreas estratégicas do sector, com informação aprofundada para apoiar decisões', ligacao: CONTACTOS },
      ],
    },
    quemSomos: {
      etiqueta: 'Sobre nós',
      titulo: 'Quem somos',
      texto: 'O EntreCAMPOS é um jornal agrícola com experiência consolidada na produção de conteúdo especializado. Ao longo dos anos, conquistámos reconhecimento pela nossa seriedade e pelo compromisso com a divulgação de informação credível e de interesse público',
      missaoTitulo: 'Agora, renovamos a nossa missão',
      missoes: ['Informamos sobre os principais acontecimentos agrícolas', 'Promovemos instituições, produtos e serviços do sector', 'Conectamos a cadeia de valor da produção agrícola'],
      vantagens: ['Poupe dinheiro', 'Aumente as suas vendas', 'Benefícios regulares', 'Marketing diferenciado'],
      botao: 'Falar connosco',
    },
    numeros: { titulo: 'O EntreCAMPOS em números' },
    noticias: { etiqueta: 'Notícias', titulo: 'Notícias por categoria', texto: 'Acompanhe o que acontece em cada área do sector agrário', botao: 'Ver todas as notícias' },
    baseDados: {
      etiqueta: 'Base de dados agrícola',
      titulo: 'Dar visibilidade a cada actor do sector',
      texto: 'Criámos a Base de Dados Agrícola para agregar valor à cadeia de produção agrícola, facilitando o acesso a informações sobre instituições, empresas, projectos e actores-chave do sector',
      itens: [
        { titulo: 'Localização', texto: 'Facilitar a localização das empresas no agro-negócio nacional' },
        { titulo: 'Reconhecimento', texto: 'Reconhecimento nacional em acções do desenvolvimento agrário' },
        { titulo: 'Base de referência', texto: 'Integração na base de dados nacional de referência' },
        { titulo: 'Parcerias', texto: 'Potencial para estabelecer novas parcerias e atrair investimentos' },
      ],
      nota: 'A presença básica é gratuita, mas as instituições podem beneficiar de conteúdos personalizados e de maior destaque através dos nossos pacotes de serviços',
      botao: 'Quero mais destaque',
    },
    planos: {
      etiqueta: 'Preços e planos',
      titulo: 'Planos orçamentais',
      texto: 'Os nossos serviços foram elaborados com base nas necessidades identificadas no sector',
      itens: [
        { titulo: 'Plano gratuito', texto: 'Presença básica na Base de Dados Agrícola, divulgação de notícias gerais e publicação de notas de imprensa seleccionadas' },
        { titulo: 'Plano básico', texto: 'Pacote de serviços de comunicação, sob orçamento' },
        { titulo: 'Plano prémium', texto: 'Conteúdos personalizados e maior destaque, sob orçamento' },
        { titulo: 'Parceria', texto: 'Parceria com o EntreCAMPOS, sob orçamento' },
      ],
      botao: 'Pedir orçamento',
    },
    newsletter: { titulo: 'Fique informado, fique', destaque: 'ligado ao campo', texto: 'Receba as notícias do sector agrário directamente no seu e-mail' },
    rodape: { frase: 'Mais do que notícias, o seu parceiro do desenvolvimento', outrosServicos: ['Design gráfico', 'Web design', 'Marketing digital para agricultura', 'Produção de conteúdo'], telefone: '', email: '' },
  };
}

/** Campos que podem ficar vazios (os outros voltam ao texto de origem). */
const OPTIONAL = new Set(['destaque', 'telefone', 'email']);
/** Campos que não levam letra maiúscula à força nem se tiram pontos (ligações, contactos, continuação de frase). */
const VERBATIM = new Set(['ligacao', 'telefone', 'email', 'destaque']);

function fixString(raw: string, key: string, fallback: string): string {
  let s = raw.replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!s) return OPTIONAL.has(key) ? '' : fallback;
  if (key === 'ligacao') return /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(s) ? s : fallback;
  if (key === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : '';
  if (VERBATIM.has(key)) return s;
  s = s.replace(/(?<!\.)\.$/, ''); // rule: sem ponto final nos títulos e descrições
  return s.charAt(0).toLocaleUpperCase('pt-PT') + s.slice(1); // rule: o texto começa com maiúscula
}

function merge<T>(def: T, raw: unknown, key = ''): T {
  if (typeof def === 'string') return (typeof raw === 'string' ? fixString(raw, key, def) : def) as T;
  if (Array.isArray(def)) {
    if (!Array.isArray(raw)) return def;
    if (typeof def[0] === 'string' || def.length === 0) return raw.filter((x): x is string => typeof x === 'string').slice(0, 12).map((x) => fixString(x, key, '')).filter(Boolean) as T;
    return def.map((d, i) => merge(d, raw[i], key)) as T; // listas de blocos: o número é fixo
  }
  if (def && typeof def === 'object') {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(def)) out[k] = merge((def as Record<string, unknown>)[k], r[k], k);
    return out as T;
  }
  return def;
}

const HEX = /^#[0-9a-f]{6}$/i;

export function normalizeInstitucional(raw: unknown): InstContent {
  const def = defaultInstitucional();
  const out = merge(def, raw);
  const c = (raw && typeof raw === 'object' ? (raw as { cores?: Record<string, unknown> }).cores : undefined) ?? {};
  for (const k of ['verde', 'claro', 'vermelho'] as const) out.cores[k] = typeof c[k] === 'string' && HEX.test(c[k] as string) ? (c[k] as string).toLowerCase() : def.cores[k];
  return out;
}

export function sameInstitucional(a: InstContent, b: InstContent) {
  return JSON.stringify(a) === JSON.stringify(b);
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (hex: string, withHex: string, share: number) => rgb(hex).map((v, i) => Math.round(v * share + rgb(withHex)[i] * (1 - share))).join(' ');

/** Variáveis CSS da paleta (canais «r g b», para o Tailwind aplicar a opacidade): as 3 cores do logótipo e as derivadas. */
export function paletteVars(c: InstContent['cores']): Record<string, string> {
  return {
    '--i-verde': rgb(c.verde).join(' '),
    '--i-claro': rgb(c.claro).join(' '),
    '--i-vermelho': rgb(c.vermelho).join(' '),
    '--i-escuro': mix(c.verde, '#000000', 0.3),
    '--i-titulo': mix(c.verde, '#000000', 0.5),
    '--i-hover': mix(c.verde, '#000000', 0.8),
    '--i-suave': mix(c.verde, '#ffffff', 0.08),
    '--i-suave2': mix(c.verde, '#ffffff', 0.16),
  };
}
