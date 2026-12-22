# -*- coding: utf-8 -*-
"""Regera os PNG da marca a partir dos SVG, com fundo TRANSPARENTE.

Colagem tropical (21/12/2026). Os PNG existem porque rede social e cliente de
e-mail nao aceitam SVG. Eles sao derivados: quem manda e o SVG, e nenhum deles
deve ser editado a mao.

O `simbolo.svg` pinta por currentColor, que fora da pagina cai em preto. Aqui
ele e embutido num HTML que declara a cor do traco (azul-noite #15235c) e a do
sol (urucum-titulo #c93820), e por isso o PNG sai na tinta certa.

COMO RODAR, da raiz do projeto:  python scripts/gerar-pngs-marca.py
Nao precisa de nenhum modulo alem da biblioteca padrao: o Chrome sem janela
fotografa pela linha de comando.
"""
import os, pathlib, subprocess

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
RAIZ = pathlib.Path(__file__).resolve().parent.parent
MARCA = RAIZ / "public/marca"
TMP = pathlib.Path(os.environ.get("TEMP", ".")) / "marca-png"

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

NOITE, URUCUM_TITULO = "#15235c", "#c93820"

# arquivo de origem, saida, largura, cor herdada e luz (para o currentColor)
PECAS = [
    ("assinatura.svg",       "assinatura-1200.png",       1200, None, None),
    ("assinatura-claro.svg", "assinatura-claro-1200.png", 1200, None, None),
    ("selo.svg",             "perfil-512.png",             512, None, None),
    ("selo.svg",             "perfil-256.png",             256, None, None),
    ("selo-claro.svg",       "perfil-claro-512.png",       512, None, None),
    ("simbolo.svg",          "simbolo-512.png",            512, NOITE, URUCUM_TITULO),
    ("simbolo.svg",          "simbolo-256.png",            256, NOITE, URUCUM_TITULO),
    ("simbolo-claro.svg",    "simbolo-claro-512.png",      512, None, None),
]

for origem, saida, largura, cor, luz in PECAS:
    svg = (MARCA / origem).read_text(encoding="utf-8")
    # a proporcao vem do proprio viewBox, para o PNG nunca distorcer
    vb = svg.split('viewBox="')[1].split('"')[0].split()
    altura = round(largura * float(vb[3]) / float(vb[2]))
    estilo = ("color:%s;--marca-luz:%s;" % (cor, luz)) if cor else ""
    html = ("""<!doctype html><meta charset="utf-8"><style>
      html,body{margin:0;padding:0;background:transparent}
      svg{display:block;width:%dpx;height:%dpx;%s}</style>%s"""
      % (largura, altura, estilo, svg))
    n = foto(html, largura, altura, MARCA / saida, TMP)
    print("  %-28s %4d x %-4d  %5.1f KB  (de %s)" % (saida, largura, altura, n / 1024, origem))
