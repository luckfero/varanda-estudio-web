# A marca

> **Os arquivos descritos aqui moram em `public/marca/`**, que é servida no
> site de propósito: a assinatura de e-mail aponta para lá. Este LEIA-ME
> morava junto e saiu em 21/10/2026, porque `public/` inteira vai para o ar
> e ele respondia em `varandaestudioweb.com/marca/LEIA-ME.md`, com notas
> internas. Nas tabelas abaixo, nome solto é arquivo de `public/marca/`
> (`favicon.*` e `apple-touch-icon.png` ficam em `public/`).
> Atualizado em 21/12/2026 para a identidade Colagem tropical.

**A soleira:** uma cobertura que não encosta, um piso mais largo que ela, e o
sol nascendo entre os dois. Desenhada em 27/08/2026 junto com a identidade de
agosto. **O desenho não mudou** na identidade Colagem tropical (21/12/2026):
mudaram as cores e o nome escrito.

**A folga entre a perna e o piso é a ideia inteira.** Arco que encosta no chão
é uma porta. Cobertura suspensa sobre um piso é uma varanda. Quem "consertar" o
desenho encostando as pernas apaga o motivo dele existir.

## Qual arquivo usar

| Onde | Arquivo |
| --- | --- |
| Proposta em PDF, documento, papel timbrado | `assinatura.svg` |
| O mesmo, sobre fundo escuro | `assinatura-claro.svg` |
| Assinatura de e-mail | `assinatura-1200.png` ou `assinatura-claro-1200.png` |
| Foto de perfil: WhatsApp Business, LinkedIn, Instagram | `perfil-512.png` |
| Foto de perfil onde a moldura já é escura | `perfil-claro-512.png` |
| Selo: o símbolo dentro da pastilha, cor literal | `selo.svg` |
| O mesmo, invertido, para moldura escura | `selo-claro.svg` |
| Símbolo isolado, dentro da página | `simbolo.svg` |
| Símbolo isolado, sobre fundo escuro, fora da página | `simbolo-claro.svg` |
| O mesmo em PNG | `simbolo-512.png` e `simbolo-claro-512.png` |
| Aba do navegador | `favicon.svg` (mais `favicon.ico`, `favicon-48.png`, `favicon-96.png` e `apple-touch-icon.png`) |

Os `.svg` são os mestres: escalam sem perder qualidade e são o que se manda
para gráfica ou para quem for diagramar. Os `.png` existem porque rede social e
cliente de e-mail não aceitam SVG, e **são derivados**: quem manda é o SVG.

## Três coisas para não esquecer

**A geometria vive em dois lugares.** Estes arquivos e o componente `ArcoMark`
em `app/icons.tsx`, que é o que a página usa. **Mudou um, muda o outro.**
(Conferir se o componente já usa as cores novas.)

**O `simbolo.svg` pinta por `currentColor`, e isso só funciona com o SVG
embutido na página.** Como `img`, como `background-image` ou como favicon o
arquivo é documento isolado, `currentColor` cai em preto, e sobre fundo escuro
a marca some. Nesses lugares vai o `selo.svg`, o `simbolo-claro.svg` ou um PNG,
que têm cor literal. O sol do `simbolo.svg` herda a variável CSS `--marca-luz`.

**Nada aqui se edita à mão.** As assinaturas saem de
`scripts/gerar-assinatura.py`, os PNG de `scripts/gerar-pngs-marca.py`, os
favicons de `scripts/gerar-favicons.py` e a pasta de entrega de
`scripts/gerar-png-entrega.py`. Rodar nessa ordem depois de qualquer mudança de
geometria, cor ou tipografia. `selo.svg`, `selo-claro.svg`, `simbolo.svg`,
`simbolo-claro.svg` e `favicon.svg` são escritos à mão (só as cores mudam).

## O nome é contorno, não texto

O nome escrito é **"Varanda" em Schibsted Grotesk 800 e "Estúdio Web" em
Schibsted Grotesk 400**, mesmo corpo, entreletra de -0,01em, como no cabeçalho
da home. A Schibsted não está instalada em sistema nenhum, então o texto
sempre cairia para outra fonte. Por isso os glifos são curvas: a assinatura
sai idêntica em qualquer máquina, inclusive em gráfica. O custo é que o
arquivo não se atualiza sozinho quando a tipografia muda: precisa rodar o
script de novo. A licença da Schibsted é a OFL, que permite isso; o texto dela
está em `fontes/LICENCAS/` da home da Colagem.

O `gerar-assinatura.py` lê a fonte de
`varanda/estudos/home-animada/colagem/site/fontes/` (woff2 variável). O módulo
`brotli`, que o fontTools exige para woff2, não está instalado neste
computador: o script monta um substituto sozinho usando o `zlib` do Node, sem
instalar nada.

## As cores

| | Fundo claro (papel) | Fundo escuro (café) |
| --- | --- | --- |
| Traço e nome | `#2b1a12` (café) | `#f3e9d8` (papel) |
| Sol | `#b74a22` (terracota-título) | `#f6a463` (argila) |
| Pastilha do selo | `#f3e9d8` (selo-claro) | `#2b1a12` (selo) |

Contraste medido (WCAG): papel sobre café 13,86:1; argila sobre café 8,27:1;
terracota-título sobre papel 4,35:1, que passa os 3:1 de elemento gráfico.

**A argila não é o sol sobre fundo claro, e isso é regra.** O `#f6a463` mede
1,68:1 sobre o papel. Sobre papel o sol é terracota-título. A argila só vive sobre
o café.

## Por que meio sol, e não um círculo

A primeira versão tinha o sol inteiro dentro do arco. Em 16 pixels, que é o
tamanho real de uma aba de navegador, o círculo fechava o vão e a marca lia
como cadeado. A meia-lua nascendo do piso mantém o vão aberto em cima.

## Trocar o desenho ou a cor exige subir o `?v=`

O navegador guarda favicon num índice próprio, fora do cache HTTP, e ignora
`Cache-Control`. Mudar o favicon sem subir o número em `app/raiz.tsx` **não
chega em ninguém que já visitou o site**. Estava em `?v=6` antes da Colagem
tropical e precisa subir para `?v=7` quando o site for publicado com a marca
nova.

## A identidade de agosto

A versão em Kode Mono, âmbar `#e8a33c` e chão `#14110e` (28/08/2026) está
guardada em `varanda/estudio/marca/identidade-agosto-2026/`, com o manual e os
PNG de então. A Kola (Indian Type Foundry), que passou por aqui em 09/09/2026,
voltou no mesmo dia por causa da licença, que proíbe obra derivada do arquivo
da fonte e portanto o contorno do logotipo; a Schibsted é OFL e não tem essa
restrição.
