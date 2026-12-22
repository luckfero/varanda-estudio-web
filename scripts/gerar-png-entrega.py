# -*- coding: utf-8 -*-
"""Gera a pasta de PNG para uso fora do projeto.

Colagem tropical (21/12/2026). Nome de arquivo que diz PARA QUE SERVE, e nao o
nome interno da peca: quem abre a pasta para mandar um logo nao deveria
precisar ler documentacao. A pasta de destino e varanda/estudio/marca/logotipo-png.

Cada peca sai em fundo transparente e tambem com fundo solido. O transparente
e melhor quando se sabe onde vai; o com fundo evita o acidente de colar um
logo de papel num documento branco e ele sumir.

COMO RODAR, da raiz do projeto:  python scripts/gerar-png-entrega.py
Nada alem da biblioteca padrao: o Chrome sem janela fotografa pela linha de
comando.
"""
import os, pathlib, subprocess

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
RAIZ = pathlib.Path(__file__).resolve().parent.parent
MARCA = RAIZ / "public/marca"
DESTINO = RAIZ.parent / "marca" / "logotipo-png"
TMP = pathlib.Path(os.environ.get("TEMP", ".")) / "png-entrega"
DESTINO.mkdir(parents=True, exist_ok=True)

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

BRANCO, NOITE, URUCUM_TITULO = "#ffffff", "#15235c", "#c93820"

# (svg de origem, prefixo do nome, larguras, cor herdada, luz herdada, fundo solido ou None)
PECAS = [
    ("assinatura.svg",       "logo-completo-para-fundo-claro",  [512, 1024, 2048], None, None, None),
    ("assinatura-claro.svg", "logo-completo-para-fundo-escuro", [512, 1024, 2048], None, None, None),
    ("assinatura.svg",       "logo-completo-com-fundo-branco",  [1024, 2048], None, None, BRANCO),
    ("assinatura-claro.svg", "logo-completo-com-fundo-escuro",  [1024, 2048], None, None, NOITE),
    ("simbolo.svg",          "simbolo-para-fundo-claro",  [256, 512, 1024], NOITE, URUCUM_TITULO, None),
    ("simbolo-claro.svg",    "simbolo-para-fundo-escuro", [256, 512, 1024], None, None, None),
    ("selo.svg",             "selo-escuro-para-perfil",   [256, 512, 1024], None, None, None),
    ("selo-claro.svg",       "selo-claro-para-perfil",    [256, 512, 1024], None, None, None),
]

feitos = 0
for origem, prefixo, larguras, cor, luz, fundo in PECAS:
    svg = (MARCA / origem).read_text(encoding="utf-8")
    vb = svg.split('viewBox="')[1].split('"')[0].split()
    prop = float(vb[3]) / float(vb[2])
    for largura in larguras:
        altura = round(largura * prop)
        # com fundo solido a peca ganha respiro: 12% da altura de cada lado
        respiro = round(altura * 0.12) if fundo else 0
        cx, cy = largura + respiro * 2, altura + respiro * 2
        estilo = ("color:%s;--marca-luz:%s;" % (cor, luz)) if cor else ""
        html = ("""<!doctype html><meta charset="utf-8"><style>
          html,body{margin:0;padding:0;background:%s}
          .c{width:%dpx;height:%dpx;display:flex;align-items:center;justify-content:center}
          svg{display:block;width:%dpx;height:%dpx;%s}</style>
          <div class="c">%s</div>"""
          % (fundo or "transparent", cx, cy, largura, altura, estilo, svg))
        nome = "%s-%d.png" % (prefixo, largura)
        n = foto(html, cx, cy, DESTINO / nome, TMP)
        feitos += 1
        print("  %-46s %4d x %-4d %6.1f KB" % (nome, cx, cy, n / 1024))
print("  %d arquivos em %s" % (feitos, DESTINO))
