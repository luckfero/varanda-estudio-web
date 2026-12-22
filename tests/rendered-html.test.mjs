import assert from "node:assert/strict";
import test from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

const env = {
  ASSETS: {
    fetch: async () => new Response("Not found", { status: 404 }),
  },
};

const ctx = {
  waitUntil() {},
  passThroughOnException() {},
};

async function fetchRoute(pathname) {
  return worker.fetch(
    new Request(`https://varanda-estudio-web.test${pathname}`, {
      headers: { accept: "text/html" },
    }),
    env,
    ctx,
  );
}

async function htmlDe(pathname) {
  return (await fetchRoute(pathname)).text();
}

/* O domínio próprio. Enquanto o canonical apontava para o endereço do
   worker, o buscador tratava `.workers.dev` como a versão oficial do site. */
const SITE = "https://varandaestudioweb.com";

/**
 * Os seis endereços do site, com o que cada um deve declarar.
 *
 * O português mora na raiz porque é o endereço que o domínio já tinha
 * indexado; mover para `/pt` jogaria fora a autoridade acumulada.
 */
/* `lang` e `hreflang` não são a mesma coisa e divergem no espanhol: o
   atributo do `<html>` é `es` e a anotação para o buscador é `es-ES`.
   Tratá-los como um só campo foi o primeiro erro deste arquivo. */
const IDIOMAS = [
  { locale: "pt", lang: "pt-BR", hreflang: "pt-BR", home: "/", politica: "/privacidade", titulo: "Varanda Estúdio Web | Criação de sites profissionais", moeda: "R$", precos: ["1.000", "2.100", "3.800"], extras: ["R$ 390", "R$ 220", "R$ 320", "R$ 190"], reparo: true },
  { locale: "es", lang: "es", hreflang: "es-ES", home: "/es", politica: "/es/privacidad", titulo: "Varanda Estúdio Web | Diseño y desarrollo de webs profesionales", moeda: "€", precos: ["790", "1.590", "2.900"], extras: ["250 €", "150 €", "199 €", "59 €"], reparo: false },
  { locale: "en", lang: "en", hreflang: "en", home: "/en", politica: "/en/privacy", titulo: "Varanda Estúdio Web | Professional website design and development", moeda: "US$", precos: ["900", "1,850", "3,350"], extras: ["US$ 290", "US$ 170", "US$ 230", "US$ 69"], reparo: false },
];

/* A condição de pagamento decidida em 21/10/2026, como cada idioma a diz. */
const PAGAMENTO = {
  pt: "30% para iniciar e 70% na aprovação final",
  es: "30% para empezar y 70% en la aprobación final",
  en: "30% to start and 70% on final approval",
};

/* Por onde o dinheiro chega, como o contrato e as políticas dizem: no Brasil,
   Pix; fora dele, transferência. Boleto nunca foi processo do estúdio, que
   recebe como pessoa física, e saiu do português em 22/10/2026. */
const MEIO = {
  pt: /Por Pix\./,
  es: /Transferencia bancaria\./,
  en: /Bank transfer\./,
};

function headDe(html) {
  return html.slice(0, html.indexOf("</head>"));
}

function canonicalDe(html) {
  return headDe(html).match(/rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1] ?? null;
}

/* O payload do RSC repete os metadados como dado serializado no corpo da
   página: um `assert.match(html, ...)` passa mesmo com a tag ausente da
   head. Por isso recorta a head — e conta, porque duas `<title>` fazem o
   navegador usar a primeira, que costuma ser a do layout. */
function titulosDe(html) {
  return [...headDe(html).matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => m[1]);
}

function alternativosDe(html) {
  const mapa = {};
  for (const tag of headDe(html).matchAll(/<link[^>]*rel=["']alternate["'][^>]*>/gi)) {
    const hreflang = tag[0].match(/hreflang=["']([^"']+)["']/i)?.[1];
    const href = tag[0].match(/href=["']([^"']+)["']/i)?.[1];
    if (hreflang && href) mapa[hreflang] = href;
  }
  return mapa;
}

function assertSecurityHeaders(response) {
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(response.headers.get("permissions-policy"), "camera=(), geolocation=(), microphone=()");
  assert.equal(response.headers.get("strict-transport-security"), "max-age=31536000");
  /* A política de conteúdo vale desde 25/09/2026, e o site não pode voltar ao
     modo relatório por engano. Conferir as diretivas que carregam o peso:
     própria origem por padrão, o beacon da borda liberado (sem ele a
     analítica morre em silêncio) e nada de objeto nem moldura de fora. */
  const politica = response.headers.get("content-security-policy") ?? "";
  assert.match(politica, /default-src 'self'/);
  assert.match(politica, /script-src [^;]*https:\/\/static\.cloudflareinsights\.com/);
  assert.match(politica, /frame-ancestors 'none'/);
  assert.match(politica, /object-src 'none'/);
  assert.equal(response.headers.get("content-security-policy-report-only"), null);
}

for (const idioma of IDIOMAS) {
  test(`[${idioma.locale}] home responde com metadados e cabeçalhos de segurança`, async () => {
    const response = await fetchRoute(idioma.home);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
    assertSecurityHeaders(response);

    const titulos = titulosDe(html);
    assert.equal(titulos.length, 1, `a head deveria ter uma única <title>, tem ${titulos.length}`);
    assert.equal(titulos[0], idioma.titulo);
    assert.equal(canonicalDe(html), `${SITE}${idioma.home}`);
    assert.doesNotMatch(html, /codex-preview/i);
  });

  test(`[${idioma.locale}] o <html lang> acompanha o idioma da rota`, async () => {
    /* Três layouts raiz, um por grupo de rota, existem só por causa disto:
       é o que faz um leitor de tela trocar de voz. Um layout único não sabe
       qual rota está abaixo dele e serviria pt-BR para as três. */
    for (const rota of [idioma.home, idioma.politica]) {
      const html = await htmlDe(rota);
      const lang = html.match(/<html[^>]*\slang=["']([^"']+)["']/i)?.[1];
      assert.equal(lang, idioma.lang, `${rota} declarou lang="${lang}"`);
    }
  });

  test(`[${idioma.locale}] hreflang é recíproco e inclui x-default`, async () => {
    /* O buscador só honra a anotação quando todas as versões apontam umas
       para as outras **e cada uma se inclui na lista**. Faltando um lado,
       ele descarta o conjunto inteiro em silêncio — é o tipo de defeito que
       nunca aparece em revisão visual. */
    for (const pagina of ["home", "politica"]) {
      const mapa = alternativosDe(await htmlDe(idioma[pagina]));
      for (const outro of IDIOMAS) {
        assert.equal(mapa[outro.hreflang], `${SITE}${outro[pagina]}`, `${idioma[pagina]} não aponta para ${outro.hreflang}`);
      }
      assert.equal(mapa["x-default"], `${SITE}${IDIOMAS[0][pagina]}`, `${idioma[pagina]} sem x-default para a raiz`);
    }
  });

  test(`[${idioma.locale}] a tabela publicada é a tabela decidida, na moeda certa`, async () => {
    const html = await htmlDe(idioma.home);

    /* Preço é a informação do site que custa mais caro quando erra. São três
       tabelas independentes — euro e dólar não são conversão do real, estão
       ancorados em pesquisa de cada mercado —, então errar uma não deixa
       rastro nas outras. */
    for (const valor of idioma.precos) {
      assert.match(html, new RegExp(`>${valor.replace(".", "\\.")}<`), `${idioma.locale}: valor ${valor} sumiu da home`);
    }
    assert.ok(html.includes(idioma.moeda), `${idioma.locale}: moeda ${idioma.moeda} ausente`);
    for (const valor of idioma.extras) {
      assert.ok(html.includes(`>${valor}<`), `${idioma.locale}: preço de extra ${valor} sumiu da home`);
    }
  });

  test(`[${idioma.locale}] o pagamento anunciado é 30% para iniciar e 70% na aprovação final`, async () => {
    /* Decisão do Lucca em 21/10/2026: a entrada desce de 50% para 30% e o
       resto, 70%, vem na aprovação final, com o site pronto e antes de
       publicar. Vale para os três pacotes e nos três idiomas. A condição mora
       num parágrafo só (`investimento.pagamento`), abaixo dos três pacotes,
       e é ele que se recorta: frase de pagamento é o que o cliente cobra
       depois, então errar um idioma só não pode passar. */
    const html = await htmlDe(idioma.home);
    const paragrafos = [...html.matchAll(/<p class="pagamento"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    assert.equal(paragrafos.length, 1, `${idioma.locale}: esperava um parágrafo de pagamento, achei ${paragrafos.length}`);
    assert.ok(
      paragrafos[0].includes(PAGAMENTO[idioma.locale]),
      `${idioma.locale}: a condição publicada não é a decidida. Saiu: "${paragrafos[0].slice(0, 120)}"`,
    );
    assert.match(paragrafos[0], MEIO[idioma.locale], `${idioma.locale}: o meio de pagamento não é o do contrato`);
    assert.doesNotMatch(paragrafos[0], /boleto/i, `${idioma.locale}: o site promete boleto, que o estúdio não emite`);

    /* E a condição antiga não pode sobrar em canto nenhum do texto visível.
       Tira script e marcação antes, como no teste da manutenção. */
    const visivel = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(visivel, /\b50\s?%/, `${idioma.locale}: sobrou um 50% no texto da home`);
  });

  test(`[${idioma.locale}] a barra do pagamento diz o mesmo que a frase`, async () => {
    /* Desde 22/12/2026 a ficha de condições desenha a divisão do pagamento em
       duas barras. Elas são enfeite da frase (aria-hidden), então não podem
       dizer outra coisa: os dois números, na ordem, são os da condição
       decidida, e a proporção da barra é a do número escrito nela. */
    const html = await htmlDe(idioma.home);
    const barras = [...html.matchAll(/<span class="parcela" style="--p: (\d+)"><span class="parcela-barra"><b>(\d+)%<\/b>/g)]
      .map((m) => [Number(m[1]), Number(m[2])]);
    const decididos = PAGAMENTO[idioma.locale].match(/\d+/g).map(Number);
    assert.deepEqual(barras, decididos.map((n) => [n, n]), `${idioma.locale}: a barra do pagamento não bate com a condição`);
  });

  test(`[${idioma.locale}] a abertura roda em toda carga da home`, async () => {
    /* Pedido do Lucca em 22/12/2026: a animação do logo sempre que o site
       recarregar. Até então o script da head só a punha na primeira visita da
       sessão (sessionStorage) e nunca com âncora nem com movimento reduzido. */
    const html = await htmlDe(idioma.home);
    const head = html.slice(0, html.indexOf("</head>"));
    const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((c) => c.includes("abrindo"));
    assert.ok(script, `${idioma.locale}: o script da abertura sumiu`);
    assert.match(script, /^\(function\(\)\{var d=document\.documentElement;d\.classList\.add\('abrindo'\)/, `${idioma.locale}: a abertura voltou a depender de condição`);
    assert.doesNotMatch(script, /sessionStorage|location\.hash/, `${idioma.locale}: a abertura voltou a ser uma vez por sessão ou a pular com âncora`);
    assert.ok(head.length > 0);
  });

  test(`[${idioma.locale}] a manutenção mensal não volta ao site`, async () => {
    /* Decisão de 13/09/2026: o estúdio vende o site e, depois dele, só
       alteração paga pelo tempo. Plano mensal anunciado seria promessa que a casa decidiu
       não fazer. Confere-se o texto VISÍVEL: tira script e marcação antes. */
    const html = await htmlDe(idioma.home);
    const visivel = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(visivel, /manuten[çc][ãa]o|mantenimiento|maintenance/i, `${idioma.locale}: manutenção voltou ao texto da home`);
    assert.doesNotMatch(visivel, /plano mensal|plan mensual|monthly plan|\/m[êe]s\b|\/month\b/i, `${idioma.locale}: plano mensal voltou à home`);
    assert.doesNotMatch(html, /titulo-manutencao/, `${idioma.locale}: a seção de manutenção voltou`);
    /* A condição de abertura "os cinco primeiros" também saiu, no mesmo dia: os
       valores dela viraram a tabela em real, e anunciar uma oferta que não
       existe mais seria o site prometendo o que a casa não cobra. */
    assert.doesNotMatch(visivel, /cinco primeiros|condição de abertura|condición de apertura|opening offer/i, `${idioma.locale}: a condição de abertura voltou`);
  });

  test(`[${idioma.locale}] os extras saem do dicionário, na ordem dele, e o Reparo só em português`, async () => {
    /* REESCRITO EM 21/12/2026, com a home da identidade Colagem tropical. Os
       extras deixaram de ser cards com ilustração e viraram uma lista de
       recorte (`extras-lista`), e o Reparo virou um bloco próprio ao lado.
       O que o teste cobra continua o mesmo: os cinco serviços na ordem do
       dicionário, cada um com o preço dele dentro do MESMO item, e o Reparo
       só onde ele existe (português). A versão com cards está no ramo
       `identidade-agosto-2026`. */
    const html = await htmlDe(idioma.home);
    const t = (await import(new URL(`../app/i18n/${idioma.locale}.ts`, import.meta.url).href)).default;
    const listas = [...html.matchAll(/<ul class="extras-lista">([\s\S]*?)<\/ul>/g)].map((m) => m[1]);
    assert.equal(listas.length, 1, `${idioma.locale}: esperava uma lista de extras, achei ${listas.length}`);
    const itens = listas[0].split("<li>").slice(1);
    assert.deepEqual(
      itens.map((item) => item.match(/<strong>([\s\S]*?)<\/strong>/)?.[1]),
      t.extras.lista.map((x) => x.name.replace(/&/g, "&amp;")),
      `${idioma.locale}: extras fora da ordem do dicionário`,
    );
    itens.forEach((item, n) => {
      assert.ok(item.includes(t.extras.lista[n].valor), `${idioma.locale}: o preço de ${t.extras.lista[n].name} não está no item dele`);
    });
    const reparos = (html.match(/<article class="reparo"/g) ?? []).length;
    assert.equal(reparos, idioma.reparo ? 1 : 0, `${idioma.locale}: Reparo ${idioma.reparo ? "sumiu" : "apareceu fora do português"}`);
    if (idioma.reparo) {
      const bloco = html.slice(html.indexOf('<article class="reparo"'), html.indexOf("</article>", html.indexOf('<article class="reparo"')));
      assert.ok(bloco.includes(t.extras.reparo.preco), `${idioma.locale}: o Reparo saiu sem o preço`);
      assert.match(bloco, /href="#formulario"/, `${idioma.locale}: o Reparo não leva ao formulário`);
    }
  });

  test(`[${idioma.locale}] fala como estúdio: nenhum nome de pessoa na home`, async () => {
    const html = await htmlDe(idioma.home);

    /* Decisão comercial de 2026-08-10: o site se apresenta só como Varanda
       Estúdio Web. Isto é teste e não revisão porque o nome tinha voltado
       por quatro caminhos diferentes — assinatura da seção "sobre",
       `authors` nos metadados, `founder` no JSON-LD — e o endereço de e-mail
       o exibia em texto grande na seção de contato sem parecer um nome.

       O quinto caminho foi este teste que encontrou, na tradução: passar o
       dicionário inteiro como propriedade de um componente cliente serializa
       **todas** as chaves no payload, inclusive o texto da política. O nome
       ficava invisível na tela e presente no fonte das três home. A correção
       foi passar fatias; este teste é o que impede a volta. */
    assert.doesNotMatch(html, /Lucca Oliveira/i, `${idioma.locale}: nome da pessoa voltou à home`);
    assert.doesNotMatch(html, /luccaassoc/i, `${idioma.locale}: o e-mail pessoal voltou à home`);

    /* Conhecido e ainda aberto: as três URLs do portfólio apontam para
       o `*.workers.dev` da conta, que carrega um nome e ainda parece
       endereço de teste. Só sai com domínio próprio para os conceituais —
       por isso a asserção acima é pelo nome completo, não por "lucca". */
  });

  test(`[${idioma.locale}] a política mantém a identificação exigida por lei`, async () => {
    const response = await fetchRoute(idioma.politica);
    const html = await response.text();

    assert.equal(response.status, 200);
    assertSecurityHeaders(response);
    assert.equal(canonicalDe(html), `${SITE}${idioma.politica}`);

    /* O contraponto do teste acima. A LGPD e o RGPD exigem identificar quem
       controla os dados; se alguém "limpar" o nome daqui junto com o resto
       do site, as três páginas ficam ilegais em silêncio. */
    assert.match(html, /Lucca Oliveira/i, `${idioma.locale}: identificação do controlador sumiu`);
    assert.match(html, /luccaassoc@gmail\.com/i, `${idioma.locale}: sem canal para pedido de titular`);
  });

  test(`[${idioma.locale}] o seletor de idioma leva aos outros dois`, async () => {
    const html = await htmlDe(idioma.home);
    for (const outro of IDIOMAS.filter((o) => o.locale !== idioma.locale)) {
      assert.match(
        html,
        new RegExp(`href=["']${outro.home.replace("/", "\\/")}["']`),
        `${idioma.locale}: sem link para ${outro.locale}`,
      );
    }
  });
}

test("nenhum endereço de worker sobra nos metadados", async () => {
  for (const idioma of IDIOMAS) {
    for (const rota of [idioma.home, idioma.politica]) {
      assert.doesNotMatch(headDe(await htmlDe(rota)), /workers\.dev/i, `${rota} ainda cita workers.dev na head`);
    }
  }
});

test("o conteúdo não depende do JavaScript para aparecer", async () => {
  /* REESCRITO EM 21/12/2026. A home da identidade Colagem tem folha própria,
     servida de `public/home/colagem.css`, e o que nasce escondido nela só
     pode nascer escondido atrás de uma classe que o JavaScript põe: `cena`
     (o filme da rolagem, posta pelo home.js) ou `tem-js` sem `pronto` (a
     abertura, que a trava de 4 s de `app/home/home.tsx` destrava mesmo se o
     script cair). Fora delas, só peça decorativa que o próprio JS cria ou
     que é `aria-hidden` (a abertura, o fantasma das palavras, a pílula). Era
     o defeito de agosto: 109 de 113 elementos sumiam sem JavaScript. */
  const html = await htmlDe("/");
  assert.match(html, /data-intro/, "a home deveria ter elementos de entrada");
  const DECORATIVOS = [".p-b", ".topo::before", ".ab-luz", ".ab-simbolo > *", ".ab-nome", ".ab-folha", ".sobre-pilula"];
  const css = (await readFile(new URL("../public/home/colagem.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  let escondidos = 0;
  for (const trecho of css.matchAll(/([^{}]*)\{([^}]*opacity:\s*0(?:[;}\s])[^}]*)\}/g)) {
    const seletores = trecho[1].trim();
    if (seletores.startsWith("@keyframes") || /^(from|to|\d+%)$/.test(seletores)) continue;
    escondidos++;
    for (const seletor of seletores.split(",").map((x) => x.trim())) {
      // (html.cena.retrato e html.cena:not(.retrato): o filme em pé e o deitado, desde 22/12/2026)
      const travado = /^html\.cena[ .:]/.test(seletor) || seletor.startsWith("html.tem-js:not(.pronto) ");
      assert.ok(travado || DECORATIVOS.includes(seletor), `estado escondido sem trava do JS em "${seletor.slice(0, 90)}"`);
    }
  }
  assert.ok(escondidos > 0, "nenhum estado escondido achado: o teste parou de ler a folha");
  /* E a trava existe: a home põe `pronto` sozinha depois de 4 s. */
  assert.match(html, /classList\.add\('pronto'\)/, "a home perdeu a trava que mostra a página se o script falhar");

  /* As folhas do build seguem a regra antiga do `data-reveal`. */
  const dir = new URL("../dist/client/assets/", import.meta.url);
  for (const folha of (await readdir(dir)).filter((f) => f.endsWith(".css"))) {
    const texto = await readFile(new URL(folha, dir), "utf8");
    for (const trecho of texto.matchAll(/([^{}]*)\{([^}]*opacity:\s*0[;}][^}]*)\}/g)) {
      if (!trecho[1].includes("[data-reveal]")) continue;
      assert.ok(trecho[1].includes(".reveal-ready"), `estado escondido sem trava do JS em "${trecho[1].trim().slice(0, 90)}"`);
    }
  }
});

test("o filme da rolagem também roda no celular e no tablet em pé", async () => {
  /* Pedido de 22/12/2026: "precisamos fazer com que as animações e tudo que
     aparece no pc tambem apareça no celular e tablet". A tela em pé com 540 px
     ou mais de altura ganha o modo `retrato` (html.cena.retrato), com o mesmo
     filme; a tela deitada pequena e o movimento reduzido ficam empilhados. */
  const js = await readFile(new URL("../public/home/home.js", import.meta.url), "utf8");
  assert.match(js, /cena: '\(min-width: 1024px\) and \(min-height: 560px\) and \(min-aspect-ratio: [^']*prefers-reduced-motion: no-preference\)'/, "o filme deitado deveria pedir tela larga, alta e deitada");
  assert.match(js, /retrato: '\(max-aspect-ratio: 1\/1\) and [^']*\(min-height: 540px\) and \(prefers-reduced-motion: no-preference\)'/, "faltou o modo em pé");
  assert.match(js, /c\.reduzido \? 'reduzido' : c\.cena \? 'cena' : c\.retrato \? 'retrato' : 'pequeno'/, "o movimento reduzido precisa vencer os outros modos");
  assert.match(js, /if \(modo === 'retrato'\) doc\.classList\.add\('retrato'\)/, "o modo em pé não marca a página");
  assert.match(js, /if \(filme\) limpar\.push\(montarFilme\(\)\)/, "o filme não monta em pé");
  assert.match(js, /if \(filme\) \{ montarCobre\(\); montarLeque\(\); \}/, "a cobertura e o leque não montam em pé");
  assert.match(js, /doc\.classList\.remove\('cena', 'retrato'\)/, "ao girar o aparelho as duas classes precisam sair");
  const css = (await readFile(new URL("../public/home/colagem.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const peca of [".inicio-quadro", ".inicio-arte", ".olhar .frase", ".cartas", ".carta-fechada", ".etapa", ".trilho-cheio"]) {
    assert.ok(css.includes("html.cena.retrato " + peca), `falta a montagem em pé de ${peca}`);
  }
  /* o quadro 16:9 da primeira tela deitada não pode valer em pé */
  assert.doesNotMatch(css, /^html\.cena \.(inicio-quadro|cartaz|rolar|janela-alvo|h-)/m, "regra da primeira tela deitada vazando para a tela em pé");
});

test("o último recorte do portfólio vira o azulejo 01 e o título cabe numa linha", async () => {
  /* Pedidos de 22/12/2026. "o ultimo card do brasa apenas desaparece no nada
     e depois surge o azulejo, faça o card do brasa virar o azulejo, sempre
     devemos dar continuidade para as animações o elemento anterior deve
     sempre se tornar o elemento posterior": o recorte corta até um quadrado
     com a cara do azulejo e o azulejo de verdade só aparece embaixo dele, na
     troca. E "faça em uma linha só", do título do portfólio. */
  const html = await htmlDe("/");
  assert.equal((html.match(/class="carta-vira az az-arco"/g) || []).length, 1, "só o último recorte tem a cara de azulejo");
  const js = await readFile(new URL("../public/home/home.js", import.meta.url), "utf8");
  assert.match(js, /\.fromTo\(cartas\[2\], \{ clipPath:/, "o último recorte não corta até o quadrado");
  assert.match(js, /\.fromTo\(vira, \{ opacity: 0 \}, \{ opacity: 1/, "o recorte não ganha a cara de azulejo");
  assert.match(js, /\.fromTo\(marcos\[0\], \{ opacity: 0 \}, \{ opacity: 1, duration: 0\.01 \}, TROCA - 0\.02\)/, "o azulejo 01 precisa acender embaixo do recorte, sem pular de tamanho");
  assert.match(js, /\.to\(cartas\[2\], \{ opacity: 0, duration: 0\.01 \}, TROCA\)/, "o recorte só sai na troca");
  assert.doesNotMatch(js, /marcos\[0\], \{ scale: 1\.8/, "voltou o azulejo surgindo do nada");
  const css = (await readFile(new URL("../public/home/colagem.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(css, /\.portfolio-topo \.titulo \{[^}]*white-space: nowrap/, "o título do portfólio voltou a quebrar");
  assert.match(css, /html\.cena \.portfolio-topo \.titulo \{ grid-column: 1 \/ -1;[^}]*100cqi/, "na tela grande o título precisa da largura toda");
  assert.match(css, /html\.cena\.retrato \.portfolio-topo \.titulo \{[^}]*100cqi/, "em pé o título precisa caber na largura");
  /* "apenas diminua o titulo do site para colocar em uma linha só": o nome de
     cada trabalho no recorte aberto também numa linha, do mesmo tamanho */
  assert.match(css, /\.carta-nome \{[^}]*font-size: min\(clamp\(44px, 6\.4vw, 124px\), calc\(100cqi \/ 9\)\)[^}]*white-space: nowrap/, "o nome do trabalho voltou a quebrar");
  assert.match(css, /html\.cena \.carta-nome \{ font-size: min\([^}]*calc\(100cqi \/ 9\)\)/, "na tela grande o nome do trabalho precisa caber");
});

test("a primeira tela tem o cartaz, o texto, a colagem e o aviso de rolar, sem botão", async () => {
  /* Pedidos de 22/12/2026. O retângulo com o texto chegou a sair inteiro e
     voltou no mesmo dia: "volta para como estava, mas remova o botao de conte
     sobre seu projeto. remova tambem o sao paulo brasil e atendimento remoto e
     mantenha esse role que voce fez, alem disso na nav bar, pode remover o
     portfolio, processo, investimento e sobre". No celular segue valendo
     "quero apenas o titulo do site como esta e o desenho da home". */
  const palavra = { pt: "Role", es: "Desliza", en: "Scroll" };
  for (const idioma of IDIOMAS) {
    const html = await htmlDe(idioma.home);
    const inicio = html.slice(html.indexOf('id="inicio"'), html.indexOf('id="olhar"'));
    assert.ok(inicio.length > 1000, `${idioma.locale}: não achei a primeira tela`);
    assert.equal((inicio.match(/class="lead"/g) || []).length, 1, `${idioma.locale}: falta o texto da primeira tela`);
    assert.doesNotMatch(inicio, /class="botao|inicio-(pe|local)|href="#contato"/, `${idioma.locale}: a primeira tela voltou a ter o botão ou a linha de local`);
    const topo = html.slice(html.indexOf('<header class="topo"'), html.indexOf("</header>"));
    assert.ok(topo.length > 300, `${idioma.locale}: não achei o topo`);
    assert.doesNotMatch(topo, /<nav|href="#(portfolio|processo|investimento|sobre)"/, `${idioma.locale}: os links das seções voltaram ao topo`);
    assert.match(topo, /href="#contato"/, `${idioma.locale}: o topo perdeu o botão de contato`);
    const avisos = inicio.match(/<a class="rolar-link" href="#olhar"[^>]*>[\s\S]*?<\/a>/g) || [];
    assert.equal(avisos.length, 1, `${idioma.locale}: falta o aviso de rolar`);
    assert.ok(avisos[0].includes(`<span class="rolar-texto">${palavra[idioma.locale]}</span>`), `${idioma.locale}: o aviso não diz para rolar`);
    assert.match(avisos[0], /<span class="so-leitor"> [^<]{8,}<\/span>/, `${idioma.locale}: o link do aviso precisa dizer para onde vai`);
    assert.match(avisos[0], /<span class="rolar-sol" aria-hidden="true"><svg class="rolar-seta"/, `${idioma.locale}: falta a seta`);
  }
  const css = (await readFile(new URL("../public/home/colagem.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(css, /\.inicio-(pe|local)\b|\.topo nav/, "sobrou regra do que saiu");
  assert.match(css, /@media \(max-width: 719\.98px\)[^{]*\{\s*\.inicio \{ --pe: 0px; \}\s*\.inicio-baixo \{ display: none; \}/, "no celular a primeira tela é só o cartaz e a colagem");
  assert.doesNotMatch(css, /\.rolar(-link)?\b[^{}]*\{[^}]*display: none/, "o aviso de rolar vale para todos os tamanhos");
  assert.match(css, /\.rolar-seta \{[^}]*animation: rolar-desce [^}]*infinite/, "a seta parou de se mover");
  const calmo = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(calmo, /\.rolar-seta \{ animation: rolar-pulsa/, "com movimento reduzido a seta só muda de opacidade");
  assert.match(css, /@keyframes rolar-pulsa \{ from \{ opacity: 1; \} to \{ opacity: \.\d+; \} \}/, "o pulso do movimento reduzido não pode deslocar nada");
  /* "diminua um pouco esse gap": cartaz e colagem com um vão curto entre eles */
  assert.match(css, /html\.cena\.retrato \.inicio-arte \{[^}]*margin-top: var\(--vao\)/, "em pé a colagem se afastou do cartaz");
  const js = await readFile(new URL("../public/home/home.js", import.meta.url), "utf8");
  assert.match(js, /\.to\(rolar, \{ opacity: 0/, "o aviso precisa sair quando a rolagem começa");
  /* achados da revisão de 22/12/2026 */
  assert.match(js, /if \(history\.replaceState && !a\.classList\.contains\('rolar-link'\)\)/, "o aviso gravou a âncora e a recarga pularia a primeira tela");
  assert.match(js, /\[inicio, 0, 0\.15\]/, "o aviso continua clicável depois de sumir");
  assert.match(js, /if \(voltou\) return;/, "voltar de outra aba depois de tocar no aviso joga a página para o topo");
  assert.match(js, /window\.removeEventListener\('focus', aoVoltar\)/, "ao trocar de modo o ouvinte do foco fica preso");
  assert.match(js, /m === inicio \? 0\.15 : 0\.3/, "o Tab põe o foco no aviso já invisível");
  assert.match(css, /@media \(min-aspect-ratio: 1001\/1000\) \{\s*\.inicio \{/, "na janela quadrada a pilha deitada vaza para o filme em pé");
  assert.match(css, /html\.cena:not\(\.retrato\) \.rolar \{ bottom: calc\(100vh - 100svh \+/, "no tablet deitado a barra do navegador cobre o aviso");
});

test("a home publica dados estruturados válidos e sem dado inventado", async () => {
  for (const idioma of IDIOMAS) {
    const html = await htmlDe(idioma.home);

    const bloco = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
    assert.ok(bloco, `${idioma.locale}: nenhum bloco JSON-LD na página`);

    /* Se o JSON estiver malformado o Google descarta tudo em silêncio, então
       o teste precisa fazer o parse, não só procurar a string. */
    const dados = JSON.parse(bloco[1]);
    assert.equal(dados["@context"], "https://schema.org");
    assert.equal(dados["@type"], "ProfessionalService");
    assert.equal(dados.name, "Varanda Estúdio Web");
    assert.equal(dados.url, SITE);
    assert.equal(dados.inLanguage, idioma.hreflang);
    assert.ok(Array.isArray(dados.serviceType) && dados.serviceType.length > 0);
    assert.equal(dados.hasOfferCatalog.itemListElement.length, 3);

    /* O protocolo proíbe inventar dado comercial. Estes campos só poderiam
       ser preenchidos com número que ninguém confirmou. */
    for (const campo of ["aggregateRating", "review", "priceRange", "foundingDate", "address", "taxID", "founder"]) {
      assert.equal(dados[campo], undefined, `${idioma.locale}: ${campo} não pode ser inventado`);
    }
  }
});

test("HTTP puro não entrega página: redireciona para HTTPS", async () => {
  const wUrl = new URL("../dist/server/index.js", import.meta.url);
  wUrl.searchParams.set("test", `${process.pid}-${Date.now()}-tls`);
  const { default: w } = await import(wUrl.href);

  const pedir = (endereco, cabecalhos = {}) =>
    w.fetch(
      new Request(endereco, { headers: { accept: "text/html", ...cabecalhos } }),
      { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
      { waitUntil() {}, passThroughOnException() {} },
    );

  /* Visitante em texto aberto: 301 para o mesmo caminho em HTTPS. */
  const aberto = await pedir("http://varanda-estudio-web.test/es/privacidad?x=1");
  assert.equal(aberto.status, 301);
  assert.equal(aberto.headers.get("location"), "https://varanda-estudio-web.test/es/privacidad?x=1");
  /* O redirecionamento também é rota (regra 9.22): sai com o mesmo conjunto
     de cabeçalhos das páginas. Na produção quem responde HTTP puro hoje é o
     "Always Use HTTPS" da borda (regra 9.5); este é o código que vale se ele
     for desligado. */
  assertSecurityHeaders(aberto);

  /* A borda da Cloudflare entrega o esquema original no CF-Visitor. Ele
     manda mais que o endereço: numa borda que já terminou o TLS, a URL
     chega como https mesmo quando o visitante veio de http. */
  const viaBorda = await pedir("https://varanda-estudio-web.test/en", { "CF-Visitor": '{"scheme":"http"}' });
  assert.equal(viaBorda.status, 301, "CF-Visitor http deve redirecionar mesmo com URL https");

  /* E o contrário: quem já está em HTTPS **não** pode ser redirecionado,
     senão o destino vira http de novo e o site entra em laço infinito. */
  const seguro = await pedir("https://varanda-estudio-web.test/", { "CF-Visitor": '{"scheme":"https"}' });
  assert.notEqual(seguro.status, 301, "requisição já segura não pode redirecionar");

  /* localhost fica de fora: é onde rodam o dev e estes testes. */
  const local = await pedir("http://localhost/privacidade");
  assert.notEqual(local.status, 301, "localhost não pode redirecionar");
});

/**
 * O `www`, que passa a existir no DNS com a rota `custom_domain` de 21/10/2026.
 *
 * Até ali o 301 morava no worker sem ninguém chegar nele, e por isso nunca
 * tinha sido medido: saía sem nenhum cabeçalho de segurança (regra 9.22: o
 * redirecionamento também é rota) e, vindo de `http://www`, dava dois saltos,
 * primeiro para `https://www` e só depois para o apex.
 */
test("www vai para o domínio sem www num salto só, com os cabeçalhos de segurança", async () => {
  const pedir = (endereco, cabecalhos = {}) =>
    worker.fetch(new Request(endereco, { headers: { accept: "text/html", ...cabecalhos } }), env, ctx);

  for (const [origem, destino, cabecalhos] of [
    ["https://www.varandaestudioweb.com/", `${SITE}/`],
    ["https://www.varandaestudioweb.com/en/privacy?x=1", `${SITE}/en/privacy?x=1`],
    /* Visitante em texto aberto no www: direto para o apex em HTTPS. */
    ["http://www.varandaestudioweb.com/es", `${SITE}/es`],
    /* A borda que já terminou o TLS: a URL chega https e o CF-Visitor diz http. */
    ["https://www.varandaestudioweb.com/privacidade", `${SITE}/privacidade`, { "CF-Visitor": '{"scheme":"http"}' }],
  ]) {
    const resposta = await pedir(origem, cabecalhos);
    assert.equal(resposta.status, 301, `${origem}: esperava 301`);
    assert.equal(resposta.headers.get("location"), destino, `${origem}: destino errado`);
    assertSecurityHeaders(resposta);
  }

  /* E o apex não pode cair no mesmo desvio: seria laço. */
  const apex = await pedir(`${SITE}/`, { "CF-Visitor": '{"scheme":"https"}' });
  assert.equal(apex.status, 200, "o apex em HTTPS deixou de responder 200");
});

/* Um leitor de JSONC que respeita texto entre aspas: tirar `//` por expressão
   regular solta comeria um "https://" que um dia entre no arquivo. */
function semComentariosJsonc(texto) {
  let saida = "";
  let emTexto = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (emTexto) {
      saida += c;
      if (c === "\\") saida += texto[++i];
      else if (c === '"') emTexto = false;
    } else if (c === '"') {
      emTexto = true;
      saida += c;
    } else if (c === "/" && texto[i + 1] === "/") {
      while (i < texto.length && texto[i] !== "\n") i++;
      saida += "\n";
    } else if (c === "/" && texto[i + 1] === "*") {
      i = texto.indexOf("*/", i + 2) + 1;
    } else {
      saida += c;
    }
  }
  return saida;
}

test("o wrangler.jsonc publica o apex e o www como domínio próprio, e só eles", async () => {
  /* Sem a rota do `www`, o registro não existe no DNS e o 301 do worker não é
     alcançado por ninguém (era assim até 21/10/2026: curl saía com erro 6).
     `custom_domain: true` é o que faz o wrangler criar o registro e o
     certificado no deploy (regra 9.11); sem ele vira rota comum, que exige DNS
     à mão. E `workers_dev` continua desligado: o endereço antigo carrega o
     nome da conta. */
  const config = JSON.parse(semComentariosJsonc(await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8")));
  const rotas = (config.routes ?? []).map((r) => `${r.pattern}|${r.custom_domain === true}`).sort();
  assert.deepEqual(rotas, ["varandaestudioweb.com|true", "www.varandaestudioweb.com|true"]);
  assert.equal(config.workers_dev, false);
});

test("a head declara SÓ o SVG, e os quatro arquivos existem e são válidos", async () => {
  /* Em 2026-08-14 o resultado de busca do Google ainda mostrava o "V" verde
     antigo. O SVG publicado estava certo, válido e em 200: o que faltava era
     formato alternativo, e `/favicon.ico` respondia 404 — que é o endereço
     que o rastreador tenta sozinho quando não usa o que foi declarado.

     A causa maior era outra (o Google não tinha voltado, e o título exibido
     era anterior a 10/08), mas declarar só um formato era o risco que dava
     para eliminar de graça.

     **A head é recortada de propósito.** O payload repete metadado no corpo
     da página, e asserção sobre o documento inteiro já passou aqui com a tag
     ausente.

     EM 09/09/2026 ESTE TESTE INVERTEU, e o motivo é o oposto do de cima. O
     dono viu a aba do painel creme e âmbar e a do site TODA PRETA. Os dois SVG
     são o mesmo desenho; quem estragava era esta declaração. O painel declara
     só o SVG, então a aba usa o SVG e ele troca de cor com o tema; o site
     declarava também os PNG com `sizes`, e o Chrome PREFERE o raster quando
     existe um no tamanho pedido. Os rasters eram tinta escura sobre
     transparente: um borrão preto em barra de abas escura.

     Agora a head declara SÓ o SVG (mais o apple-touch, que o iOS exige porque
     não lê SVG), e este teste cobra isso. Os arquivos raster continuam
     existindo e continuam conferidos por bytes abaixo: `/favicon.ico` é o
     caminho que todo rastreador pede sozinho, e eles agora saem creme e âmbar
     sobre o chão da marca, legíveis no branco da busca e numa aba escura. */
  const head = headDe(await htmlDe("/"));

  const tagsDeIcone = [...head.matchAll(/<link\b[^>]*>/gi)]
    .map(([tag]) => tag)
    .filter((tag) => /rel=["'][^"']*icon/i.test(tag));

  const hrefs = tagsDeIcone.map((tag) => tag.match(/href=["']([^"']+)["']/i)?.[1] ?? "");

  for (const esperado of ["/favicon.svg", "/apple-touch-icon.png"]) {
    assert.ok(
      hrefs.some((href) => href.includes(esperado)),
      `${esperado} não está declarado na head (declarados: ${hrefs.join(", ") || "nenhum"})`,
    );
  }

  /* E o que NÃO pode estar declarado, que é a metade que conserta o defeito:
     raster no `rel="icon"` faz o Chrome preferir o raster à aba adaptativa. */
  for (const proibido of ["/favicon-96.png", "/favicon-48.png", "/favicon.ico"]) {
    assert.ok(
      !hrefs.some((href) => href.includes(proibido)),
      `${proibido} voltou a ser declarado em rel="icon": a aba deixa de usar o SVG`,
    );
  }

  /* Declarar `sizes="96x96"` num arquivo que não tem 96px é pior que não
     declarar: o buscador confia no atributo. Ler o IHDR do PNG é a única
     forma de conferir sem dependência — largura e altura são dois inteiros
     de 32 bits logo depois da assinatura e do cabeçalho do bloco. */
  const publicDir = new URL("../public/", import.meta.url);

  for (const [arquivo, lado] of [
    ["favicon-96.png", 96],
    ["favicon-48.png", 48],
    ["apple-touch-icon.png", 180],
  ]) {
    const bytes = await readFile(new URL(arquivo, publicDir));
    assert.equal(bytes.subarray(12, 16).toString("ascii"), "IHDR", `${arquivo} não é um PNG`);
    assert.equal(bytes.readUInt32BE(16), lado, `${arquivo} não tem ${lado}px de largura`);
    assert.equal(bytes.readUInt32BE(20), lado, `${arquivo} não tem ${lado}px de altura`);
  }

  const ico = await readFile(new URL("favicon.ico", publicDir));
  /* Cabeçalho ICO: dois bytes zerados, tipo 1, e a contagem de imagens. */
  assert.equal(ico.readUInt16LE(0), 0, "favicon.ico não começa com o cabeçalho ICO");
  assert.equal(ico.readUInt16LE(2), 1, "favicon.ico não se declara como ícone");
  assert.ok(ico.readUInt16LE(4) >= 1, "favicon.ico não contém nenhuma imagem");
});

test("todo SVG do projeto é XML válido", async () => {
  /* Um favicon com XML inválido não avisa: o navegador não faz o parse, não
     renderiza nada, e mantém o ícone anterior. Parece cache e não é.

     Aconteceu aqui: um comentário trazia o nome de uma variável CSS, e
     comentário XML **não pode conter dois hifens seguidos**. O arquivo foi
     publicado, o md5 do que o servidor entregava batia com o do repositório,
     e mesmo assim o ícone não aparecia. Comparar bytes prova que o arquivo
     chegou, não que ele é válido.

     `DOMParser` não existe no Node, então a validação é por regex sobre as
     armadilhas conhecidas de XML, mais uma checagem de tags balanceadas. */
  const { readdir, readFile } = await import("node:fs/promises");
  const dir = new URL("../public/", import.meta.url);

  async function svgsDe(caminho, prefixo = "") {
    const saida = [];
    for (const item of await readdir(caminho, { withFileTypes: true })) {
      const nome = prefixo + item.name;
      if (item.isDirectory()) saida.push(...await svgsDe(new URL(item.name + "/", caminho), nome + "/"));
      else if (item.name.endsWith(".svg")) saida.push([nome, new URL(item.name, caminho)]);
    }
    return saida;
  }

  /* Os mestres das ilustrações dos extras também são SVG escritos à mão, e o
     gerador os converte em JSX. XML inválido ali não quebra o site, mas
     quebra o arquivo que se abre para corrigir o desenho. */
  const arte = await svgsDe(new URL("../assets/extras-arte/", import.meta.url), "assets/extras-arte/");
  assert.equal(arte.length, 6, `esperava 6 mestres de ilustração, achei ${arte.length}`);
  const arquivos = [...(await svgsDe(dir)), ...arte];
  assert.ok(arquivos.length > 0, "nenhum SVG encontrado em public/");

  for (const [nome, url] of arquivos) {
    const texto = await readFile(url, "utf8");

    for (const comentario of texto.matchAll(/<!--([\s\S]*?)-->/g)) {
      assert.doesNotMatch(
        comentario[1],
        /--/,
        `${nome}: comentário XML com dois hifens seguidos, o que invalida o arquivo inteiro`,
      );
    }

    /* Contar tags exige tirar os comentários antes: o `assinatura.svg` cita
       literalmente uma tag dentro de um aviso, e contá-la dava desequilíbrio
       onde o arquivo estava correto. Foi este teste que errou primeiro. */
    const semComentario = texto.replace(/<!--[\s\S]*?-->/g, "");

    const abre = (semComentario.match(/<(?!\/|!|\?)[a-zA-Z]/g) || []).length;
    const fecha = (semComentario.match(/<\//g) || []).length + (semComentario.match(/\/>/g) || []).length;
    assert.equal(abre, fecha, `${nome}: ${abre} tags abertas contra ${fecha} fechadas`);

    assert.match(semComentario, /<svg[\s>]/, `${nome}: não começa com <svg>`);
    assert.doesNotMatch(semComentario, /&(?!amp;|lt;|gt;|quot;|apos;|#)/, `${nome}: & sem escapar`);
  }
});

/**
 * O CARTÃO DE PRÉ-VISUALIZAÇÃO DO LINK, e por que ele precisa de teste próprio.
 *
 * Ele é a peça mais vista do site por quem ainda não é visitante: todo prospect
 * recebe o endereço por WhatsApp e vê isto antes da home.
 *
 * **O Satori falha em silêncio.** Ele exige `display` explícito em qualquer
 * elemento com mais de um filho, e quando não encontra não desenha nada: a
 * rota responde **200**, com `content-type: image/png` correto, e **zero
 * byte**. Não há erro no console, não há aviso no build, e o teste de
 * metadados continua passando, porque a tag `og:image` existe e aponta para um
 * endereço que responde. Foi assim que o cartão foi publicado em branco em
 * 28/08/2026, junto com a identidade nova, e só apareceu ao baixar o arquivo e
 * tentar abrir.
 *
 * Por isso o teste não confere o código HTTP nem o tipo: os dois estavam certos
 * com o cartão vazio. Ele lê os BYTES e o IHDR, que é o mesmo critério que os
 * favicons já usam neste arquivo.
 */
test("os três cartões de link são imagens de verdade, e são TRÊS", async () => {
  /* **O endereço de cada cartão sai da head da própria página**, e não é
     escrito aqui. O vinext dá nome com hash aos arquivos de metadado de
     segmento (`/en/opengraph-image-1nh35u`), então adivinhar o caminho mediria
     um 404 e o teste passaria a provar outra coisa. */
  const bytesDe = async (rotaDaPagina) => {
    const head = headDe(await htmlDe(rotaDaPagina));
    const declarados = [...head.matchAll(/<meta property="og:image" content="([^"]+)"/g)];
    assert.equal(declarados.length, 1, `${rotaDaPagina}: esperava uma og:image na head`);

    const endereco = new URL(declarados[0][1]);
    const resposta = await worker.fetch(
      new Request(`https://varanda-estudio-web.test${endereco.pathname}${endereco.search}`),
      env,
      ctx,
    );
    assert.equal(resposta.status, 200, `${rotaDaPagina}: a rota do cartão não respondeu 200`);
    return Buffer.from(await resposta.arrayBuffer());
  };

  const cartoes = new Map();
  for (const rota of ["/", "/en", "/es"]) {
    const bytes = await bytesDe(rota);
    assert.ok(
      bytes.length > 5000,
      `${rota}: o cartão saiu com ${bytes.length} bytes; abaixo disso não há imagem, e zero é o sintoma do Satori falhando em silêncio`,
    );
    assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG", `${rota}: o corpo do cartão não é um PNG`);
    assert.equal(bytes.subarray(12, 16).toString("ascii"), "IHDR", `${rota}: PNG sem cabeçalho IHDR`);
    assert.equal(bytes.readUInt32BE(16), 1200, `${rota}: o cartão não tem 1200px de largura`);
    assert.equal(bytes.readUInt32BE(20), 630, `${rota}: o cartão não tem 630px de altura`);
    cartoes.set(rota, createHash("md5").update(bytes).digest("hex"));
  }

  /* **Três md5 diferentes.** Até 09/09/2026 as três rotas herdavam o mesmo
     arquivo da raiz da árvore: `/en` e `/es` mandavam para o mundo um cartão
     escrito em português, e nenhuma verificação de bytes pegaria isso, porque
     o PNG era válido. O que separa "existe imagem" de "existe a imagem certa"
     é justamente os três serem distintos. */
  const distintos = new Set(cartoes.values());
  assert.equal(
    distintos.size,
    3,
    `os três cartões precisam ser diferentes entre si, e saíram ${distintos.size} arquivo(s) distintos`,
  );
});

/**
 * A PÁGINA DE ENDEREÇO QUE NÃO EXISTE.
 *
 * Duas coisas que só valem juntas, e é por isso que o teste é um só:
 *
 * 1. **O código HTTP é 404 de verdade.** Rota coringa que responde 200 com a
 *    página de erro é um soft 404, e o buscador indexa endereço que não
 *    existe (regra 9.3). Quem troca o código é `worker/index.ts`.
 * 2. **Os metadados são os da página de erro**, e não os do layout. É aqui
 *    que o caminho idiomático do Next falha no vinext: `notFound()` com
 *    `app/not-found.tsx` acerta o item 1 e erra o item 2 em silêncio.
 *
 * A head é recortada e as tags são CONTADAS, porque o payload RSC repete
 * metadado no corpo da página e asserção sobre o documento inteiro já passou
 * aqui com a tag ausente (regra 9.2).
 */
test("endereço que não existe responde 404, com a página e os metadados certos", async () => {
  const CASOS = [
    { rota: "/nao-existe", lang: "pt-BR", titulo: "Página não encontrada | Varanda Estúdio Web" },
    { rota: "/en/does-not-exist", lang: "en", titulo: "Page not found | Varanda Estúdio Web" },
    { rota: "/es/no-existe", lang: "es", titulo: "Página no encontrada | Varanda Estúdio Web" },
    { rota: "/privacidade/xx", lang: "pt-BR", titulo: "Página não encontrada | Varanda Estúdio Web" },
    { rota: "/a/b/c/d", lang: "pt-BR", titulo: "Página não encontrada | Varanda Estúdio Web" },
  ];

  for (const caso of CASOS) {
    const resposta = await fetchRoute(caso.rota);
    assert.equal(resposta.status, 404, `${caso.rota}: soft 404, o buscador indexaria este endereço`);
    assert.match(
      resposta.headers.get("content-type") ?? "",
      /text\/html/,
      `${caso.rota}: a página de erro precisa ser HTML, e não o texto puro de antes`,
    );

    const html = await resposta.text();
    const head = headDe(html);

    assert.equal((head.match(/<title[ >]/g) ?? []).length, 1, `${caso.rota}: esperava uma <title> só`);
    assert.ok(head.includes(`<title>${caso.titulo}</title>`), `${caso.rota}: título errado`);
    assert.equal(html.match(/<html lang="([^"]*)"/)?.[1], caso.lang, `${caso.rota}: idioma errado no <html>`);

    /* `noindex` na head, e não no documento: endereço que não existe não pode
       entrar no índice. `follow` fica, para o rastreador seguir o link da home
       em vez de tratar isto como beco. */
    assert.equal((head.match(/name="robots"/g) ?? []).length, 1, `${caso.rota}: esperava um robots só`);
    assert.match(head, /content="noindex/, `${caso.rota}: a página de erro precisa ser noindex`);
    assert.doesNotMatch(head, /nofollow/, `${caso.rota}: nofollow deixaria o rastreador sem saída`);

    /* Sem canonical: não existe endereço oficial de uma página que não existe. */
    assert.equal(canonicalDe(html), null, `${caso.rota}: página de erro não pode declarar canonical`);

    /* Caminho de volta, que é o motivo de a página existir. */
    const inicio = { "pt-BR": "/", en: "/en", es: "/es" }[caso.lang];
    assert.ok(
      html.includes(`href="${inicio}"`),
      `${caso.rota}: a página de erro precisa levar de volta para ${inicio}`,
    );
  }

  /* E o outro lado, que é o que impede a troca de código de virar defeito: as
     seis páginas de verdade continuam em 200. */
  for (const rota of ["/", "/privacidade", "/en", "/en/privacy", "/es", "/es/privacidad"]) {
    const resposta = await fetchRoute(rota);
    assert.equal(resposta.status, 200, `${rota} deixou de responder 200`);
  }

  /* E o que não é página não pode virar 404 por não estar na lista de rotas. */
  for (const [rota, tipo] of [
    ["/robots.txt", /text\/plain/],
    ["/sitemap.xml", /xml/],
  ]) {
    const resposta = await fetchRoute(rota);
    assert.equal(resposta.status, 200, `${rota} deixou de responder 200`);
    assert.match(resposta.headers.get("content-type") ?? "", tipo, `${rota}: tipo errado`);
  }
});

/* Percorre uma pasta e devolve os caminhos relativos de todos os arquivos. */
async function arquivosDe(pasta, prefixo = "") {
  const saida = [];
  for (const item of await readdir(pasta, { withFileTypes: true })) {
    if (item.isDirectory()) saida.push(...(await arquivosDe(new URL(`${item.name}/`, pasta), `${prefixo}${item.name}/`)));
    else saida.push(`${prefixo}${item.name}`);
  }
  return saida;
}

/**
 * A LICENÇA VIAJA COM A FONTE.
 *
 * Servir arquivo de fonte é redistribuir fonte, e a SIL Open Font License 1.1
 * exige que o aviso acompanhe a redistribuição. Kode Mono, IBM Plex Mono e
 * Playfair Display entram por `@fontsource`: o LICENSE de cada uma mora no
 * pacote, em `node_modules`, que não é publicado. Até 21/10/2026 o site servia
 * as três sem licença nenhuma ao lado; só a Geist, que é servida de
 * `public/fonts/geist/`, tinha o `OFL.txt` dela.
 *
 * O teste parte do que o BUILD serve, e não de uma lista: fonte nova que entre
 * no site sem licença cai aqui pelo nome do arquivo. A comparação com o pacote
 * ignora só a troca de fim de linha, que o Git do Windows pode fazer na cópia.
 */
test("toda fonte servida leva a licença OFL ao lado", async () => {
  /* REESCRITO EM 21/12/2026. Com a identidade Colagem tropical as três
     famílias (Anybody, Schibsted Grotesk, Fragment Mono) são servidas de
     `public/fonts/<família>/`, e nenhuma entra mais por pacote empacotado em
     `assets/`. A regra da OFL 1.1 continua: o aviso de licença acompanha
     cada redistribuição. */
  const FAMILIAS = ["anybody", "fragment-mono", "schibsted-grotesk"];
  const cliente = new URL("../dist/client/", import.meta.url);
  const servidos = await arquivosDe(cliente);
  const ehFonte = (caminho) => /\.(woff2?|ttf|otf)$/i.test(caminho);

  /* Medido em 21/10/2026: o vinext copia para o build tudo que achar em
     `.vinext/fonts/`, e nesta máquina sobrava ali a Geist do tempo do
     `next/font/google` (regra 9.1), servida sem licença. Hoje nada deve ser
     empacotado: fonte em `assets/` é import de pacote que voltou sem licença
     ao lado, ou o cache velho. */
  const empacotadas = servidos.filter((c) => c.startsWith("assets/") && ehFonte(c));
  assert.deepEqual(empacotadas, [], "fonte empacotada em assets/ sem licença ao lado (pacote @fontsource de volta, ou cache em .vinext/fonts)");

  const pastasComFonte = [...new Set(servidos.filter((c) => c.startsWith("fonts/") && ehFonte(c)).map((c) => c.slice(0, c.lastIndexOf("/") + 1)))].sort();
  assert.deepEqual(pastasComFonte, FAMILIAS.map((f) => `fonts/${f}/`), "as famílias servidas não são as três da identidade; rever a lista");
  for (const pasta of pastasComFonte) {
    assert.ok(servidos.includes(`${pasta}OFL.txt`), `${pasta} serve fonte sem OFL.txt ao lado`);
    const texto = (await readFile(new URL(`${pasta}OFL.txt`, cliente), "utf8")).replace(/\r\n/g, "\n");
    assert.match(texto, /SIL OPEN FONT LICENSE Version 1\.1/, `${pasta}OFL.txt não é o texto da OFL 1.1`);
  }

  /* E toda fonte que as folhas pedem existe no build. */
  const pedidas = new Set();
  for (const folha of ["../public/home/colagem.css", "../app/fonts.css"]) {
    const css = await readFile(new URL(folha, import.meta.url), "utf8");
    for (const m of css.matchAll(/url\("\/(fonts\/[^"]+)"\)/g)) pedidas.add(m[1]);
  }
  assert.ok(pedidas.size >= 3, "as folhas não pedem as fontes");
  for (const f of pedidas) assert.ok(servidos.includes(f), `${f} é pedida pela folha e não está no build`);
});

test("nenhuma nota interna em Markdown é publicada", async () => {
  /* `public/` é copiada inteira para o build e servida no domínio. Até
     21/10/2026 o LEIA-ME de trabalho da marca respondia em
     `/marca/LEIA-ME.md`, com notas sobre scripts e decisões. Os `.txt` de
     licença das fontes ficam: são públicos de propósito. */
  for (const [nome, pasta] of [
    ["public/", new URL("../public/", import.meta.url)],
    ["dist/client/", new URL("../dist/client/", import.meta.url)],
  ]) {
    const notas = (await arquivosDe(pasta)).filter((c) => /\.(md|markdown|mdx)$/i.test(c));
    assert.deepEqual(notas, [], `${nome} publica nota em Markdown: ${notas.join(", ")}`);
  }
});
