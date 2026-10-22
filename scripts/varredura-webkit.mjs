/**
 * Varredura dos sites do estúdio no WebKit — o motor do Safari.
 *
 *   node scripts/varredura-webkit.mjs
 *
 * Por que isto roda no GitHub Actions e não na máquina de desenvolvimento: o WebKit do
 * Playwright não sobe no Windows dele. O Smart App Control recusa carregar os
 * DLLs do pacote por não terem assinatura de nível corporativo — o mesmo
 * motivo que bloqueia o FFmpeg ali. Desligar essa política é irreversível no
 * Windows 11 (só volta reinstalando), então a saída é rodar em Linux, onde
 * não existe essa restrição. (Em 21/10/2026 o WebKit do Playwright 1.63.0
 * subiu nessa máquina e a varredura inteira rodou lá; mesmo assim o WebKit do
 * Windows não é o do Linux nem o do iPhone, e a medida que vale continua
 * sendo a do Actions.)
 *
 * Bate nos endereços **de produção**, não em build local: o objetivo é saber
 * o que o visitante de iPhone vê, e é lá que ele está.
 *
 * As checagens foram escolhidas onde Safari e Chrome divergem de verdade, e
 * cada uma já custou um defeito real nestes sites:
 *
 *   transbordo      medido contra `documentElement.clientWidth`, nunca
 *                   `innerWidth` — este último infla junto com o transbordo
 *                   e mascara o problema (foi assim que uma navbar quebrada
 *                   passou por várias verificações).
 *   cabeçalho fixo  `backdrop-filter` cria bloco de contenção para
 *                   `position: fixed` nos descendentes. Já causou dois bugs
 *                   distintos aqui, e o suporte difere entre os motores.
 *   imagens         `image-set()` e AVIF entraram no Safari bem depois. Uma
 *                   imagem que não decodifica aparece como `naturalWidth` 0,
 *                   não como erro de console. A conferência espera a imagem
 *                   terminar de carregar antes de julgar (ver `esperarImagens`).
 *   menu            o único controle com estado presente em todos os sites.
 *
 * A versão do Playwright é fixa no workflow (`safari.yml`), e não é detalhe: o
 * WebKit vem junto com ela. Com `playwright@1`, a varredura passou em 28/09 e
 * 05/10/2026 na 1.63.0 e começou a falhar em 12/10, cinco dias depois de a
 * 1.64.0 sair, sem commit novo em nenhum dos seis sites.
 *
 * No GitHub, o log do job não abre sem login (a API responde 403 a quem não
 * tem token). Por isso o resultado também sai como anotação e no resumo do
 * job (ver o fim do arquivo): a anotação se lê sem login, pela API pública de
 * check-runs.
 */
import { chromium, webkit } from "playwright";
import { appendFile, mkdir } from "node:fs/promises";

const SITES = [
  /* Os seis endereços da Varanda, e não só os dois em português: o espanhol e
     o inglês são páginas próprias e nunca tinham sido varridos. Junto entram
     os dois sites publicados de cliente, que até 2026-09-08 ficavam de fora
     de toda varredura de Safari. */
  ["Varanda", "https://varandaestudioweb.com", ["/", "/privacidade", "/en", "/en/privacy", "/es", "/es/privacidad"]],
  ["Casa Conexao", "https://casaconexao.varandaestudioweb.com", ["/"]],
  ["Milenio", "https://milenio.varandaestudioweb.com", ["/"]],
  ["Brasa", "https://brasa.varandaestudioweb.com", ["/", "/cardapio", "/galeria", "/contato"]],
  ["Nivora", "https://nivora.varandaestudioweb.com", ["/pt", "/pt/projetos", "/pt/contato"]],
  ["Nascente", "https://nascente.varandaestudioweb.com", ["/", "/produtos", "/guia-olfativo"]],
];

/** iPhone 15 e um desktop. O celular é o caso que importa: lá o Safari é
 *  obrigatório, porque todo navegador no iOS usa WebKit por baixo. */
const TELAS = [
  ["celular", { width: 393, height: 852 }, 3, true],
  ["desktop", { width: 1440, height: 900 }, 2, false],
];

/* Um segundo motor serve de controle. Sem ele, um achado no WebKit pode ser
   defeito do site em qualquer navegador — e aí não é assunto desta varredura. */
const COMPARAR_COM_CHROMIUM = process.env.COMPARAR !== "0" && process.env.MOTOR !== "chromium";

const PASTA = "capturas";

function inspecionar() {
  const tela = document.documentElement.clientWidth;

  const cabecalho = document.querySelector(
    ".site-header, .header, header[class*=header], header",
  );
  const posicaoCabecalho = cabecalho ? getComputedStyle(cabecalho).position : "ausente";

  const imagens = [...document.images].filter((i) => {
    const r = i.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  });

  return {
    tela,
    doc: document.documentElement.scrollWidth,
    transborda: document.documentElement.scrollWidth > tela + 1,
    /* Quem passa da borda DENTRO de um ancestral que recorta (um letreiro com
       `overflow: hidden`, uma faixa com `overflow: clip`) não empurra a
       página, e listá-lo aponta para o lugar errado. Até 22/10/2026 a lista
       trazia o canvas do título da abertura do Milênio e o trilho do
       letreiro, os dois recortados, enquanto a causa era outra. */
    forasteiros: [...document.querySelectorAll("body *")]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        if (r.right <= tela + 1 || r.width <= 8) return false;
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          if (getComputedStyle(a).overflowX !== "visible") return false;
        }
        return true;
      })
      .slice(0, 3)
      .map((e) => `${e.tagName.toLowerCase()}.${(e.className || "").toString().split(" ")[0].slice(0, 18)}`),
    posicaoCabecalho,
    topoCabecalho: cabecalho ? Math.round(cabecalho.getBoundingClientRect().top) : null,
    imagensVisiveis: imagens.length,
    /* Duas perguntas diferentes, que até 21/10/2026 eram uma só: "terminou e
       não decodificou" é defeito; "ainda não terminou" pode ser só lentidão.
       Juntas, uma imagem preguiçosa que o WebKit ainda baixava virava "sem
       decodificar" (medido no Milênio em 1440: as três da galeria, que
       decodificam normalmente segundos depois). */
    imagensQuebradas: imagens.filter((i) => i.complete && i.naturalWidth === 0)
      .map((i) => (i.currentSrc || i.src).split("/").pop())
      .slice(0, 3),
    imagensPendentes: imagens.filter((i) => !i.complete)
      .map((i) => (i.currentSrc || i.src).split("/").pop())
      .slice(0, 3),
    temH1: !!document.querySelector("h1"),
  };
}

/** Quanto se espera uma imagem que a rolagem acordou, antes de julgá-la. */
const ESPERA_IMAGENS_MS = 15000;

/**
 * Espera cada imagem visível terminar, com sucesso ou erro, até o teto.
 *
 * Rolar acorda as imagens preguiçosas, mas não espera por elas, e o tempo
 * entre acordar e chegar é do motor e da rede: o WebKit pede mais tarde que o
 * Chromium. Sem esta espera a conferência media a corrida, e o resultado
 * mudava de uma execução para a outra na mesma página.
 */
function esperarImagens(limite) {
  const visiveis = [...document.images].filter((i) => {
    const r = i.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  });
  const terminar = (i) => (i.complete ? Promise.resolve() : new Promise((ok) => {
    i.addEventListener("load", ok, { once: true });
    i.addEventListener("error", ok, { once: true });
  }));
  return Promise.race([
    Promise.all(visiveis.map(terminar)),
    new Promise((ok) => setTimeout(ok, limite)),
  ]);
}

/* Toda automação de navegador do estúdio sai muda: em 25/09/2026 uma medição
   tocou o vídeo da Casa Conexão nos alto-falantes da máquina, e o Playwright
   não muta o WebKit no Windows. `--mute-audio` cobre o Chromium; este script,
   posto em todo contexto, cobre os dois. Mutar não muda carga nem CSP. */
function calarMidia() {
  const calar = (m) => { try { m.muted = true; m.volume = 0; } catch { /* nada */ } };
  const tocar = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) { calar(this); return tocar.apply(this, args); };
  for (const evento of ["play", "playing", "loadedmetadata", "canplay"]) {
    document.addEventListener(evento, (e) => { if (e.target instanceof HTMLMediaElement) calar(e.target); }, true);
  }
}

async function varrer(motor, nome) {
  const navegador = await motor.launch(motor === chromium ? { args: ["--mute-audio"] } : {});
  const achados = [];

  for (const [site, base, rotas] of SITES) {
    for (const [nomeTela, viewport, dpr, movel] of TELAS) {
      for (const rota of rotas) {
        const ctx = await navegador.newContext({
          viewport, deviceScaleFactor: dpr, isMobile: movel, hasTouch: movel,
        });
        await ctx.addInitScript(calarMidia);
        const page = await ctx.newPage();
        const problemas = [];
        page.on("console", (m) => { if (m.type() === "error") problemas.push(`console: ${m.text().slice(0, 70)}`); });
        page.on("pageerror", (e) => problemas.push(`exceção: ${String(e).slice(0, 70)}`));
        page.on("response", (r) => {
          if (r.status() >= 400 && !r.url().includes("favicon")) {
            problemas.push(`${r.status()} ${r.url().split("/").pop().slice(0, 40)}`);
          }
        });

        try {
          await page.goto(base + rota, { waitUntil: "networkidle", timeout: 60000 });
          /* Rolar tudo: revelação por scroll e imagem preguiçosa só aparecem
             depois de passar por elas. */
          await page.evaluate(async () => {
            for (let y = 0; y < document.body.scrollHeight; y += 500) {
              window.scrollTo(0, y);
              await new Promise((r) => setTimeout(r, 80));
            }
          });
          await page.waitForTimeout(700);
          await page.evaluate(esperarImagens, ESPERA_IMAGENS_MS);

          /* O cabeçalho tem de continuar no topo depois da rolagem. Se um
             ancestral com `backdrop-filter` virou bloco de contenção, ele
             sobe junto com a página em vez de ficar preso. */
          let r = await page.evaluate(inspecionar);
          /* Transbordo se confirma numa segunda medida, 1,5 s depois. O
             defeito que esta checagem procura é o que fica, o da página que
             corre para o lado (a navbar quebrada do cabeçalho), e não o estado
             de passagem de uma animação de entrada. Medido em 21/10/2026 no
             Milênio, em 393 no WebKit: numa carga, `scrollWidth` 453 logo
             depois do load e 393 depois de rolar; noutras, 442 parado por
             2,5 s. O primeiro caso sai daqui, o segundo continua saindo.

             O segundo é defeito de verdade, e a página corre 49px para o lado
             (`scrollX` 49 depois de `scrollTo(300, y)`, medido em 22/10/2026).
             Nenhum elemento passa da borda naquela hora: o warp.js do Milênio
             põe cada canvas no documento com os 300x150 de padrão antes de
             medir, e o WebKit guarda o transbordo daquele instante depois de
             o canvas encolher (um relayout forçado leva o `scrollWidth` de 453
             a 393). Daí a mensagem própria para transbordo sem ninguém fora. */
          if (r.transborda) {
            await page.waitForTimeout(1500);
            r = await page.evaluate(inspecionar);
          }
          if (r.transborda) {
            const quem = r.forasteiros.length
              ? r.forasteiros.join(", ")
              : "nenhum elemento fora da borda agora: sobra de um estado anterior do layout";
            problemas.push(`transborda ${r.doc}>${r.tela} (${quem})`);
          }
          if (r.imagensQuebradas.length) problemas.push(`imagem sem decodificar: ${r.imagensQuebradas.join(", ")}`);
          if (r.imagensPendentes.length) {
            problemas.push(`imagem não carregou em ${ESPERA_IMAGENS_MS / 1000}s: ${r.imagensPendentes.join(", ")}`);
          }
          if (!r.temH1) problemas.push("sem h1");
          if (r.posicaoCabecalho === "fixed" && r.topoCabecalho > 4) {
            problemas.push(`cabeçalho fixo escapou do topo (${r.topoCabecalho}px)`);
          }

          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(300);

          /* Menu do celular, onde existir. */
          if (movel) {
            const botao = page.locator(".menu-toggle, .header__menu, [class*=menu-toggle], button[aria-expanded]").first();
            if (await botao.count() && await botao.isVisible()) {
              await botao.click().catch(() => problemas.push("menu não aceitou clique"));
              await page.waitForTimeout(500);
              const abriu = await page.evaluate(() =>
                !!document.querySelector("[class*='is-open'], [aria-expanded='true'], nav[data-open='true']"));
              if (!abriu) problemas.push("menu não abriu");
            }
          }

          /* A captura é prova do achado, não conferência. Até 21/10/2026 ela
             morava no mesmo try da navegação, e quando falhava virava um
             "navegação falhou" a mais, que só o WebKit produzia. Medido na
             home do Milênio em 1440: no WebKit `document.fonts.ready` não
             resolve (nem 30 s depois, com ou sem o vídeo), o
             `page.screenshot` espera por ela e esgota o tempo, e a página
             está inteira. No Chromium a mesma captura sai em 5 s. */
          if (problemas.length) {
            await mkdir(PASTA, { recursive: true });
            const arquivo = `${PASTA}/${nome}-${site}-${nomeTela}${rota.replace(/\//g, "_")}.png`;
            await page.screenshot({ path: arquivo, fullPage: false, timeout: 15000 }).catch((e) => {
              console.log(`    (sem captura de ${site}${rota} · ${nomeTela}: ${String(e).split("\n")[0].slice(0, 80)})`);
            });
          }
        } catch (e) {
          problemas.push(`navegação falhou: ${String(e).split("\n")[0].slice(0, 80)}`);
        }

        await ctx.close();
        const unicos = [...new Set(problemas)];
        const chave = `${site}${rota} · ${nomeTela}`;
        if (unicos.length) achados.push({ chave, problemas: unicos });
        console.log(`  ${unicos.length ? "✗" : "✓"} ${nome.padEnd(8)} ${chave.padEnd(46)} ${unicos.join(" | ")}`);
      }
    }
  }

  await navegador.close();
  return achados;
}

/* `MOTOR=chromium` existe para poder exercitar este arquivo na máquina do
   desenvolvimento quando o WebKit não sobe nela. Serve para conferir que o
   script funciona — não substitui a varredura de verdade, que é o WebKit no
   Actions. */
const motorPrincipal = process.env.MOTOR === "chromium" ? chromium : webkit;
const rotulo = process.env.MOTOR === "chromium" ? "chromium" : "webkit";

console.log(`═══ ${rotulo === "webkit" ? "WebKit (motor do Safari)" : "Chromium (ensaio local)"} ═══`);
const noWebkit = await varrer(motorPrincipal, rotulo);

let soNoSafari = noWebkit;
if (COMPARAR_COM_CHROMIUM && noWebkit.length) {
  console.log("\n═══ Chromium, como controle: separa 'bug do Safari' de 'bug do site' ═══");
  const noChromium = await varrer(chromium, "chromium");
  const mapaChromium = new Map(noChromium.map((a) => [a.chave, a.problemas]));
  soNoSafari = noWebkit
    .map((a) => ({
      chave: a.chave,
      problemas: a.problemas.filter((p) => !(mapaChromium.get(a.chave) ?? []).includes(p)),
    }))
    .filter((a) => a.problemas.length);
}

console.log("\n═══ resumo ═══");
if (!noWebkit.length) {
  console.log(`  ✓ nada a relatar no ${rotulo}`);
} else {
  console.log(`  ${noWebkit.length} rota(s) com achado no ${rotulo}; ${soNoSafari.length} exclusiva(s) dele:`);
  for (const a of soNoSafari) console.log(`    · ${a.chave} — ${a.problemas.join(" | ")}`);
  if (!soNoSafari.length) {
    console.log("    (todos aparecem também no Chromium — é defeito do site, não do Safari)");
  }
}

/* NO GITHUB, O RESULTADO TAMBÉM SAI POR FORA DO LOG. O log do job pede login
   (sem token, a API responde 403), e a varredura falhou de 12 a 19/10/2026
   sem ninguém conseguir ler o porquê. A anotação (`::error::`) aparece na página do run e
   se lê sem login pela API pública
   (`/repos/<dono>/<repo>/check-runs/<job>/annotations`); o resumo vai para a
   página do run. Fora do Actions nada disto roda. */
if (process.env.GITHUB_ACTIONS === "true") {
  const escapar = (texto) => texto.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
  const escaparPropriedade = (texto) => escapar(texto).replace(/:/g, "%3A").replace(/,/g, "%2C");
  const exclusivas = new Set(soNoSafari.map((a) => a.chave));
  for (const a of soNoSafari) {
    console.log(`::error title=${escaparPropriedade(`Só no WebKit: ${a.chave}`)}::${escapar(a.problemas.join(" | "))}`);
  }
  for (const a of noWebkit.filter((x) => !exclusivas.has(x.chave))) {
    console.log(`::warning title=${escaparPropriedade(`WebKit e Chromium: ${a.chave}`)}::${escapar(a.problemas.join(" | "))}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const celula = (texto) => texto.replace(/\|/g, "\\|");
    const linhas = [
      `## Varredura ${rotulo}`,
      "",
      noWebkit.length
        ? `${noWebkit.length} rota(s) com achado; ${soNoSafari.length} exclusiva(s) do WebKit.`
        : "Nada a relatar.",
    ];
    if (noWebkit.length) {
      linhas.push("", "| Rota | Só no WebKit | Achados |", "| --- | --- | --- |");
      for (const a of noWebkit) {
        linhas.push(`| ${celula(a.chave)} | ${exclusivas.has(a.chave) ? "sim" : "não"} | ${celula(a.problemas.join(" · "))} |`);
      }
    }
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `${linhas.join("\n")}\n`);
  }
}

/* Falha o job só quando o problema é exclusivo do Safari. O que quebra nos
   dois motores é assunto das outras verificações, e falhar aqui por isso só
   ensinaria a ignorar este alarme. */
process.exit(soNoSafari.length ? 1 : 0);
