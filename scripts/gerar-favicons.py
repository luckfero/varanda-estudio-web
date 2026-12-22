# -*- coding: utf-8 -*-
"""Regera os favicons raster a partir da geometria da marca.

Colagem tropical (21/12/2026). O `favicon.svg` troca de cor conforme o tema da
aba, e PNG nao faz isso. Entao todo raster carrega o PROPRIO CHAO: papel e
manga sobre o azul-noite da marca. Um ladrilho escuro se le em qualquer lugar,
sobre barra de abas clara ou escura e sobre o branco do resultado de busca.
Transparente nao: depende da cor de quem hospeda, e essa nao se sabe daqui.
(Historia: ate 09/09/2026 saiam em tinta escura sobre transparente, e a aba
escura mostrava um borrao preto.)

  favicon.ico, favicon-48, favicon-96   papel e manga sobre o noite.
  apple-touch-icon                     idem. O iOS compoe o icone na tela
      inicial e PNG transparente sai com fundo PRETO, entao este precisa de
      fundo proprio. O iOS arredonda a quina sozinho: o quadrado aqui e reto.

COMO RODAR, da raiz do projeto:  python scripts/gerar-favicons.py
Precisa do Pillow (para o .ico) e do Chrome; nada de websocket.
DEPOIS: subir o `?v=` em `app/raiz.tsx`, senao nao chega em quem ja visitou.
"""
import os, pathlib, subprocess
from PIL import Image

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
RAIZ = pathlib.Path(__file__).resolve().parent.parent
PUB = RAIZ / "public"
TMP = pathlib.Path(os.environ.get("TEMP", ".")) / "favicons"

def foto(html, largura, altura, destino, tmp, transparente=True):
    """Fotografa um HTML com o Chrome sem janela e grava o PNG.

    Troca do modulo `websocket` (CDP), que nao esta em todo computador, pela
    linha de comando: `--screenshot` com `--default-background-color=00000000`
    entrega PNG com transparencia de verdade, e `--mute-audio` mantem tudo
    mudo. O tamanho da janela e o tamanho da peca.
    """
    tmp.mkdir(parents=True, exist_ok=True)
    alvo = tmp / "peca.html"
    alvo.write_text(html, encoding="utf-8")
    if pathlib.Path(destino).exists():
        pathlib.Path(destino).unlink()
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--mute-audio", "--hide-scrollbars",
                    "--force-device-scale-factor=1", "--default-background-color=00000000",
                    "--window-size=%d,%d" % (largura, altura),
                    "--user-data-dir=%s" % (tmp / "perfil"),
                    "--screenshot=%s" % destino, alvo.as_uri()],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
    if not pathlib.Path(destino).exists():
        raise SystemExit("o Chrome nao gerou " + str(destino))
    return pathlib.Path(destino).stat().st_size

NOITE, PAPEL, MANGA = "#15235c", "#f2e6cc", "#f6b826"

# A geometria canonica, a mesma de marca/simbolo.svg e do componente ArcoMark.
GEO = """<path d="M16 35V24a9 9 0 0 1 9-9h14a9 9 0 0 1 9 9v11" fill="none"
      stroke="{t}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M12 49h40" fill="none" stroke="{t}" stroke-width="5" stroke-linecap="round"/>
  <path d="M24 46.5a8 8 0 0 1 16 0Z" fill="{s}"/>"""

# (saida, lado, traco, sol, fundo)
PECAS = [
    ("favicon-96.png", 96, PAPEL, MANGA, NOITE),
    ("favicon-48.png", 48, PAPEL, MANGA, NOITE),
    ("apple-touch-icon.png", 180, PAPEL, MANGA, NOITE),
]
ICO = [16, 32, 48]


def render(lado, traco, sol, fundo, destino):
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">%s</svg>'
           % GEO.format(t=traco, s=sol))
    html = ("""<!doctype html><meta charset="utf-8"><style>
      html,body{margin:0;padding:0;background:%s}
      svg{display:block;width:%dpx;height:%dpx}</style>%s""" % (fundo, lado, lado, svg))
    return foto(html, lado, lado, destino, TMP)


for nome, lado, traco, sol, fundo in PECAS:
    n = render(lado, traco, sol, fundo, PUB / nome)
    print("  %-24s %3dpx  %5.1f KB  sobre %s" % (nome, lado, n / 1024, fundo))
# O .ico guarda varios tamanhos num arquivo so. O Pillow REAMOSTRA a imagem que
# recebe para cada tamanho da lista, entao quem entra tem que ser a MAIOR.
maior = TMP / "ico-maior.png"
render(max(ICO), PAPEL, MANGA, NOITE, maior)
Image.open(maior).convert("RGBA").save(PUB / "favicon.ico", format="ICO", sizes=[(l, l) for l in ICO])
print("  %-24s %s  %5.1f KB" % ("favicon.ico", "+".join(str(l) for l in ICO),
      (PUB / "favicon.ico").stat().st_size / 1024))
