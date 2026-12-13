import type { Metadata } from 'next';
import InnerPage from '@/components/Expnews/InnerPage';

export const metadata: Metadata = { title: 'Política de privacidade' };

/** Endereço pedido pela Meta para publicar a aplicação; a secção «eliminar» serve de instruções de eliminação de dados. */
export default function PrivacidadePage() {
  return (
    <InnerPage title="Política de privacidade" trail={[{ label: 'Política de privacidade' }]}>
      <article className="mx-auto max-w-3xl bg-white p-6 shadow-sm sm:p-10">
        <div className="text-sm leading-7 md:text-[15px] lg:text-base text-gray-600 [&_a]:text-[#008000] [&_a]:underline [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:text-[#1d2327] md:[&_h2]:text-xl lg:[&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-4 [&_ul]:mb-4">
          <p>Esta política explica que dados o EntreCAMPOS (entrecamposblog.com) trata, para quê, e como pode pedir que sejam eliminados.</p>

          <h2>Dados que tratamos</h2>
          <ul>
            <li>Newsletter: o seu endereço de e-mail e a contagem das notícias abertas a partir dos nossos envios.</li>
            <li>Formulário de contacto e comentários: o nome, o e-mail e o texto que escrever.</li>
            <li>Contas de utilizador: o nome, o e-mail e os dados do perfil; se entrar com o Google, os dados básicos que a Google nos envia.</li>
            <li>Visitas: a página vista, o país, o tipo de aparelho, o site de origem e um código diário que não o identifica pelo nome.</li>
            <li>Segurança: um código derivado do endereço IP, para travar abusos nos formulários.</li>
          </ul>

          <h2>Para que servem</h2>
          <p>Para enviar as notícias, responder a mensagens, publicar comentários, gerir contas, proteger o site e saber quais os conteúdos mais lidos. Não vendemos os seus dados.</p>

          <h2>Serviços de terceiros</h2>
          <p>Usamos fornecedores de alojamento, de envio de e-mail e de protecção contra abusos, que tratam dados apenas para prestar esses serviços. A entrada com o Google e as fotografias de perfil do Gravatar são fornecidas por essas empresas.</p>

          <h2>Cookies</h2>
          <p>Usamos um cookie para manter a sessão iniciada e guardamos no seu navegador preferências como o idioma. A contagem de visitas não usa cookies.</p>

          <h2>Redes sociais</h2>
          <p>Publicamos as nossas notícias nas páginas do EntreCAMPOS no Facebook e no Instagram. Essa ligação não recolhe dados dos visitantes nem dos seguidores.</p>

          <h2 id="eliminar">Eliminar os seus dados</h2>
          <p>Pode deixar a newsletter pela ligação de cancelamento que segue em cada envio. Para consultar, corrigir ou eliminar os seus dados, escreva para <a href="mailto:suporte@entrecamposblog.com">suporte@entrecamposblog.com</a>, indicando o e-mail que usou no site.</p>
        </div>
      </article>
    </InnerPage>
  );
}
