import type { Metadata } from "next";
import { caminho, getDicionario, idiomasAlternativos, type Locale, type Pagina } from "./i18n";
import { siteName, siteUrl } from "./site-config";
import StructuredData from "./structured-data";
/* As folhas e as fontes NÃO moram mais aqui desde 21/12/2026. A home da
 * identidade Colagem tropical traz as suas (`app/home/home.tsx`) e as páginas
 * internas trazem as de agosto, recoloridas (`app/paginas-internas.tsx`). As
 * duas famílias têm classes com o mesmo nome e não podem se encontrar. Aqui
 * fica só o que vale para todas as rotas: a barra de rolagem da casa. */
import "./barra-rolagem.css";
/* As quatro paletas (Barro, Calçadão, Jabuticaba, Tropical), para todas as rotas. */
import "./cores.css";

/* A paleta escolhida, marcada no <html> antes da primeira pintura (ver o
   <script> no <head> abaixo e app/cores.css). */
const CORES_ANTES =
  "try{var c=new URLSearchParams(location.search).get('cores');" +
  "if(c==='barro'||c==='calcadao'||c==='jabuticaba'||c==='tropical')localStorage.setItem('varanda-cores',c);else c=localStorage.getItem('varanda-cores');" +
  "var t=c==='calcadao'?'#1a1815':c==='jabuticaba'?'#2a1432':c==='tropical'?'#15235c':'';" +
  "if(t){document.documentElement.setAttribute('data-cores',c);" +
  "document.addEventListener('DOMContentLoaded',function(){var m=document.querySelector('meta[name=\"theme-color\"]');" +
  "if(m)m.setAttribute('content',t)})}}catch(e){}";

/**
 * O invólucro `<html>`/`<body>`, um por idioma.
 *
 * Existem três layouts raiz, um por grupo de rota, porque **`lang` no
 * `<html>` precisa mudar com o idioma** — é o que faz um leitor de tela
 * trocar de voz e o corretor do navegador parar de sublinhar a página
 * inteira. Um layout único não consegue: ele não sabe qual rota está
 * abaixo dele. Os três chamam este componente, então a cascata de CSS, o
 * `preload` da fonte e os dados estruturados ficam definidos uma vez só.
 */
export default function Raiz({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const t = getDicionario(locale);

  return (
    /* As classes do `<html>` (`tem-js`, e na home `abrindo`, `cena`,
       `pronto`) são postas por script antes da hidratação, de propósito. */
    <html lang={t.htmlLang} suppressHydrationWarning>
      <head>
        {/* Antes da primeira pintura, senão a página pula a largura da
            barra nativa. Por classe: sem JavaScript, a nativa fica. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('tem-js')" }} />
        {/* A paleta escolhida (app/cores.css), também antes da primeira
            pintura, senão a página pisca no Barro e troca. Vem de
            `?cores=` no endereço ou da escolha guardada no aparelho. */}
        <script dangerouslySetInnerHTML={{ __html: CORES_ANTES }} />
      </head>
      <body>
        <StructuredData locale={locale} />
        {children}
        <script src="/barra-rolagem.js" defer />
      </body>
    </html>
  );
}

/* O `?v=` não é enfeite. O navegador guarda favicon num índice próprio,
   fora do cache HTTP normal, e ignora `must-revalidate`: quem já visitou
   o site continua vendo o ícone antigo por tempo indeterminado, mesmo
   com Ctrl+F5. Mudar o endereço é o que faz ele buscar de novo.

   **Trocar o desenho do favicon sem subir este número não chega em
   ninguém que já esteve aqui.** v2 = marca do arco, 2026-08-11.

   O número **não sobe** quando só se acrescenta formato, como em
   2026-08-14: o desenho é o mesmo, e o Google prefere endereço de favicon
   estável. Subir aqui obrigaria ele a redescobrir tudo de novo.

   **Por que existe PNG se o SVG já funciona.** Até 2026-08-14 o site
   declarava só o SVG e `/favicon.ico` respondia 404. O resultado de busca
   mostrava o ícone antigo, junto com um título anterior a 10/08 — ou seja,
   o Google não tinha voltado. Os formatos abaixo são seguro barato para o
   caso de o rastreador não usar SVG: ele recomenda ícone quadrado em
   múltiplo de 48px, e `/favicon.ico` é o caminho que todo navegador pede
   sozinho quando nada é declarado.

   Os três PNG são gerados a partir de `public/favicon.svg`, e não de
   `marca/simbolo.svg`: só o primeiro tem o fundo verde arredondado. Se o
   desenho mudar, regerar os quatro juntos e aí sim subir o `?v=`.

   **v5, 2026-09-09, e este subiu SEM o desenho mudar**, que é exceção à
   regra do parágrafo acima e por isso está escrito aqui. O dono comparou a
   aba do site com a do painel e viu ícones diferentes. Medido: os dois SVG
   são o MESMO desenho, unidade por unidade, e a diferença de 23 bytes entre
   os arquivos é só o `<title>` e o comentário. Ou seja, o que ele estava
   vendo era o ícone anterior a 28/08 guardado no índice do próprio
   navegador, exatamente o caso que o primeiro parágrafo descreve. Subir o
   número é o único jeito de alcançar quem já visitou.

   O custo é o do parágrafo do Google, e foi aceito de propósito: redescobrir
   o endereço uma vez vale menos que o dono continuar vendo a marca antiga na
   aba dele.

   **v7, 21/12/2026**: o desenho mudou de verdade. A identidade Colagem
   tropical pinta o símbolo em papel e manga sobre o azul-noite. */
const ICONES = {
  /* SÓ O SVG AQUI, e isto é a correção de 09/09/2026. O dono abriu o painel e
     o site lado a lado e viu o ícone do painel creme e âmbar e o do site todo
     preto. Medido: os dois SVG são o MESMO desenho, unidade por unidade.

     A causa era esta lista. O painel declara só o SVG, então a aba usa o SVG e
     ele troca de cor com o tema. O site declarava também os PNG com `sizes`, e
     o Chrome PREFERE o raster quando existe um no tamanho que ele quer. Os
     rasters eram tinta `#14110e` sobre transparente, e sobre uma barra de abas
     escura isso é um borrão preto.

     Os arquivos continuam existindo e continuam sendo achados: `/favicon.ico`
     é o caminho que todo navegador e todo rastreador pede sozinho quando nada
     mais serve, e ele agora sai creme e âmbar sobre o chão da marca, que se lê
     tanto no branco do resultado de busca quanto numa aba escura. O
     `apple-touch-icon` continua declarado porque o iOS não lê SVG. */
  icon: [{ url: "/favicon.svg?v=8", type: "image/svg+xml" }],
  apple: "/apple-touch-icon.png?v=8",
};

/**
 * Metadados de uma página em um idioma.
 *
 * O `alternates.languages` sai de `idiomasAlternativos`, gerado a partir da
 * mesma lista de idiomas em todas as rotas: `hreflang` só vale quando todas
 * as versões apontam umas para as outras, e um mapa escrito à mão em seis
 * arquivos diverge na primeira mudança.
 */
export function metadadosDe(locale: Locale, pagina: Pagina): Metadata {
  const t = getDicionario(locale);
  const ehHome = pagina === "home";

  return {
    metadataBase: new URL(siteUrl),
    title: ehHome ? t.meta.title : `${t.meta.privacyTitle} | ${siteName}`,
    description: ehHome ? t.meta.description : t.meta.privacyDescription,
    alternates: {
      canonical: caminho(locale, pagina),
      languages: idiomasAlternativos(pagina),
    },
    ...(ehHome
      ? {
          authors: [{ name: siteName }],
          creator: siteName,
          publisher: siteName,
          robots: {
            index: true,
            follow: true,
            googleBot: {
              index: true,
              follow: true,
              "max-image-preview": "large" as const,
              "max-snippet": -1,
              "max-video-preview": -1,
            },
          },
          openGraph: {
            title: siteName,
            description: t.meta.ogDescription,
            url: `${siteUrl}${caminho(locale, pagina)}`,
            siteName,
            locale: t.ogLocale,
            type: "website" as const,
          },
          twitter: {
            /* `summary_large_image`, e não `summary`.
               O cartão é 1200 por 630, ou seja, largo. `summary` desenha um
               selo QUADRADO ao lado do texto: o Satori entrega os 1200x630 e
               quem exibe recorta o meio, jogando fora as bordas onde moram a
               marca, no alto à esquerda, e a linha do rodapé.
               As páginas de política já saíam com `summary_large_image`, que
               é o padrão de quem tem imagem declarada e não escreve o campo:
               ou seja, a home era a única das seis com o cartão apertado, e
               ela é justamente a que o estúdio manda por WhatsApp. */
            card: "summary_large_image" as const,
            title: siteName,
            description: t.meta.ogDescription,
          },
        }
      : {}),
    icons: ICONES,
  };
}

/**
 * Metadados da página de endereço que não existe.
 *
 * Separada de `metadadosDe` porque ela declara o CONTRÁRIO das outras seis, e
 * misturar as duas num `if` a mais deixaria a página de erro dependendo de um
 * ramo que ninguém lê:
 *
 * - **`index: false`**, porque endereço que não existe não entra no índice. E
 *   `follow: true`, para o rastreador seguir o link da home e sair daqui em
 *   vez de tratar isto como beco.
 * - **sem `canonical` e sem `alternates`**, porque não há endereço oficial de
 *   uma página que não existe, e `hreflang` recíproco entre três páginas de
 *   erro seria o buscador anotando um conjunto de nada.
 *
 * Os ícones vêm da mesma constante das outras rotas: página de erro sem
 * favicon é a aba trocando de ícone no meio da visita.
 */
export function metadadosDeErro(locale: Locale): Metadata {
  const t = getDicionario(locale);

  return {
    metadataBase: new URL(siteUrl),
    title: `${t.erro.metaTitulo} | ${siteName}`,
    description: t.erro.metaDescricao,
    robots: { index: false, follow: true },
    icons: ICONES,
  };
}
