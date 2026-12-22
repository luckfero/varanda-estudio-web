# -*- coding: utf-8 -*-
"""Gera os arquivos de assinatura da marca, com o nome em CONTORNO.

IDENTIDADE COLAGEM TROPICAL (21/12/2026). A marca escrita agora e
"Varanda Estudio Web" em Schibsted Grotesk: "Varanda" no peso 800 e
"Estudio Web" no 400, mesmo corpo, entreletra -0,01em, como no cabecalho da
home (varanda/estudos/home-animada/colagem/site/css/home.css, .topo-marca).
O desenho do simbolo e a geometria de 28/08/2026 e NAO mudou; mudaram as
cores. A versao de agosto, em Kode Mono e ambar, esta guardada em
varanda/estudio/marca/identidade-agosto-2026/.

POR QUE EM CONTORNO. A Schibsted nao esta instalada em sistema nenhum, entao
texto cairia em outra fonte. Convertido em curva, o arquivo sai igual em
qualquer lugar, inclusive em grafica.

COMO RODAR, da raiz do projeto:
    python scripts/gerar-assinatura.py

DEPENDE de `fontTools`. A fonte da marca e um woff2 VARIAVEL (eixo wght), que o
fontTools so le com o modulo `brotli`. Se ele nao estiver instalado, este
script monta sozinho um substituto que chama o `zlib.brotliDecompressSync` do
Node (que ja vem com o Node), sem instalar nada. Para o peso, a fonte variavel
e instanciada em wght 800 e 400 com `fontTools.varLib.instancer`.

A fonte vem de `varanda/estudos/home-animada/colagem/site/fontes/`, a mesma que
a home carrega. Outro lugar: variavel de ambiente FONTE_SCHIBSTED.

REGERAR e obrigatorio se a tipografia ou as cores da marca mudarem. Estes
arquivos nao se atualizam sozinhos.
"""
import os, pathlib, re, subprocess, sys, types

try:
    import brotli  # noqa: F401
except ImportError:
    def _node(modo, dados):
        js = ("const z=require('zlib');const c=[];process.stdin.on('data',d=>c.push(d));"
              "process.stdin.on('end',()=>process.stdout.write(z.brotli%sSync(Buffer.concat(c))))" % modo)
        return subprocess.run(["node", "-e", js], input=bytes(dados),
                              capture_output=True, check=True).stdout
    _b = types.ModuleType("brotli")
    _b.decompress = lambda d: _node("Decompress", d)
    _b.compress = lambda d, *a, **k: _node("Compress", d)
    sys.modules["brotli"] = _b

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.misc.transform import Transform

RAIZ = pathlib.Path(__file__).resolve().parent.parent
FONTE = pathlib.Path(os.environ.get("FONTE_SCHIBSTED") or (
    RAIZ.parent.parent / "estudos/home-animada/colagem/site/fontes/schibsted-grotesk-latin-wght-normal.woff2"))
DESTINO = RAIZ / "public/marca"

# A paleta da Colagem tropical (tokens do home.css)
NOITE, PAPEL, MANGA, URUCUM_TITULO = "#15235c", "#f2e6cc", "#f6b826", "#c93820"


def instancia(peso):
    return instantiateVariableFont(TTFont(FONTE), {"wght": peso}, inplace=False)


def contorno(fonte, texto, corpo, x, baseline, tracking=0.0):
    """Devolve (dados do path, largura desenhada).

    A fonte tem o eixo Y para CIMA e o SVG tem para BAIXO. A escala negativa em
    Y faz a virada e a translacao poe a linha de base na coordenada pedida.
    A entreletra entra DEPOIS de cada glifo, inclusive do espaco.
    """
    upm = fonte["head"].unitsPerEm
    cmap = fonte.getBestCmap()
    gs = fonte.getGlyphSet()
    hmtx = fonte["hmtx"]
    escala = corpo / upm
    saida = SVGPathPen(gs)
    cursor = x
    for ch in texto:
        if ord(ch) not in cmap:
            raise SystemExit("glifo ausente: %r" % ch)
        nome = cmap[ord(ch)]
        gs[nome].draw(TransformPen(saida, Transform(escala, 0, 0, -escala, cursor, baseline)))
        cursor += hmtx[nome][0] * escala + tracking
    return saida.getCommands(), cursor - x - (tracking if texto else 0), cursor


# A soleira, na geometria canonica de 64 unidades de `public/marca/simbolo.svg`.
SOLEIRA = """  <path d="M16 35V24a9 9 0 0 1 9-9h14a9 9 0 0 1 9 9v11"
        fill="none" stroke="{traco}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M12 49h40" fill="none" stroke="{traco}" stroke-width="5" stroke-linecap="round"/>
  <path d="M24 46.5a8 8 0 0 1 16 0Z" fill="{luz}"/>"""

# Medidas do cabecalho da home (corpo 20px, simbolo 42px, vao 12px), levadas
# para a escala do simbolo de 64: corpo 20*64/42, vao 12*64/42.
CORPO = round(20 * 64 / 42, 2)          # 30.48
VAO = round(12 * 64 / 42, 2)            # 18.29
TRACK = -0.01 * CORPO                   # entreletra -0,01em
X_TEXTO = 64 + VAO

negrito, normal = instancia(800), instancia(400)
cap = negrito["OS/2"].sCapHeight / negrito["head"].unitsPerEm * CORPO
BASE = round(33 + cap / 2, 2)           # texto centrado no eixo do simbolo (y 33)

d_var, larg_var, fim_var = contorno(negrito, "Varanda", CORPO, X_TEXTO, BASE, TRACK)
espaco = normal["hmtx"][normal.getBestCmap()[32]][0] / normal["head"].unitsPerEm * CORPO + TRACK
d_est, larg_est, fim_est = contorno(normal, "Estúdio Web", CORPO, fim_var + espaco, BASE, TRACK)
LARGURA = round(fim_est - TRACK + 6)

CABECA = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {L} 64" width="{L}" height="64" role="img" aria-label="Varanda Estúdio Web">
  <title>Varanda Estúdio Web</title>
  <!-- ASSINATURA HORIZONTAL: a soleira mais o nome.

       {ONDE}

       O NOME E CONTORNO, NAO TEXTO, e por isso este arquivo nao depende de
       nenhuma fonte estar instalada. Os caminhos sao os glifos da Schibsted
       Grotesk: "Varanda" no peso 800 e "Estúdio Web" no 400, mesmo corpo,
       entreletra de menos 0,01em, convertidos em curva.

       NAO EDITE A MAO. Regerado por scripts/gerar-assinatura.py, que e onde
       moram as medidas e a razao de cada cor. -->
"""


def montar(arquivo, traco, luz, cor_nome, onde):
    svg = (CABECA.format(L=LARGURA, ONDE=onde)
           + SOLEIRA.format(traco=traco, luz=luz)
           + '\n  <path d="%s" fill="%s"/>\n  <path d="%s" fill="%s"/>\n</svg>\n'
           % (d_var, cor_nome, d_est, cor_nome))
    # Comentario XML nao aceita dois hifens seguidos: o navegador nao faz o
    # parse, nao renderiza nada e nao avisa. Regra 9.12.
    for c in re.findall(r"<!--.*?-->", svg, re.S):
        if "--" in c[4:-3]:
            raise SystemExit("comentario com dois hifens seguidos em " + arquivo)
    (DESTINO / arquivo).write_text(svg, encoding="utf-8")
    print("  %-26s %d x 64" % (arquivo, LARGURA))


montar("assinatura.svg", NOITE, URUCUM_TITULO, NOITE,
       """Versao para PAPEL e qualquer fundo claro.

       Traco e nome em azul-noite #15235c (11,89:1 sobre o papel #f2e6cc).
       O sol sai em urucum-titulo #c93820, que mede 4,17:1 sobre o papel e
       passa os 3:1 de elemento grafico. A MANGA #f6b826 NAO serve aqui: mede
       1,44:1 sobre papel. Sobre branco puro o urucum-titulo mede ainda mais.""")

montar("assinatura-claro.svg", PAPEL, MANGA, PAPEL,
       """Versao para FUNDO ESCURO (o azul-noite #15235c).

       Traco e nome em papel #f2e6cc (11,89:1 sobre o noite) e o sol em manga
       #f6b826 (8,27:1 sobre o noite). Sao os mesmos valores que a home usa
       nas mesmas funcoes.""")

print("  Varanda %.1fpx, Estudio Web %.1fpx, corpo %.2f, baseline %.2f"
      % (larg_var, larg_est, CORPO, BASE))
