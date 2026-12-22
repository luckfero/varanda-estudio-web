import { getDicionario, outrosIdiomas, type Locale } from "../i18n";
import { homeHtml, textosDoFormulario } from "./home-html";

/**
 * A home do site, na identidade Colagem tropical (21/12/2026).
 *
 * O desenho e o texto saem de `home-html.ts`; o estilo e o movimento são
 * arquivos estáticos em `public/home/` (colagem.css, home.js e o GSAP em
 * vendor/), carregados só aqui. As páginas internas (questionário, política,
 * 404) não carregam nada disso, e a home não carrega as folhas delas: as duas
 * famílias de CSS têm classes com o mesmo nome (`.botao`, `.rotulo`, `.secao`)
 * e não podem se encontrar na mesma página.
 *
 * `VERSAO` sobe junto com qualquer mudança em `public/home/`: o `_headers`
 * não põe cache longo ali, mas o número garante que ninguém fique com a folha
 * de uma versão e o script de outra.
 */
const VERSAO = "2026-12-22e";

/* Antes da primeira pintura da home. A abertura roda em TODA carga da home
   (pedido do Lucca em 22/12/2026: "sempre que o site recarregar eu quero a
   animação do logo da varanda e depois aparecendo a home, sempre"; até então
   era uma vez por sessão). Com movimento reduzido ela vira a versão calma, só
   de aparecer (regra 9.20: reduz, não zera). Com âncora no endereço ela roda e
   a página vai à âncora no fim. A trava de 4 s fica, para a página nunca
   ficar escondida se o home.js falhar. A classe `tem-js` já vem da `head` de
   `raiz.tsx`. */
const ABERTURA = `(function(){var d=document.documentElement;d.classList.add('abrindo');try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('abrindo-calmo')}catch(e){}setTimeout(function(){if(!d.classList.contains('pronto')){d.classList.add('pronto');d.classList.remove('abrindo')}},4000)})();`;

export default function Home({ locale }: { locale: Locale }) {
  const t = getDicionario(locale);
  const html = homeHtml(t, locale, outrosIdiomas(locale, "home"));
  /* JSON dentro de <script>: `<` vira \u003c para nenhum texto fechar a tag. */
  const textos = JSON.stringify(textosDoFormulario(t)).replace(/</g, "\\u003c");

  return (
    <>
      <link rel="stylesheet" href={`/home/colagem.css?v=${VERSAO}`} precedence="home" />
      <link rel="preload" href="/fonts/anybody/anybody-latin-wdth-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" href="/fonts/schibsted-grotesk/schibsted-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <script dangerouslySetInnerHTML={{ __html: ABERTURA }} />
      {/* `suppressHydrationWarning`: o home.js reescreve partes deste HTML
          (palavras divididas, rótulos) antes de o React hidratar, e é para
          ficar assim. O React não remenda e não deve remendar. */}
      <div className="home-colagem" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
      <script type="application/json" id="home-textos" dangerouslySetInnerHTML={{ __html: textos }} />
      <script src={`/home/vendor/gsap.min.js?v=${VERSAO}`} defer />
      <script src={`/home/vendor/ScrollTrigger.min.js?v=${VERSAO}`} defer />
      <script src={`/home/vendor/CustomEase.min.js?v=${VERSAO}`} defer />
      <script src={`/home/home.js?v=${VERSAO}`} defer />
    </>
  );
}
