import Ponteiro from "./ponteiro";
/* As folhas de agosto recoloridas, numa folha só, pedida POR ENDEREÇO.
   Importar o CSS do jeito comum (`import "./base.css"`) põe tudo no CSS único
   que o vinext entrega a TODAS as rotas, inclusive a home, e foi o que o
   primeiro build de 21/12/2026 mostrou. Com `?url` o Vite processa a folha
   (junta os `@import`), grava com hash no nome e devolve só o endereço. */
import folhasInternas from "./folhas-internas.css?url";

/**
 * O invólucro das PÁGINAS INTERNAS: questionário, política de privacidade e
 * endereço que não existe. Desde 21/12/2026.
 *
 * POR QUE NÃO MORA MAIS NA RAIZ. A home passou a ser a da identidade Colagem
 * tropical (`app/home/`), que tem folha própria em `public/home/colagem.css`.
 * As duas famílias de CSS usam classes com o mesmo nome (`.botao`, `.rotulo`,
 * `.secao`, `.lead`, `.marca`) e tokens com o mesmo nome (`--tinta`, `--fio`),
 * então não podem se encontrar na mesma página. As folhas antigas vieram para
 * cá e só são pedidas pelas rotas que renderizam este componente.
 *
 * As folhas são as de antes, com os tokens de `base.css` trocados para as
 * cores e letras novas e o acerto fino em `colagem-internas.css`. Várias delas
 * (hero, portfolio, process, about, extras) vestiam só a home antiga e hoje
 * não alcançam nada; ficaram para não mexer na cascata de que o questionário
 * depende. A versão anterior inteira está no ramo `identidade-agosto-2026`.
 *
 * O PONTEIRO DA CASA (`app/target-cursor.jsx`) veio junto: a home Colagem não
 * tem ponteiro próprio, e os alvos dele são os controles destas páginas.
 */
export default function PaginasInternas({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href={folhasInternas} precedence="internas" />
      <link
        rel="preload"
        href="/fonts/schibsted-grotesk/schibsted-grotesk-latin-wght-normal.woff2"
        as="font"
        type="font/woff2"
        crossOrigin="anonymous"
      />
      <Ponteiro
        /* A lista de alvos e o porquê de cada exclusão estão no histórico
           deste trecho em `raiz.tsx` (até 21/12/2026). Alvo é CONTROLE, não
           palavra sublinhada no meio de uma frase. */
        targetSelector=".botao, .link-texto, .endereco, .canal-texto, .marca, .idiomas a, .rodape-baixo a, summary, .bf-ficha, .bf-editar, .bf-faltam :is(a, button)"
        spinDuration={5}
        hideDefaultCursor={true}
        parallaxOn={false}
        /* a cor do destaque da paleta escolhida (app/cores.css); a mesma
           antes e depois do alvo, então o tween não precisa interpolar */
        cursorColor="var(--destaque)"
        cursorColorOnTarget="var(--destaque)"
      />
      {children}
    </>
  );
}
