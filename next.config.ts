import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite compilar a versão estável noutra pasta, sem tocar na do servidor de desenvolvimento.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'entrecampos.co.mz',
        pathname: '/wp-content/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'entrecamposblog.com',
        pathname: '/wp-content/uploads/**',
      },
    ],
  },
  // Garantir que todas as rotas estáticas sejam geradas
  trailingSlash: false,
  compress: true,
  poweredByHeader: false,
  // Os envios longos do painel (newsletter) passam por aqui: sem isto a ligação caía aos 30 segundos.
  experimental: { proxyTimeout: 300_000 },
  // /webmail abre o Roundcube do servidor de e-mail (o webmail está num servidor de e-mail à parte)
  async redirects() {
    return [
      { source: '/webmail/:path*', destination: 'https://webmail.entrecamposblog.com/', permanent: false },
      { source: '/roundcube/:path*', destination: 'https://webmail.entrecamposblog.com/', permanent: false },
    ];
  },
  // /noticias e /categoria/<slug> não leem ?pagina= nem ?q= (isso fazia renderizá-las a cada pedido):
  // as variantes com parâmetros são reescritas para rotas próprias, e o endereço que o visitante vê não muda.
  async rewrites() {
    // O painel (o painel único de todos os jornais) abre dentro do próprio site: estes endereços seguem para ele.
    // O login, o registo e a sessão continuam a ser do site; o painel lê a mesma sessão.
    const painel = process.env.PAINEL_URL;
    const via = (source: string, destination = source) => ({ source, destination: `${painel}${destination}` });
    return {
      beforeFiles: [
        ...(painel ? [via('/painel-assets/_next/:path*', '/_next/:path*'), via('/dashboard'), via('/admin/:path*'), via('/api/admin/:path*'), via('/api/upload')] : []),
        { source: '/noticias', has: [{ type: 'query', key: 'q', value: '.+' }], destination: '/noticias-pesquisa' },
        { source: '/noticias', has: [{ type: 'query', key: 'pagina', value: '(?<pagina>\\d+)' }], destination: '/noticias-arquivo/:pagina' },
        { source: '/categoria/:slug', has: [{ type: 'query', key: 'pagina', value: '(?<pagina>\\d+)' }], destination: '/categoria-pagina/:slug/:pagina' },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  // Ficheiros estáticos do site ficam 7 dias no navegador; o painel e a API nunca vão para cache.
  async headers() {
    return [
      { source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }] },
      { source: '/:file(favicon.ico|icon.png|apple-icon.png)', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
      { source: '/admin/:path*', headers: [{ key: 'Cache-Control', value: 'private, no-store' }] },
    ];
  },
};

export default nextConfig;
