import { emailContato, projectAssets, whatsappNumero, whatsappUrl } from "../data";
import { partesDoPreco, type Dicionario, type Locale } from "../i18n";

/**
 * A home da identidade Colagem tropical, desde 21/12/2026.
 *
 * DE ONDE VEIO. É a página do estudo `varanda/estudos/home-animada/colagem/`,
 * aprovada pelo Lucca (storyboard em 21/12/2026, "Aprovado, constrói"; opção C
 * das janelas, "opção c"; e "substitui pelo que esta hoje em dia, mas guarde a
 * versao antiga"). A versão anterior do site está no ramo
 * `identidade-agosto-2026` deste repositório.
 *
 * POR QUE É UMA STRING DE HTML E NÃO JSX. A página é um filme esfregado pela
 * rolagem: o `public/home/home.js` (GSAP local) mexe direto nos elementos, e
 * os desenhos (loja, cafezinho, porta de enrolar, folhas, azulejos) são SVG
 * escritos à mão. Passar 500 linhas de SVG para JSX troca `stroke-width` por
 * `strokeWidth` em centenas de lugares e não ganha nada: nada aqui tem estado
 * do React. A string é montada no servidor, uma vez por idioma, e entra com
 * `dangerouslySetInnerHTML` em `app/home/home.tsx`.
 *
 * O TEXTO É SEMPRE DO DICIONÁRIO. Todo texto passa por `e()` (escapa &, <, >
 * e aspas). Os títulos com destaque usam `tituloMarcado` dos dicionários:
 * `[palavra]` vira o destaque e `{palavra}` a segunda cor. O que é igual nos
 * três idiomas (números de rótulo, o nome da marca, setas) fica literal.
 *
 * O CSS e o JS moram em `public/home/` e são servidos como arquivo estático,
 * sem passar pelo empacotador: assim a folha da home não se mistura com a das
 * páginas internas (questionário, política e 404), que ainda usam as folhas
 * de `app/*.css` recoloridas para a identidade nova.
 */

type Idioma = { locale: Locale; nome: string; hreflang: string; href: string };

const e = (valor: string | number) =>
  String(valor).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const li = (itens: readonly string[]) => itens.map((item) => `<li>${e(item)}</li>`).join("");

/** Título de seção: `[x]` vira `<em>`, que o CSS pinta de manga (ou urucum sobre papel). */
const marca = (texto: string) => e(texto).replace(/\[(.+?)\]/g, "<em>$1</em>");

/** Frase grande: `[x]` ganha a faixa amarela atrás, `{x}` a segunda cor. */
const frase = (texto: string) =>
  e(texto)
    .replace(/\[(.+?)\]/g, '<em><span class="faixa" aria-hidden="true"></span>$1</em>')
    .replace(/\{(.+?)\}/g, "<strong>$1</strong>");

/** O preço com o símbolo antes (R$, US$) ou depois (€), como o idioma pede. */
function valor(t: Dicionario, numero: string) {
  const p = partesDoPreco(t, numero);
  return `<p class="preco-valor">${p.antes ? `<span>${e(p.antes)}</span>` : ""}<strong>${e(p.numero)}</strong>${p.depois ? `<span>${e(p.depois)}</span>` : ""}</p>`;
}

function idiomasHtml(t: Dicionario, locale: Locale, idiomas: Idioma[]) {
  const outros = idiomas
    .map(
      (i) =>
        `<a href="${e(i.href)}" hreflang="${e(i.hreflang)}" lang="${e(i.hreflang)}"><span aria-hidden="true">${e(i.locale.toUpperCase())}</span><span class="so-leitor">${e(i.nome)}</span></a>`,
    )
    .join("");
  return `<div class="idiomas" role="group" aria-label="${e(t.nav.idioma)}"><a href="#inicio" aria-current="page">${e(locale.toUpperCase())}</a>${outros}</div>`;
}

/* A foto de cada estudo, pela chave `image` de `projectAssets` (app/data.ts),
   que é quem casa nome, endereço e imagem pela posição. Os arquivos são os de
   `public/images/r/`, os mesmos da versão anterior. */
const FOTOS: Record<string, { arquivo: string; larguras: number[]; w: number; h: number }> = {
  nivora: { arquivo: "nivora-casa-patio-alto", larguras: [800, 1200, 1600], w: 1600, h: 1000 },
  nascente: { arquivo: "nascente-hero-central", larguras: [800, 1200, 1600], w: 1600, h: 1000 },
  "brasa-do-vale": { arquivo: "brasa-do-vale-hero", larguras: [800, 1200, 1584], w: 1584, h: 990 },
};
/* O instante do filme em que cada carta está aberta (ver `data-momento` no home.js). */
const MOMENTOS = ["3.95", "4.8", "5.6"];

/* A divisão do pagamento desenhada: duas barras na proporção das duas
   partes. Os números saem da própria frase de pagamento (os dois primeiros
   percentuais dela), então a barra nunca diz uma coisa e o texto outra; se a
   frase mudar e as duas partes não somarem 100, a barra some e fica só o
   texto. É enfeite do que o parágrafo diz, por isso `aria-hidden`. */
function parcelas(t: Dicionario) {
  const pct = [...t.investimento.pagamento.matchAll(/(\d+)\s?%/g)].map((m) => Number(m[1]));
  if (pct.length < 2 || pct[0] + pct[1] !== 100) return "";
  const parte = (p: number, quando: string) =>
    `<span class="parcela" style="--p: ${p}"><span class="parcela-barra"><b>${p}%</b></span><span class="parcela-quando">${e(quando)}</span></span>`;
  return `<div class="parcelas" aria-hidden="true">${parte(pct[0], t.investimento.parcelaInicio)}${parte(pct[1], t.investimento.parcelaFim)}</div>`;
}

function cartas(t: Dicionario) {
  return t.portfolio.projetos
    .map((projeto, i) => {
      const ativo = projectAssets[i];
      const foto = FOTOS[ativo.image];
      const conjunto = (formato: string) =>
        foto.larguras.map((l) => `/images/r/${foto.arquivo}-${l}.${formato} ${l}w`).join(", ");
      const resto = t.portfolio.abrirResto.replace("{nome}", projeto.name);
      const ultima = i === t.portfolio.projetos.length - 1;
      return `      <li class="carta" data-momento="${MOMENTOS[i]}">
        <div class="carta-papel">
          <picture>
            <source type="image/avif" srcset="${conjunto("avif")}" sizes="(min-width: 1024px) 64vw, 100vw">
            <img src="/images/r/${foto.arquivo}-1200.webp" srcset="${conjunto("webp")}" sizes="(min-width: 1024px) 64vw, 100vw" width="${foto.w}" height="${foto.h}" alt="${e(projeto.fotoAlt)}" loading="lazy" decoding="async" class="carta-foto">
          </picture>
          <div class="carta-veu" aria-hidden="true"></div>
          <div class="carta-sombra" aria-hidden="true"></div>
          <span class="selo selo--conceitual">${e(t.portfolio.conceitualSelo)}</span>
          <div class="carta-fechada" aria-hidden="true"><span class="nome">${e(projeto.name)}</span><span class="setor">${e(projeto.label)}</span></div>
          <div class="carta-aberta">
            <p class="carta-setor">${e(projeto.label)}</p>
            <h3 class="carta-nome">${e(projeto.name)}</h3>
            <p class="carta-texto">${e(projeto.description)}</p>
            <ul class="chips">${li(projeto.features)}</ul>
            <a class="carta-link" href="${e(ativo.url)}" target="_blank" rel="noopener noreferrer">${e(t.portfolio.abrirCurto)}<span class="so-leitor">${e(resto)}</span> <span aria-hidden="true">↗</span></a>
          </div>${ultima ? '\n          <span class="carta-corte" aria-hidden="true"></span>' : ""}
        </div>
        <span class="fita" aria-hidden="true"></span>${ultima ? '\n        <span class="carta-vira az az-arco" aria-hidden="true"><i></i></span>' : ""}
      </li>`;
    })
    .join("\n");
}

function extrasLista(t: Dicionario) {
  return t.extras.lista
    .map(
      (x) =>
        `<li><strong>${e(x.name)}</strong><span class="valor">${x.prefixo ? `<small>${e(x.prefixo)}</small>` : ""}${e(x.valor)}${x.unidade ? `<small>${e(x.unidade)}</small>` : ""}</span><p>${e(x.descricao)}</p></li>`,
    )
    .join("");
}

/* Cada dúvida é um recorte levemente torto: o giro de cada uma, na ordem. */
const GIROS_DUVIDA = ["-.5deg", ".4deg", "-.3deg", ".5deg", "-.4deg", ".3deg", "-.5deg", ".4deg"];

function duvidas(t: Dicionario) {
  return t.faq.perguntas
    .map(
      (p, i) =>
        `<details class="duvida" style="--giro:${GIROS_DUVIDA[i % GIROS_DUVIDA.length]}"><summary><span class="duvida-n">${String(i + 1).padStart(2, "0")}</span><span class="duvida-q">${e(p.question)}</span><span class="duvida-mais" aria-hidden="true"></span></summary><div class="duvida-r"><p>${e(p.answer)}</p></div></details>`,
    )
    .join("");
}

/* O mesmo desenho de `WhatsappIcon` (app/icons.tsx). */
const ICONE_WHATSAPP =
  '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 1.67c2.2 0 4.27.86 5.83 2.42a8.2 8.2 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.24 8.24a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24Zm-3.2 4.1c-.15 0-.4.06-.6.28-.21.22-.8.78-.8 1.9s.82 2.2.93 2.36c.12.15 1.6 2.44 3.87 3.42.54.23.96.37 1.29.48.54.17 1.04.15 1.43.09.43-.07 1.34-.55 1.53-1.08.19-.53.19-.98.13-1.08-.06-.09-.21-.15-.43-.26-.22-.11-1.34-.66-1.55-.74-.2-.07-.35-.11-.5.12-.15.22-.58.73-.71.88-.13.15-.26.17-.48.06-.22-.11-.95-.35-1.81-1.12a6.8 6.8 0 0 1-1.26-1.56c-.13-.22-.01-.34.1-.45.1-.1.22-.26.33-.39.11-.13.15-.22.22-.37.08-.15.04-.28-.02-.39-.05-.11-.5-1.23-.69-1.68-.18-.44-.36-.38-.5-.38h-.28Z"/></svg>';

/** O texto que o `home.js` usa para montar a mensagem do WhatsApp, no idioma da página. */
/* o botão que troca as cores do site (Barro, Calçadão, Jabuticaba, Tropical; ver
   app/cores.css). O nome à vista sai do CSS, pela paleta marcada no <html>,
   para não piscar o nome errado antes do script; o rótulo para leitor de tela
   é posto pelo home.js com a paleta atual e a próxima. */
function coresHtml(t: Dicionario) {
  const n = t.nav.paletas;
  const rotulo = t.nav.coresRotulo.replace("{atual}", n.barro).replace("{proxima}", n.calcadao);
  return `<button class="cores" type="button" data-cores-botao aria-label="${e(rotulo)}"><span class="cores-amostra" aria-hidden="true"></span><span class="cores-nome" aria-hidden="true"><span data-p="barro">${e(n.barro)}</span><span data-p="calcadao">${e(n.calcadao)}</span><span data-p="jabuticaba">${e(n.jabuticaba)}</span><span data-p="tropical">${e(n.tropical)}</span></span></button>`;
}

export function textosDoFormulario(t: Dicionario) {
  const c = t.contato;
  return {
    whatsapp: whatsappUrl,
    saudacao: c.formSaudacao,
    rotulos: { nome: c.rotuloNome, negocio: c.rotuloNegocio, email: c.rotuloEmail, whatsapp: c.rotuloWhatsapp, tipo: c.rotuloTipo, projeto: c.rotuloProjeto },
    sucesso: c.sucesso,
    bloqueadoAntes: c.bloqueadoAntes,
    bloqueadoLink: c.bloqueadoLink,
    bloqueadoDepois: c.bloqueadoDepois,
    cores: { rotulo: t.nav.coresRotulo, nomes: t.nav.paletas },
  };
}

export function homeHtml(t: Dicionario, locale: Locale, idiomas: Idioma[]): string {
  const zap = `${whatsappUrl}?text=${encodeURIComponent(t.contato.whatsappMensagem)}`;
  return `
<svg class="sprite" aria-hidden="true" focusable="false">
  <defs>
    <mask id="m-costela" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="160">
      <rect width="100" height="160" fill="#fff"/>
      <path d="M31 56 L-4 40 M28 78 L-4 70 M30 100 L-4 106 M35 121 L4 142 M69 56 L104 40 M72 78 L104 70 M70 100 L104 106 M65 121 L96 142" stroke="#000" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="41" cy="67" r="3.2" fill="#000"/><circle cx="59" cy="89" r="3.2" fill="#000"/><circle cx="42" cy="111" r="2.8" fill="#000"/>
    </mask>
    <pattern id="p-az" width="25" height="25" patternUnits="userSpaceOnUse">
      <rect width="25" height="25" style="fill: var(--papel)"/><path d="M0 0h12.5a12.5 12.5 0 0 1-12.5 12.5Z" style="fill: var(--escuro)"/><path d="M25 25h-12.5a12.5 12.5 0 0 1 12.5-12.5Z" style="fill: var(--escuro)"/><circle cx="18.75" cy="6.25" r="2.6" style="fill: var(--destaque)"/><circle cx="6.25" cy="18.75" r="2.6" style="fill: var(--forma)"/>
    </pattern>
    <pattern id="p-xadrez" width="24" height="24" patternUnits="userSpaceOnUse">
      <rect width="24" height="24" style="fill: var(--papel-claro)"/><rect width="12" height="24" fill-opacity=".34" style="fill: var(--forma)"/><rect width="24" height="12" fill-opacity=".34" style="fill: var(--forma)"/>
    </pattern>
  </defs>
  <symbol id="simbolo" viewBox="0 0 64 64">
    <path d="M16 35V24a9 9 0 0 1 9-9h14a9 9 0 0 1 9 9v11" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12 49h40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
    <path d="M24 46.5a8 8 0 0 1 16 0Z" style="fill: var(--marca-luz, currentColor)"/>
  </symbol>
  <symbol id="costela" viewBox="0 0 100 160">
    <g mask="url(#m-costela)">
      <path d="M50 156C20 141 2 106 4 71C6 36 28 9 50 4C72 9 94 36 96 71C98 106 80 141 50 156Z" style="fill: var(--folha-cor, var(--terceiro))"/>
      <path d="M50 150V14" style="stroke: var(--folha-nervura, color-mix(in srgb, var(--papel) 30%, transparent))" stroke-width="2.2" fill="none"/>
    </g>
  </symbol>
  <symbol id="bananeira" viewBox="0 0 60 200">
    <path d="M30 2C52 34 58 120 30 198C2 120 8 34 30 2Z" style="fill: var(--folha-cor, var(--terceiro))"/>
    <path d="M30 192V12M30 40L12 54M30 62L9 78M30 86L8 102M30 110L9 126M30 134L12 150M30 40L48 54M30 62L51 78M30 86L52 102M30 110L51 126M30 134L48 150" style="stroke: var(--folha-nervura, color-mix(in srgb, var(--papel) 30%, transparent))" stroke-width="1.6" fill="none"/>
  </symbol>
</svg>

<a class="pular" href="#conteudo">${e(t.nav.pular)}</a>

<div class="abertura" id="abertura" aria-hidden="true">
  <div class="ab-fundo"></div>
  <div class="ab-luz"></div>
  <span class="ab-folha ab-folha--a"><svg viewBox="0 0 100 160"><use href="#costela"/></svg></span>
  <span class="ab-folha ab-folha--b"><svg viewBox="0 0 60 200"><use href="#bananeira"/></svg></span>
  <div class="sp ab-simbolo">
    <div class="sp-sol-caixa"><span class="sp-sol"></span></div>
    <svg class="sp-arco" viewBox="13.2 12.2 37.6 22.8"><path d="M16 35V24a9 9 0 0 1 9-9h14a9 9 0 0 1 9 9v11" fill="none" stroke-width="5.6" stroke-linejoin="round"/></svg>
    <span class="sp-piso"></span>
    <span class="sp-fita sp-fita--e"></span><span class="sp-fita sp-fita--d"></span>
  </div>
  <p class="ab-nome">${e(t.sobre.assinatura)}</p>
</div>

<header class="topo" id="topo" data-intro>
  <a class="topo-marca" href="#inicio" aria-label="${e(t.rodape.voltarInicio)}"><svg aria-hidden="true"><use href="#simbolo"/></svg><span><b>Varanda</b> Estúdio Web</span></a>
  <nav aria-label="${e(t.nav.navegacao)}">
    <ul>
      <li><a href="#portfolio">${e(t.nav.portfolio)}</a></li>
      <li><a href="#processo">${e(t.nav.processo)}</a></li>
      <li><a href="#investimento">${e(t.nav.investimento)}</a></li>
      <li><a href="#sobre">${e(t.nav.sobre)}</a></li>
    </ul>
  </nav>
  ${idiomasHtml(t, locale, idiomas)}
  ${coresHtml(t)}
  <a class="botao botao--acento botao--compacto" href="#contato"><span class="topo-cta-longo">${e(t.nav.contato)}</span><span class="topo-cta-curto">${e(t.nav.contatoCurto)}</span></a>
</header>

<main id="conteudo" tabindex="-1">
<div class="filme" id="filme">
 <div class="palco" id="palco">

  <section class="camada inicio" id="inicio" aria-labelledby="titulo-inicio" data-momento="0">
    <div class="inicio-quadro">
      <div class="inicio-arte" aria-hidden="true">
        <span class="h-sol" data-intro></span>
        <span class="folha h-f1" data-intro><svg viewBox="0 0 60 200"><use href="#bananeira"/></svg></span>
        <div class="recorte h-roda" data-intro><svg viewBox="0 0 170 170" preserveAspectRatio="xMidYMid slice">
          <rect width="170" height="170" fill="url(#p-xadrez)"/>
          <circle cx="82" cy="88" r="64" style="fill: var(--papel-claro)"/><circle cx="82" cy="88" r="54" fill="none" stroke-width="3" style="stroke: var(--papel-escuro)"/>
          <path d="M26 146L54 120" stroke-width="5" stroke-linecap="round" style="stroke: var(--escuro-alto)"/><ellipse cx="60" cy="114" rx="9" ry="6" transform="rotate(-42 60 114)" style="fill: var(--escuro-alto)"/>
          <rect x="116" y="78" width="32" height="20" rx="10" style="fill: var(--escuro)"/>
          <circle cx="82" cy="88" r="44" style="fill: var(--escuro)"/><circle cx="82" cy="88" r="36" fill="#5e2614"/>
          <g class="cafe-crema"><circle cx="82" cy="88" r="25" fill="none" stroke-opacity=".55" stroke-width="3.5" stroke-dasharray="18 9" style="stroke: var(--destaque)"/><circle cx="82" cy="88" r="12" fill="none" stroke-opacity=".38" stroke-width="3" stroke-dasharray="9 7" style="stroke: var(--destaque)"/></g>
        </svg></div>
        <div class="recorte h-postal" data-intro><svg viewBox="0 0 180 125" preserveAspectRatio="xMidYMid slice">
          <defs><clipPath id="c-enrolar"><rect x="20" y="32" width="90" height="86"/></clipPath></defs>
          <rect width="180" height="125" style="fill: var(--papel)"/>
          <rect x="14" y="8" width="102" height="20" style="fill: var(--terceiro)"/><rect x="24" y="15" width="52" height="6" fill-opacity=".8" style="fill: var(--papel-claro)"/><circle cx="102" cy="18" r="4" style="fill: var(--destaque)"/>
          <rect x="16" y="28" width="98" height="92" style="fill: var(--escuro)"/>
          <rect x="20" y="32" width="90" height="86" style="fill: var(--destaque)"/>
          <rect x="30" y="94" width="20" height="24" style="fill: var(--forma)"/><rect x="56" y="99" width="16" height="19" style="fill: var(--terceiro)"/><rect x="78" y="91" width="22" height="27" style="fill: var(--escuro)"/><circle cx="40" cy="89" r="5" style="fill: var(--papel-claro)"/>
          <g clip-path="url(#c-enrolar)"><g class="postal-porta"><rect x="20" y="2" width="90" height="7" style="fill: var(--escuro)"/><rect x="20" y="9" width="90" height="7" style="fill: var(--escuro-alto)"/><rect x="20" y="16" width="90" height="7" style="fill: var(--escuro)"/><rect x="20" y="23" width="90" height="7" style="fill: var(--escuro-alto)"/><rect x="20" y="30" width="90" height="7" style="fill: var(--escuro)"/><rect x="20" y="37" width="90" height="7" style="fill: var(--escuro-alto)"/><rect x="20" y="44" width="90" height="7" style="fill: var(--escuro)"/><rect x="20" y="51" width="90" height="7" style="fill: var(--escuro-alto)"/><rect x="20" y="58" width="90" height="7" style="fill: var(--escuro)"/><rect x="20" y="65" width="90" height="7" style="fill: var(--escuro-alto)"/><rect x="20" y="72" width="90" height="7" style="fill: var(--escuro)"/><rect x="20" y="79" width="90" height="7" style="fill: var(--escuro-alto)"/><rect x="20" y="86" width="90" height="7" style="fill: var(--escuro)"/><rect x="20" y="90" width="90" height="3" style="fill: var(--papel-escuro)"/></g></g>
          <rect x="124" y="36" width="44" height="56" style="fill: var(--escuro)"/><rect x="127" y="39" width="38" height="50" style="fill: var(--escuro-alto)"/>
          <rect x="124" y="30" width="11" height="9" style="fill: var(--forma)"/><rect x="135" y="30" width="11" height="9" style="fill: var(--papel-claro)"/><rect x="146" y="30" width="11" height="9" style="fill: var(--forma)"/><rect x="157" y="30" width="11" height="9" style="fill: var(--papel-claro)"/>
          <path d="M136 89l3-12h14l3 12Z" style="fill: var(--forma)"/><use href="#costela" x="134" y="54" width="24" height="34" style="--folha-cor:var(--terceiro-claro)"/>
          <rect y="118" width="180" height="7" style="fill: var(--papel-escuro)"/>
        </svg><span class="fita"></span></div>
        <div class="h-selo" data-intro><span class="az az-arco"><i></i></span><span class="az az-sol"><i></i></span><span class="az az-quarto r1"><i></i></span><span class="az az-folha"><i></i></span></div>
        <span class="folha h-f2" data-intro><svg viewBox="0 0 100 160"><use href="#costela"/></svg></span>
        <span class="folha h-f3" data-intro><svg viewBox="0 0 100 160"><use href="#costela"/></svg></span>
      </div>
      <div class="inicio-texto">
        <div class="cartaz rasgado" data-intro>
          <p class="rotulo">${e(t.hero.kicker)}</p>
          <p class="cartaz-nome" aria-hidden="true">Varanda</p>
          <h1 class="cartaz-titulo" id="titulo-inicio">${e(t.hero.tituloAntes)} <em>${e(t.hero.tituloDestaque)}</em> ${e(t.hero.tituloDepois)}</h1>
        </div>
        <div class="inicio-pe">
          <div class="inicio-baixo" data-intro>
            <span class="inicio-caixa" aria-hidden="true"></span><span class="inicio-faixa" aria-hidden="true"></span>
            <p class="lead">${e(t.hero.lead)}</p>
            <div class="acoes"><a class="botao botao--acento" href="#contato">${e(t.hero.ctaPrimario)} <span class="seta" aria-hidden="true">→</span></a></div>
          </div>
          <p class="inicio-local" data-intro><span>${e(t.hero.local)}</span><span>${e(t.hero.atendimento)}</span></p>
        </div>
      </div>
      <div class="janela-alvo" aria-hidden="true"></div>
    </div>
    <div class="janela" aria-hidden="true">
      <div class="janela-corpo" data-intro>
        <div class="janela-fundo"></div>
        <div class="loja"><svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice">
          <rect width="200" height="280" style="fill: var(--papel)"/>
          <rect width="200" height="96" fill="url(#p-az)"/><rect y="92" width="200" height="6" style="fill: var(--escuro)"/>
          <rect x="122" y="136" width="68" height="132" style="fill: var(--escuro)"/>
          <rect class="loja-dentro" x="128" y="142" width="56" height="126" style="fill: var(--papel)"/>
          <g class="loja-porta"><rect x="128" y="142" width="56" height="126" style="fill: var(--terceiro)"/><rect x="137" y="152" width="38" height="46" style="fill: var(--escuro-alto)"/><path d="M141 156l10 0-14 22Z" fill-opacity=".2" style="fill: var(--papel-claro)"/><rect x="137.5" y="209.5" width="37" height="48" fill="none" stroke-width="3" style="stroke: var(--terceiro-escuro)"/><circle cx="176" cy="214" r="3.6" style="fill: var(--destaque)"/></g>
          <rect x="12" y="140" width="104" height="100" style="fill: var(--escuro)"/>
          <rect x="17" y="145" width="94" height="90" style="fill: var(--escuro-alto)"/>
          <path class="loja-luz" d="M28 151L18 235H44L34 151Z" fill-opacity=".15" style="fill: var(--destaque)"/><path class="loja-lampada" d="M24 145a7 7 0 0 0 14 0Z" style="fill: var(--destaque)"/><path class="loja-luz" d="M61 151L51 235H77L67 151Z" fill-opacity=".15" style="fill: var(--destaque)"/><path class="loja-lampada" d="M57 145a7 7 0 0 0 14 0Z" style="fill: var(--destaque)"/><path class="loja-luz" d="M94 151L84 235H110L100 151Z" fill-opacity=".15" style="fill: var(--destaque)"/><path class="loja-lampada" d="M90 145a7 7 0 0 0 14 0Z" style="fill: var(--destaque)"/>
          <rect x="17" y="178" width="94" height="3" fill-opacity=".35" style="fill: var(--papel)"/><rect x="17" y="208" width="94" height="3" fill-opacity=".35" style="fill: var(--papel)"/>
          <rect x="24" y="160" width="12" height="18" rx="2" style="fill: var(--destaque)"/><rect x="42" y="164" width="10" height="14" rx="2" style="fill: var(--forma)"/><rect x="58" y="158" width="14" height="20" rx="2" style="fill: var(--terceiro-claro)"/><rect x="78" y="162" width="11" height="16" rx="2" style="fill: var(--papel-claro)"/><rect x="95" y="160" width="11" height="18" rx="2" style="fill: var(--destaque)"/>
          <circle cx="31" cy="200" r="7" style="fill: var(--forma)"/><circle cx="49" cy="200" r="7" style="fill: var(--destaque)"/><circle cx="67" cy="200" r="7" style="fill: var(--terceiro-claro)"/><circle cx="85" cy="200" r="7" style="fill: var(--forma)"/><circle cx="102" cy="200" r="7" style="fill: var(--destaque)"/>
          <rect x="24" y="217" width="36" height="18" style="fill: var(--forma)"/><rect x="66" y="221" width="38" height="14" style="fill: var(--destaque)"/>
          <path d="M24 232L54 150" stroke-opacity=".18" stroke-width="8" style="stroke: var(--papel-claro)"/>
          <rect x="12" y="240" width="104" height="28" style="fill: var(--forma)"/>
          <g class="loja-toldo"><rect x="0" y="98" width="20" height="28" style="fill: var(--forma)"/><circle cx="10" cy="126" r="10" style="fill: var(--forma)"/><rect x="20" y="98" width="20" height="28" style="fill: var(--papel-claro)"/><circle cx="30" cy="126" r="10" style="fill: var(--papel-claro)"/><rect x="40" y="98" width="20" height="28" style="fill: var(--forma)"/><circle cx="50" cy="126" r="10" style="fill: var(--forma)"/><rect x="60" y="98" width="20" height="28" style="fill: var(--papel-claro)"/><circle cx="70" cy="126" r="10" style="fill: var(--papel-claro)"/><rect x="80" y="98" width="20" height="28" style="fill: var(--forma)"/><circle cx="90" cy="126" r="10" style="fill: var(--forma)"/><rect x="100" y="98" width="20" height="28" style="fill: var(--papel-claro)"/><circle cx="110" cy="126" r="10" style="fill: var(--papel-claro)"/><rect x="120" y="98" width="20" height="28" style="fill: var(--forma)"/><circle cx="130" cy="126" r="10" style="fill: var(--forma)"/><rect x="140" y="98" width="20" height="28" style="fill: var(--papel-claro)"/><circle cx="150" cy="126" r="10" style="fill: var(--papel-claro)"/><rect x="160" y="98" width="20" height="28" style="fill: var(--forma)"/><circle cx="170" cy="126" r="10" style="fill: var(--forma)"/><rect x="180" y="98" width="20" height="28" style="fill: var(--papel-claro)"/><circle cx="190" cy="126" r="10" style="fill: var(--papel-claro)"/></g>
          <rect y="268" width="200" height="12" style="fill: var(--papel-escuro)"/>
          <path d="M104 268l3-18h16l3 18Z" style="fill: var(--forma)"/>
          <use href="#bananeira" x="100" y="200" width="14" height="54" style="--folha-cor:var(--terceiro-escuro)"/><use href="#bananeira" x="111" y="206" width="12" height="46" style="--folha-cor:var(--terceiro-claro)"/>
        </svg></div>
      </div>
    </div>
  </section>

  <section class="camada olhar" id="olhar" aria-labelledby="titulo-olhar" data-momento="2.7">
    <p class="rotulo">${e(t.intro.indice)}</p>
    <h2 class="frase" id="titulo-olhar" data-acende>${frase(t.intro.tituloMarcado)}</h2>
    <div class="olhar-colunas">
      <p class="lead">${e(t.intro.coluna1)}</p>
      <p class="lead">${e(t.intro.coluna2)}</p>
    </div>
    <span class="folha o-f1" aria-hidden="true"><svg viewBox="0 0 100 160"><use href="#costela"/></svg></span>
    <span class="folha o-f2" aria-hidden="true"><svg viewBox="0 0 60 200"><use href="#bananeira"/></svg></span>
    <div class="tira-az olhar-tira" aria-hidden="true"><span class="az az-arco"><i></i></span><span class="az az-sol"><i></i></span><span class="az az-quarto r1"><i></i></span><span class="az az-folha"><i></i></span><span class="az az-cheio"><i></i></span><span class="az az-meio"><i></i></span><span class="az az-arco"><i></i></span><span class="az az-sol r2"><i></i></span><span class="az az-quarto r3"><i></i></span><span class="az az-folha r2"><i></i></span><span class="az az-cheio"><i></i></span><span class="az az-meio r2"><i></i></span></div>
  </section>

  <section class="camada portfolio" id="portfolio" aria-labelledby="titulo-portfolio" data-momento="3.95">
    <div class="portfolio-topo">
      <p class="rotulo">${e(t.portfolio.indice)}</p>
      <h2 class="titulo" id="titulo-portfolio" data-palavras>${e(t.portfolio.tituloAntes)} <em>${e(t.portfolio.tituloDestaque)}</em></h2>
    </div>
    <ul class="cartas">
${cartas(t)}
    </ul>
  </section>

  <section class="camada processo" id="processo" aria-labelledby="titulo-processo" data-momento="6.8">
    <div class="processo-folha" aria-hidden="true"></div>
    <div class="processo-topo">
      <p class="rotulo">${e(t.processo.indice)}</p>
      <h2 class="titulo" id="titulo-processo" data-palavras>${marca(t.processo.tituloMarcado)}</h2>
      <p class="lead processo-resumo">${e(t.processo.resumo)}</p>
    </div>
    <div class="contador" aria-hidden="true"><span class="contador-janela"><span class="contador-fita"><span>01</span><span>02</span><span>03</span><span>04</span></span></span><span class="contador-total">/04</span></div>
    <div class="trilho">
      <div class="trilho-linha" aria-hidden="true"><div class="trilho-cheio"></div></div>
      <ol class="etapas">
        <li class="etapa" style="--giro:-.8deg"><span class="marco az az-arco" aria-hidden="true"><i></i></span><span class="fita" aria-hidden="true"></span><p class="etapa-n">01</p><h3>${e(t.processo.etapas[0].title)}</h3><p>${e(t.processo.etapas[0].text)}</p></li>
        <li class="etapa" style="--giro:.7deg"><span class="marco az az-quarto r1" aria-hidden="true"><i></i></span><span class="fita" aria-hidden="true"></span><p class="etapa-n">02</p><h3>${e(t.processo.etapas[1].title)}</h3><p>${e(t.processo.etapas[1].text)}</p></li>
        <li class="etapa" style="--giro:-.5deg"><span class="marco az az-folha" aria-hidden="true"><i></i></span><span class="fita" aria-hidden="true"></span><p class="etapa-n">03</p><h3>${e(t.processo.etapas[2].title)}</h3><p>${e(t.processo.etapas[2].text)}</p></li>
        <li class="etapa" style="--giro:.9deg"><span class="marco az az-sol" aria-hidden="true"><i></i></span><span class="fita" aria-hidden="true"></span><p class="etapa-n">04</p><h3>${e(t.processo.etapas[3].title)}</h3><p>${e(t.processo.etapas[3].text)}</p></li>
      </ol>
    </div>
  </section>

  <div class="faixa-vira" aria-hidden="true"></div>
  <div class="inundacao" aria-hidden="true"></div>
 </div>
</div>

<section class="secao incluido" id="incluido" aria-labelledby="titulo-incluido">
  <p class="rotulo">${e(t.investimento.incluiNoPlano)}</p>
  <h2 class="titulo" id="titulo-incluido" data-palavras>${marca(t.investimento.incluidoTituloMarcado)}</h2>
  <ul class="bento">
    <li class="b-papel" style="--giro:-.8deg"><h3>${e(t.investimento.incluido[0].title)}</h3><p>${e(t.investimento.incluido[0].text)}</p><span class="fita" aria-hidden="true"></span></li>
    <li class="b-noite" style="--giro:.6deg"><h3>${e(t.investimento.incluido[1].title)}</h3><p>${e(t.investimento.incluido[1].text)}</p></li>
    <li class="b-folha" style="--giro:-.4deg"><h3>${e(t.investimento.incluido[2].title)}</h3><p>${e(t.investimento.incluido[2].text)}</p><span class="fita fita--d" aria-hidden="true"></span></li>
    <li class="b-urucum" style="--giro:.7deg"><h3>${e(t.investimento.incluido[3].title)}</h3><p>${e(t.investimento.incluido[3].text)}</p></li>
    <li class="b-papel garantia" style="--giro:-.5deg"><span class="garantia-n" aria-hidden="true">30</span><div><h3>${e(t.investimento.incluido[4].title)}</h3><p>${e(t.investimento.incluido[4].text)}</p></div></li>
    <li class="b-noite dono" style="--giro:1deg"><h3>${e(t.investimento.incluido[5].title)}</h3><p>${e(t.investimento.incluido[5].text)}</p><span class="fita fita--meio" aria-hidden="true"></span></li>
  </ul>
  <div class="incluido-cobre" aria-hidden="true"></div>
</section>

<section class="secao investimento" id="investimento" aria-labelledby="titulo-investimento">
  <span class="folha i-f1" aria-hidden="true"><svg viewBox="0 0 100 160"><use href="#costela"/></svg></span>
  <span class="folha i-f2" aria-hidden="true"><svg viewBox="0 0 60 200"><use href="#bananeira"/></svg></span>
  <div class="secao-topo centro">
    <p class="rotulo centro">${e(t.investimento.indice)}</p>
    <h2 class="titulo" id="titulo-investimento" data-palavras>${marca(t.investimento.tituloMarcado)}</h2>
    <p class="lead">${e(t.investimento.resumo)}</p>
  </div>
  <ol class="precos">
    <li class="preco">
      <article class="preco-frente" aria-labelledby="pacote-essencial">
        <div class="preco-cabeca" aria-hidden="true"><span class="az az-sol"><i></i></span><span class="az az-quarto r1"><i></i></span><span class="az az-arco"><i></i></span><span class="az az-folha"><i></i></span><span class="az az-cheio"><i></i></span><span class="az az-meio"><i></i></span></div>
        <div class="preco-corpo">
          <p class="preco-ey">${e(t.investimento.pacotes[0].eyebrow)}</p>
          <h3 id="pacote-essencial">${e(t.investimento.pacotes[0].name)}</h3>
          ${valor(t, t.investimento.pacotes[0].launch)}
          <p class="preco-pp">${e(t.investimento.porProjeto)}</p>
          <hr>
          <p class="preco-rot">${e(t.investimento.entregaRotulo)}</p>
          <p class="preco-prazo">${e(t.investimento.pacotes[0].entrega)}</p>
          <p class="preco-desc">${e(t.investimento.pacotes[0].description)}</p>
          <p class="preco-rot preco-rot--itens">${e(t.investimento.incluiNoPlano)}</p>
          <ul class="preco-itens">${li(t.investimento.pacotes[0].items)}</ul>
          <a class="botao botao--linha" href="#formulario" data-tipo="0">${e(t.investimento.cta)}</a>
        </div>
      </article>
    </li>
    <li class="preco preco--destaque">
      <article class="preco-frente" aria-labelledby="pacote-negocio">
        <div class="preco-cabeca" aria-hidden="true"><span class="az az-cheio"><i></i></span><span class="az az-arco"><i></i></span><span class="az az-quarto r1"><i></i></span><span class="az az-sol"><i></i></span><span class="az az-folha"><i></i></span><span class="az az-arco"><i></i></span></div>
        <div class="preco-corpo">
          <p class="preco-ey">${e(t.investimento.pacotes[1].eyebrow)}</p>
          <h3 id="pacote-negocio">${e(t.investimento.pacotes[1].name)}</h3>
          ${valor(t, t.investimento.pacotes[1].launch)}
          <p class="preco-pp">${e(t.investimento.porProjeto)}</p>
          <hr>
          <p class="preco-rot">${e(t.investimento.entregaRotulo)}</p>
          <p class="preco-prazo">${e(t.investimento.pacotes[1].entrega)}</p>
          <p class="preco-desc">${e(t.investimento.pacotes[1].description)}</p>
          <p class="preco-rot preco-rot--itens">${e(t.investimento.incluiNoPlano)}</p>
          <ul class="preco-itens">${li(t.investimento.pacotes[1].items)}</ul>
          <a class="botao botao--acento" href="#formulario" data-tipo="1">${e(t.investimento.cta)}</a>
        </div>
      </article>
    </li>
    <li class="preco">
      <article class="preco-frente" aria-labelledby="pacote-profissional">
        <div class="preco-cabeca" aria-hidden="true"><span class="az az-arco"><i></i></span><span class="az az-meio r2"><i></i></span><span class="az az-sol"><i></i></span><span class="az az-quarto r3"><i></i></span><span class="az az-folha r2"><i></i></span><span class="az az-cheio"><i></i></span></div>
        <div class="preco-corpo">
          <p class="preco-ey">${e(t.investimento.pacotes[2].eyebrow)}</p>
          <h3 id="pacote-profissional">${e(t.investimento.pacotes[2].name)}</h3>
          ${valor(t, t.investimento.pacotes[2].launch)}
          <p class="preco-pp">${e(t.investimento.porProjeto)}</p>
          <hr>
          <p class="preco-rot">${e(t.investimento.entregaRotulo)}</p>
          <p class="preco-prazo">${e(t.investimento.pacotes[2].entrega)}</p>
          <p class="preco-desc">${e(t.investimento.pacotes[2].description)}</p>
          <p class="preco-rot preco-rot--itens">${e(t.investimento.incluiNoPlano)}</p>
          <ul class="preco-itens">${li(t.investimento.pacotes[2].items)}</ul>
          <a class="botao botao--linha" href="#formulario" data-tipo="2">${e(t.investimento.cta)}</a>
        </div>
      </article>
    </li>
  </ol>

  <div class="condicoes" data-condicoes>
    <div class="condicao condicao--prazo"><p class="rotulo-p">${e(t.investimento.prazoRotulo)}</p><p class="condicao-frase">${e(t.investimento.prazoNota)}</p></div>
    <div class="condicao condicao--pagamento"><p class="rotulo-p">${e(t.investimento.pagamentoRotulo)}</p>${parcelas(t)}<p class="pagamento">${e(t.investimento.pagamento)}</p></div>
  </div>

  <div class="escopo" data-fila>
    <div class="escopo-bloco"><h3>${e(t.investimento.escopoIncluidoTitulo)}</h3><ul>${li(t.investimento.escopoIncluido)}</ul></div>
    <div class="escopo-bloco"><h3>${e(t.investimento.escopoOrcamentoTitulo)}</h3><ul>${li(t.investimento.escopoOrcamento)}</ul></div>
  </div>

  <div class="avulsos" data-fila>
${t.extras.reparo.ativo ? `    <article class="reparo" aria-labelledby="titulo-reparo">
      <p class="rotulo-p">${e(t.extras.reparo.rotulo)}</p>
      <h3 id="titulo-reparo">${e(t.extras.reparo.titulo)}</h3>
      <p class="reparo-preco"><strong>${e(t.extras.reparo.preco)}</strong><span>${e(t.extras.reparo.prazo)}</span></p>
      <p>${e(t.extras.reparo.texto)}</p>
      <p>${e(t.extras.reparo.abatimento)}</p>
      <p class="miudo">${e(t.extras.reparo.nota)}</p>
      <a class="botao botao--linha botao--compacto" href="#formulario">${e(t.extras.pedir)}${e(t.extras.reparo.titulo)}</a>
    </article>` : ""}
    <div class="extras">
      <p class="rotulo">${e(t.extras.indice)}</p>
      <h3>${e(t.extras.titulo)}</h3>
      <p class="miudo">${e(t.extras.resumo)}</p>
      <ul class="extras-lista">${extrasLista(t)}</ul>
    </div>
  </div>

  <div class="investimento-rodape miudo" data-fila>
    <p>${e(t.servicos.nota)} <a href="#formulario" data-tipo="3">${e(t.servicos.notaLink)}</a></p>
    <p>${e(t.extras.nota)}</p>
    <p>${e(t.investimento.nota)}</p>
  </div>
</section>

<section class="secao sobre" id="sobre" aria-labelledby="titulo-sobre">
  <span class="folha s-f1" aria-hidden="true"><svg viewBox="0 0 100 160"><use href="#costela"/></svg></span>
  <span class="folha s-f2" aria-hidden="true"><svg viewBox="0 0 60 200"><use href="#bananeira"/></svg></span>
  <p class="rotulo centro">${e(t.sobre.indice)}</p>
  <h2 class="frase" id="titulo-sobre" data-acende>${frase(t.sobre.tituloMarcado)}</h2>
  <div class="sobre-linha" aria-hidden="true"><span class="sobre-pilula"></span><span class="sobre-fio rasgado"></span></div>
  <div class="sobre-colunas" data-fila>
    <p class="lead">${e(t.sobre.paragrafo1)}</p>
    <p class="lead">${e(t.sobre.paragrafo2)}</p>
  </div>
  <p class="assinatura" data-fila><span class="assinatura-marca"><svg aria-hidden="true"><use href="#simbolo"/></svg><span><b>Varanda</b> Estúdio Web</span></span><span class="mono">${e(t.sobre.assinaturaLocal)}</span></p>
</section>

<section class="secao duvidas" id="duvidas" aria-labelledby="titulo-duvidas">
  <div class="duvidas-lado">
    <p class="rotulo">${e(t.faq.indice)}</p>
    <h2 class="titulo" id="titulo-duvidas" data-palavras>${marca(t.faq.tituloMarcado)}</h2>
    <h3>${e(t.faq.fechamentoTitulo)}</h3>
    <p class="miudo">${e(t.faq.fechamentoTexto)}</p>
    <a class="botao botao--linha" href="#formulario">${e(t.faq.fechamentoBotao)}</a>
  </div>
  <div class="duvidas-lista">${duvidas(t)}</div>
</section>

<section class="secao contato" id="contato" aria-labelledby="titulo-contato">
  <div class="contato-luz" aria-hidden="true"></div>
  <span class="folha c-f1" aria-hidden="true"><svg viewBox="0 0 100 160"><use href="#costela"/></svg></span>
  <span class="folha c-f2" aria-hidden="true"><svg viewBox="0 0 100 160"><use href="#costela"/></svg></span>
  <div class="contato-arte" aria-hidden="true">
    <div class="sp ct-simbolo">
      <div class="sp-sol-caixa"><span class="sp-sol"></span></div>
      <svg class="sp-arco" viewBox="13.2 12.2 37.6 22.8"><path d="M16 35V24a9 9 0 0 1 9-9h14a9 9 0 0 1 9 9v11" fill="none" stroke-width="5.6" stroke-linejoin="round"/></svg>
      <span class="sp-piso"></span>
      <span class="sp-fita sp-fita--e"></span><span class="sp-fita sp-fita--d"></span>
    </div>
  </div>
  <p class="rotulo centro">${e(t.contato.indice)}</p>
  <h2 class="titulo" id="titulo-contato" data-palavras>${e(t.contato.tituloAntes)} <em>${e(t.contato.tituloDestaque)}</em></h2>
  <p class="lead" data-fila>${e(t.contato.resumo)}</p>
  <div class="acoes" data-fila>
    <a class="botao botao--acento" href="#formulario">${e(t.hero.ctaPrimario)} <span class="seta" aria-hidden="true">→</span></a>
    <a class="botao botao--linha" href="${e(zap)}" target="_blank" rel="noopener noreferrer">${e(t.contato.whatsappLabel)}<span class="so-leitor"> (${e(t.contato.whatsappAria)})</span></a>
  </div>

  <div class="tira-az contato-tira" aria-hidden="true"><span class="az az-arco"><i></i></span><span class="az az-sol"><i></i></span><span class="az az-quarto r1"><i></i></span><span class="az az-folha"><i></i></span><span class="az az-cheio"><i></i></span><span class="az az-meio"><i></i></span><span class="az az-arco"><i></i></span><span class="az az-sol r2"><i></i></span><span class="az az-quarto r3"><i></i></span><span class="az az-folha r2"><i></i></span><span class="az az-cheio"><i></i></span><span class="az az-meio r2"><i></i></span><span class="az az-arco"><i></i></span><span class="az az-sol"><i></i></span><span class="az az-quarto r1"><i></i></span><span class="az az-folha"><i></i></span><span class="az az-cheio"><i></i></span><span class="az az-meio"><i></i></span></div>

  <div class="contato-grade">
    <div class="canais" data-fila>
      <p class="canal"><span>${e(t.contato.emailLabel)}</span><a href="mailto:${emailContato}">${emailContato}</a></p>
      <p class="canal"><span>${e(t.contato.whatsappLabel)}</span><a href="${e(zap)}" target="_blank" rel="noopener noreferrer">wa.me/${whatsappNumero}<span class="so-leitor"> (${e(t.contato.whatsappAria)})</span></a></p>
    </div>
    <form class="formulario" id="formulario" data-fila>
      <div class="campo"><label for="f-nome">${e(t.contato.campoNome)}</label><input id="f-nome" name="name" type="text" autocomplete="name" required placeholder="${e(t.contato.campoNomePlaceholder)}"></div>
      <div class="campo"><label for="f-negocio">${e(t.contato.campoNegocio)} <span class="miudo">(${e(t.contato.opcional)})</span></label><input id="f-negocio" name="business" type="text" autocomplete="organization" placeholder="${e(t.contato.campoNegocioPlaceholder)}"></div>
      <div class="campo"><label for="f-email">${e(t.contato.campoEmail)} <span class="miudo">(${e(t.contato.opcional)})</span></label><input id="f-email" name="email" type="email" autocomplete="email"></div>
      <div class="campo"><label for="f-whats">${e(t.contato.campoWhatsapp)}</label><input id="f-whats" name="phone" type="tel" autocomplete="tel" required placeholder="${e(t.contato.campoWhatsappPlaceholder)}"></div>
      <div class="campo campo--largo"><label for="f-tipo">${e(t.contato.campoTipo)}</label>
        <select id="f-tipo" name="siteType"><option value="">${e(t.contato.campoTipoPlaceholder)}</option>${t.contato.tipos.map((x) => `<option>${e(x)}</option>`).join("")}</select></div>
      <div class="campo campo--largo"><label for="f-resumo">${e(t.contato.campoResumo)}</label><textarea id="f-resumo" name="summary" rows="5" required placeholder="${e(t.contato.campoResumoPlaceholder)}"></textarea></div>
      <label class="consentimento"><input name="consent" type="checkbox" required><span>${e(t.contato.consentimento)} <a href="${e(t.privacyPath)}" target="_blank" rel="noopener noreferrer">${e(t.contato.consentimentoLink)}</a>.</span></label>
      <button class="botao botao--acento" type="submit">${e(t.contato.botao)} <span class="seta" aria-hidden="true">→</span></button>
      <p class="form-dica">${e(t.contato.dica)}</p>
      <p class="form-status" id="form-status" role="status" aria-live="polite"></p>
    </form>
  </div>
</section>
</main>

<a class="zap" href="${e(zap)}" target="_blank" rel="noreferrer">${ICONE_WHATSAPP}<span class="so-leitor">${e(t.nav.flutuante)}</span></a>

<footer class="rodape">
  <div>
    <a class="rodape-marca" href="#inicio" aria-label="${e(t.rodape.voltarInicio)}"><svg aria-hidden="true"><use href="#simbolo"/></svg><span><b>Varanda</b> Estúdio Web</span></a>
    <p class="rodape-frase">${e(t.rodape.frase)}</p>
  </div>
  <div class="rodape-links">
    <a href="mailto:${emailContato}">${emailContato}</a>
    <a href="${e(t.privacyPath)}">${e(t.rodape.privacidade)}</a>
    <a href="#inicio">${e(t.rodape.voltarTopo)}</a>
  </div>
  <div class="rodape-base"><span>${e(t.rodape.local)}</span><span>${e(t.rodape.direitos)}</span></div>
</footer>
`;
}
