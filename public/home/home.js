/* ===========================================================================
   Home da Varanda · identidade Colagem tropical · no site desde 21/12/2026
   Origem: varanda/estudos/home-animada/colagem/site/js/home.js (o estudo aprovado).
   ---------------------------------------------------------------------------
   Mesma mecânica da versão escura (../../site/js/home.js), com as passagens
   do storyboard da colagem (../storyboard). Três modos, por gsap.matchMedia:
   - cena: tela deitada de 1024 px ou mais, com movimento normal. As
     partes 1 a 4 são uma linha do tempo só, esfregada pela rolagem num palco
     preso. A unidade de tempo dela é "uma tela de rolagem".
   - retrato (22/12/2026): a mesma cena na tela em pé (celular e tablet em
     pé, 540 px ou mais de altura). Mesma linha do tempo; muda a montagem
     (html.cena.retrato no css), a sanfona anda em y e o leque abre em pé.
   - pequeno: celular deitado e janela baixa. Seções empilhadas, entradas ao
     chegar na tela (regra 9.26) e as frases que acendem com a rolagem.
   - reduzido: prefers-reduced-motion. Nada se desloca nem prende; as coisas
     só aparecem (regra 9.20: reduz, não zera).
   Só transform e opacity. As curvas são as três da 9.20, em CustomEase.
   =========================================================================== */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduzidoMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function span(cls, txt) { var s = document.createElement('span'); s.className = cls; if (txt != null) s.textContent = txt; return s; }

  var estado = { iniciado: false, intro: null, irParaMomento: null };
  /* o texto do formulário vem no idioma da página, num <script type="application/json">
     que app/home/home.tsx escreve a partir do dicionário */
  var TEXTOS = (function () { try { return JSON.parse(document.getElementById('home-textos').textContent); } catch { return null; } })();
  var WHATS = TEXTOS ? TEXTOS.whatsapp : 'https://wa.me/5511942263007';

  /* ---------------------------------------------------------------------
     Texto dividido. A frase inteira vai para o aria-label do título e as
     palavras ficam aria-hidden, então o leitor de tela lê a frase normal.
     --------------------------------------------------------------------- */
  function dividirPalavras(el, fantasma) {
    if (el._palavras) return el._palavras;
    var lista = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    (function andar(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 3) {
          var frag = document.createDocumentFragment();
          f.textContent.split(/(\s+)/).forEach(function (parte) {
            if (!parte) return;
            if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(' ')); return; }
            var p = span('p');
            p.setAttribute('aria-hidden', 'true');
            p.appendChild(span('p-n', parte));
            if (fantasma) p.appendChild(span('p-b', parte));
            frag.appendChild(p);
            lista.push(p);
          });
          f.parentNode.replaceChild(frag, f);
        } else if (f.nodeType === 1 && f.tagName !== 'BR') {
          andar(f);
        }
      });
    })(el);
    el._palavras = lista;
    return lista;
  }

  function dividirLetras(el) {
    var t = el.textContent;
    el.textContent = '';
    return t.split('').map(function (c) {
      var p = span('p', c === ' ' ? '\u00a0' : c);
      el.appendChild(p);
      return p;
    });
  }

  // giro de partida do miolo de um azulejo (as classes r1, r2 e r3 do css)
  function giroAz(i) {
    var c = i.parentNode.classList;
    return c.contains('r1') ? 90 : c.contains('r2') ? 180 : c.contains('r3') ? 270 : 0;
  }

  /* ---------------------------------------------------------------------
     Comportamento que não é animação: vale nos três modos e sem GSAP.
     --------------------------------------------------------------------- */
  function montarFormulario() {
    var form = $('#formulario'), status = $('#form-status'), tipo = $('#f-tipo');
    if (!form || !TEXTOS) return;
    // "Quero este plano" já deixa o tipo escolhido no formulário
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-tipo]');
      if (a && tipo) tipo.selectedIndex = Number(a.getAttribute('data-tipo')) + 1;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var t = function (k) { return String(d.get(k) || '').trim(); };
      var r = TEXTOS.rotulos;
      var msg = [
        TEXTOS.saudacao, '',
        r.nome + ': ' + t('name'), r.negocio + ': ' + t('business'), r.email + ': ' + t('email'),
        r.whatsapp + ': ' + t('phone'), r.tipo + ': ' + t('siteType'), '',
        r.projeto, t('summary')
      ].join('\n');
      var link = WHATS + '?text=' + encodeURIComponent(msg);
      // o noopener não pode ir nas opções: com ele a chamada devolve null
      // mesmo quando a aba abre (mesma nota do section-contato.tsx do site)
      var aba = window.open(link, '_blank');
      if (aba) aba.opener = null;
      status.textContent = '';
      if (aba) {
        status.textContent = TEXTOS.sucesso;
      } else {
        var a = document.createElement('a');
        a.href = link; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = TEXTOS.bloqueadoLink;
        status.append(TEXTOS.bloqueadoAntes + ' ', a, ' ' + TEXTOS.bloqueadoDepois);
      }
    });
  }

  function montarCabecalho() {
    var topo = $('#topo'), ultimo = window.scrollY;
    function aoRolar() {
      var y = window.scrollY, dy = y - ultimo;
      topo.classList.toggle('topo--fundo', y > 40);
      if (reduzidoMQ.matches || y < 160) topo.classList.remove('topo--escondido');
      else if (dy > 6) topo.classList.add('topo--escondido');
      else if (dy < -6) topo.classList.remove('topo--escondido');
      if (Math.abs(dy) > 6) ultimo = y;
    }
    window.addEventListener('scroll', aoRolar, { passive: true });
    topo.addEventListener('focusin', function () { topo.classList.remove('topo--escondido'); });
    aoRolar();
  }

  function montarAncoras() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      var id = a.getAttribute('href').slice(1);
      var alvo = id ? document.getElementById(id) : null;
      if (!alvo) return;
      e.preventDefault();
      irParaAlvo(alvo, !reduzidoMQ.matches);
      // o aviso de rolar não grava a âncora: é um gesto de rolagem, e a recarga
      // tem de voltar à abertura e à primeira tela
      if (history.replaceState && !a.classList.contains('rolar-link')) history.replaceState(null, '', '#' + id);
    });
  }

  function irParaAlvo(alvo, suave) {
    var id = alvo.id;
    if (estado.irParaMomento && alvo.closest('#filme') && alvo.hasAttribute('data-momento')) {
      estado.irParaMomento(parseFloat(alvo.getAttribute('data-momento')), suave);
    } else {
      var y = id === 'inicio' ? 0 : alvo.getBoundingClientRect().top + window.scrollY - (id === 'formulario' ? 120 : 0);
      window.scrollTo({ top: y, behavior: suave ? 'smooth' : 'instant' });
    }
    if (id === 'formulario') setTimeout(function () { $('#f-nome').focus({ preventScroll: true }); }, suave ? 800 : 0);
  }

  /* ---------------------------------------------------------------------
     Cores do site: Barro (a principal), Calçadão e Jabuticaba, num botão só
     que gira entre as três, como claro e escuro. A paleta é posta no <html>
     antes da primeira pintura pelo script do layout raiz (app/raiz.tsx), que
     lê a escolha guardada; aqui só troca e guarda. As cores moram em
     app/cores.css. Troca sem animação, como tema claro e escuro.
     --------------------------------------------------------------------- */
  var CORES = ['barro', 'calcadao', 'jabuticaba', 'tropical'];
  var COR_NAVEGADOR = { barro: '#2b1a12', calcadao: '#1a1815', jabuticaba: '#2a1432', tropical: '#15235c' };
  function coresAtual() {
    var c = document.documentElement.getAttribute('data-cores');
    return CORES.indexOf(c) > 0 ? c : 'barro';
  }
  function aplicarCores(c, guardar) {
    var raiz = document.documentElement, b = $('[data-cores-botao]');
    if (c === 'barro') raiz.removeAttribute('data-cores'); else raiz.setAttribute('data-cores', c);
    if (guardar) { try { localStorage.setItem('varanda-cores', c); } catch { /* aba privada: vale só nesta visita */ } }
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute('content', COR_NAVEGADOR[c]);
    if (b && TEXTOS && TEXTOS.cores) {
      var prox = CORES[(CORES.indexOf(c) + 1) % CORES.length];
      b.setAttribute('aria-label', TEXTOS.cores.rotulo.replace('{atual}', TEXTOS.cores.nomes[c]).replace('{proxima}', TEXTOS.cores.nomes[prox]));
    }
  }
  function montarCores() {
    var b = $('[data-cores-botao]');
    if (!b) return;
    aplicarCores(coresAtual(), false);
    b.addEventListener('click', function () {
      aplicarCores(CORES[(CORES.indexOf(coresAtual()) + 1) % CORES.length], true);
    });
  }

  function liberar(semAbertura) {
    doc.classList.add('pronto');
    if (semAbertura) doc.classList.remove('abrindo');
  }

  montarFormulario();
  montarCabecalho();
  montarAncoras();
  montarCores();

  var temGsap = window.gsap && window.ScrollTrigger && window.CustomEase;
  if (!temGsap) { liberar(true); return; }

  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger, window.CustomEase);
  window.CustomEase.create('saida', 'M0,0 C0.23,1 0.32,1 1,1');   // entrada e saída
  window.CustomEase.create('naTela', 'M0,0 C0.77,0 0.175,1 1,1'); // movimento na tela
  window.CustomEase.create('gaveta', 'M0,0 C0.32,0.72 0,1 1,1');  // gaveta
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------------------------------------------------------------------
     Peças de animação reaproveitadas
     --------------------------------------------------------------------- */
  // palavra sobe um pouco, aparece borrada e fica nítida
  function palavrasEntram(tl, palavras, pos, o) {
    o = o || {};
    var dur = o.dur || 0.9, passo = o.passo == null ? 0.05 : o.passo, y = o.y == null ? '0.32em' : o.y;
    palavras.forEach(function (p, i) {
      var n = p.children[0], b = p.children[1], t = pos + i * passo;
      if (y) tl.fromTo(p, { y: y }, { y: 0, duration: dur, ease: 'saida' }, t);
      tl.fromTo(n, { opacity: 0 }, { opacity: 1, duration: dur * 0.72, ease: 'saida' }, t + dur * 0.16);
      if (b) {
        tl.fromTo(b, { opacity: 0 }, { opacity: 0.85, duration: dur * 0.2, ease: 'none' }, t);
        tl.to(b, { opacity: 0, duration: dur * 0.62, ease: 'saida' }, t + dur * 0.24);
      }
    });
    return tl;
  }

  // o símbolo de papel: as peças de um .sp
  function pecasSimbolo(raiz) {
    return { arco: $('.sp-arco', raiz), caixa: $('.sp-sol-caixa', raiz), sol: $('.sp-sol', raiz), piso: $('.sp-piso', raiz), fitas: $$('.sp-fita', raiz) };
  }

  // colar o símbolo: o piso do centro para fora, a fita nas pontas, o arco cai
  // girando e assenta, e o sol sobe de trás do piso
  function colarSimbolo(tl, p, t0) {
    tl.fromTo(p.caixa, { opacity: 1 }, { opacity: 1, duration: 0.01 }, t0)
      .fromTo(p.piso, { opacity: 0, scaleX: 0.08, transformOrigin: '50% 50%' }, { opacity: 1, scaleX: 1, duration: 0.5, ease: 'saida' }, t0)
      .fromTo(p.fitas, { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1, duration: 0.3, stagger: 0.08, ease: 'saida' }, t0 + 0.36)
      .fromTo(p.arco, { opacity: 0, yPercent: -70, rotation: -9, transformOrigin: '50% 50%' }, { opacity: 1, yPercent: 0, rotation: 0, duration: 0.62, ease: 'saida' }, t0 + 0.48)
      .fromTo(p.sol, { yPercent: 102 }, { yPercent: 0, duration: 0.6, ease: 'saida' }, t0 + 0.95);
    return tl;
  }

  function aoEntrar(alvo, fn, inicio) {
    return ScrollTrigger.create({ trigger: alvo, start: inicio || 'top 82%', once: true, onEnter: fn });
  }

  // os azulejos de uma tira viram um quarto de volta quando ela chega na tela
  function girarTira(sel) {
    var miolos = $$(sel + ' .az > i');
    var tl = gsap.timeline({ paused: true });
    miolos.forEach(function (i, k) { var r = giroAz(i); tl.fromTo(i, { rotation: r - 90 }, { rotation: r, duration: 0.6, ease: 'saida' }, k * 0.04); });
    aoEntrar(sel, function () { tl.play(); }, 'top 94%');
  }

  /* ---------------------------------------------------------------------
     Abertura, em toda carga da home e em todas as telas (o <head> põe a
     classe). Com movimento reduzido, a versão calma: o símbolo e o nome
     aparecem no lugar, sem voo, e a cortina some.
     O símbolo é colado e as peças vão para a primeira tela: o arco vira a
     moldura da loja de rua, o sol vira o sol grande e o piso vira a borda
     de baixo do cartaz.
     --------------------------------------------------------------------- */
  function tocarAbertura() {
    if (!doc.classList.contains('abrindo')) return false;
    if (history.scrollRestoration) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    var ab = $('#abertura'), fundo = $('.ab-fundo'), luz = $('.ab-luz'), nome = $('.ab-nome'), folhas = $$('.ab-folha');
    if (reduzidoMQ.matches) return aberturaCalma(ab, luz, nome);
    var p = pecasSimbolo($('.ab-simbolo'));
    var letras = dividirLetras(nome);
    gsap.set(nome, { opacity: 1 });
    var tl = gsap.timeline();

    colarSimbolo(tl, p, 0.15);
    tl.to(luz, { opacity: 1, duration: 0.9, ease: 'saida' }, 0.9)
      .fromTo(letras, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.022, ease: 'saida' }, 0.62)
      .fromTo(folhas[0], { opacity: 0, xPercent: -45, yPercent: 30 }, { opacity: 1, xPercent: 0, yPercent: 0, duration: 1.1, ease: 'saida' }, 0.3)
      .fromTo(folhas[1], { opacity: 0, xPercent: 45, yPercent: -30 }, { opacity: 1, xPercent: 0, yPercent: 0, duration: 1.1, ease: 'saida' }, 0.42);

    // o voo: cada peça mede o próprio lugar e o lugar de chegada na hora
    var TV = 1.8, DV = 0.75;
    var cena = function () { return doc.classList.contains('cena'); };
    var med = {};
    function medir() {
      var r = function (el) { return el.getBoundingClientRect(); };
      // o arco: o canto de cima à esquerda vai ao canto da moldura, girado como ela
      // no celular a colagem pode estar abaixo da dobra: aí o arco e o sol não
      // voam para fora da tela, só assentam e somem no lugar
      var alvo = r(cena() ? $('.janela-alvo') : $('.janela')), a = r(p.arco);
      var hs = r($('.h-sol')), c = r(p.caixa), sc = hs.width / c.width;
      var voa = alvo.top < window.innerHeight * 0.8 && hs.top < window.innerHeight * 0.8;
      med.arco = voa ? { x: alvo.left - a.left, y: alvo.top - a.top, s: alvo.width / a.width, g: 3.5 } : { x: 0, y: 0, s: 0.96, g: 0 };
      // o sol: o meio-disco cresce até a largura do sol grande, com o corte na linha do meio dele
      med.sol = voa ? { x: hs.left - c.left, y: hs.top + hs.height / 2 - c.height * sc - c.top, s: sc } : { x: 0, y: 0, s: 0.96 };
      // o piso: a borda de baixo do cartaz. O cartaz gira em torno do meio da
      // borda de baixo (é dali que ele desenrola), então esse ponto não sai do lugar
      var cz = $('.cartaz'), w = cz.offsetWidth, h = cz.offsetHeight, pr = r(cz.offsetParent);
      var g = gsap.getProperty(cz, 'rotation') * Math.PI / 180, fh = h * 0.035;
      var bx = pr.left + cz.offsetLeft + w / 2 + Math.sin(g) * fh / 2;
      var by = pr.top + cz.offsetTop + h - Math.cos(g) * fh / 2;
      var ps = r(p.piso);
      med.piso = { x: bx - (ps.left + ps.width / 2), y: by - (ps.top + ps.height / 2), sx: w / ps.width, sy: fh / ps.height, g: g * 180 / Math.PI };
    }
    tl.call(medir, null, TV - 0.01)
      .to(p.arco, { x: function () { return med.arco.x; }, y: function () { return med.arco.y; }, scale: function () { return med.arco.s; }, rotation: function () { return med.arco.g; }, transformOrigin: '0 0', duration: DV, ease: 'naTela' }, TV)
      .to(p.caixa, { x: function () { return med.sol.x; }, y: function () { return med.sol.y; }, scale: function () { return med.sol.s; }, transformOrigin: '0 0', duration: DV, ease: 'naTela' }, TV)
      .to(p.piso, { x: function () { return med.piso.x; }, y: function () { return med.piso.y; }, scaleX: function () { return med.piso.sx; }, scaleY: function () { return med.piso.sy; }, rotation: function () { return med.piso.g; }, transformOrigin: '50% 50%', duration: DV, ease: 'naTela' }, TV)
      .to(p.fitas, { opacity: 0, duration: 0.2 }, TV)
      .to([luz, nome], { opacity: 0, duration: 0.3 }, TV)
      .to(fundo, { opacity: 0, duration: 0.35 }, TV + 0.05)
      .to(folhas[0], { xPercent: -60, yPercent: 40, opacity: 0, duration: 0.6, ease: 'saida' }, TV)
      .to(folhas[1], { xPercent: 60, yPercent: -40, opacity: 0, duration: 0.6, ease: 'saida' }, TV)
      // na chegada a primeira tela entra por baixo das peças, que somem no lugar
      .call(function () { if (estado.intro) estado.intro(); }, null, TV + DV - 0.02)
      .to([p.arco, p.caixa], { opacity: 0, duration: 0.3 }, TV + DV + 0.05)
      .to(p.piso, { opacity: 0, duration: 0.25 }, TV + DV + 0.12);

    return pularOuFechar(tl, ab);
  }

  // movimento reduzido: o símbolo e o nome aparecem no lugar, a luz acende,
  // e a cortina some por cima da primeira tela, que também só aparece
  function aberturaCalma(ab, luz, nome) {
    var tl = gsap.timeline();
    tl.fromTo($$('.ab-simbolo > *'), { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'saida' }, 0.1)
      .fromTo(luz, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'saida' }, 0.2)
      .fromTo(nome, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'saida' }, 0.35)
      .call(function () { if (estado.intro) estado.intro(); }, null, 1.45)
      .to(ab, { opacity: 0, duration: 0.45, ease: 'saida' }, 1.5);
    return pularOuFechar(tl, ab);
  }

  // qualquer gesto acelera a abertura quatro vezes; no fim a página solta
  // a rolagem e, se o endereço tinha âncora, vai até ela
  var pularAbertura = null;
  function pularOuFechar(tl, ab) {
    pularAbertura = function () { tl.timeScale(4); };
    tl.eventCallback('onComplete', fecharAbertura);
    ab.addEventListener('pointerdown', pularAbertura);
    window.addEventListener('keydown', pularAbertura);
    window.addEventListener('wheel', pularAbertura, { passive: true });
    window.addEventListener('touchstart', pularAbertura, { passive: true });
    return true;
  }
  function fecharAbertura() {
    doc.classList.remove('abrindo', 'abrindo-calmo');
    var ab = $('#abertura');
    if (pularAbertura) {
      ab.removeEventListener('pointerdown', pularAbertura);
      window.removeEventListener('keydown', pularAbertura);
      window.removeEventListener('wheel', pularAbertura);
      window.removeEventListener('touchstart', pularAbertura);
      pularAbertura = null;
    }
    ScrollTrigger.refresh();
    if (estado.depoisAbertura) { estado.depoisAbertura(); estado.depoisAbertura = null; }
  }

  /* ---------------------------------------------------------------------
     Entrada da primeira tela: o cartaz desenrola, as letras são carimbadas,
     os recortes são colados com giro leve e a fita vem por último
     --------------------------------------------------------------------- */
  var letrasNome = dividirLetras($('.cartaz-nome'));
  var palavrasH1 = dividirPalavras($('#titulo-inicio'), true);

  function montarIntro(modo) {
    // só na primeira montagem: trocar de modo depois (girar o tablet, mudar a
    // janela) não repete a entrada, e o revert do contexto deixa tudo visível
    if (estado.iniciado) return null;
    var comAbertura = doc.classList.contains('abrindo');
    var topo = $('#topo'), sol = $('.h-sol'), corpo = $('.janela-corpo'), cartaz = $('.cartaz'), rotulo = $('.cartaz .rotulo');
    var rolar = $('.rolar-link');
    var baixo = $('.inicio-baixo'), caixa = $('.inicio-caixa'), faixa = $('.inicio-faixa'), leadInicio = $('.inicio-baixo .lead');
    var recortes = [$('.h-roda'), $('.h-selo'), $('.h-postal')], fita = $('.h-postal .fita');
    var folhas = $$('.inicio-arte .folha');
    var tl = gsap.timeline({ paused: true });

    if (modo === 'reduzido') {
      tl.fromTo([topo, sol, cartaz, corpo].concat(recortes, folhas, [baixo, rolar]), { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.03, ease: 'saida' });
      return tl;
    }

    var a = comAbertura ? -0.15 : 0;   // com a abertura o cartaz já tem o piso no lugar
    // o cartaz desenrola a partir da borda de baixo
    // com a abertura o cartaz só aparece quando o piso pousa nele, e o piso some por cima
    tl.fromTo(cartaz, { opacity: 0, scaleY: 0.035, transformOrigin: '50% 100%' }, { opacity: 1, scaleY: 1, duration: 0.62, ease: 'saida' }, 0.2 + a)
      .fromTo(rotulo, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.6, ease: 'saida' }, 0.5 + a);
    letrasNome.forEach(function (l, i) {
      tl.fromTo(l, { opacity: 0, scale: 1.32, rotation: i % 2 ? 5 : -4 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.36, ease: 'saida' }, 0.55 + a + i * 0.075);
    });
    palavrasEntram(tl, palavrasH1, 0.95 + a, { dur: 0.8, passo: 0.05 });
    tl.fromTo(topo, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'saida' }, 0.6);
    // o retângulo café: a faixa de argila desce, o café corre a partir dela
    // (o recorte sai no fim para a sombra voltar) e o texto sobe por cima
    var tc = 1.2 + a;
    tl.fromTo(faixa, { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: 0.4, ease: 'saida' }, tc)
      .fromTo(caixa, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'saida', clearProps: 'clipPath' }, tc + 0.12)
      .fromTo(leadInicio, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: 'saida' }, tc + 0.3);
    // o aviso de rolar é colado por último, depois que o cartaz já se lê
    var gr = gsap.getProperty(rolar, 'rotation');
    tl.fromTo(rolar, { opacity: 0, scale: 1.07, rotation: gr - 6 }, { opacity: 1, scale: 1, rotation: gr, duration: 0.62, ease: 'saida' }, 1.7 + a);

    // a colagem
    var arte = gsap.timeline();
    if (comAbertura) {
      // o arco e o sol pousaram da abertura: aparecem no lugar delas
      arte.fromTo([sol, corpo], { opacity: 0 }, { opacity: 1, duration: 0.28, ease: 'none' }, 0);
    } else {
      var r0 = gsap.getProperty(corpo, 'rotation');
      arte.fromTo(sol, { opacity: 0, yPercent: 35 }, { opacity: 1, yPercent: 0, duration: 1.3, ease: 'saida' }, 0.05)
        .fromTo(corpo, { opacity: 0, scale: 1.06, rotation: r0 - 4 }, { opacity: 1, scale: 1, rotation: r0, duration: 0.7, ease: 'saida' }, 0.4);
    }
    recortes.forEach(function (el, i) {
      var r = gsap.getProperty(el, 'rotation');
      arte.fromTo(el, { opacity: 0, scale: 1.07, rotation: r + (i % 2 ? 6 : -6) }, { opacity: 1, scale: 1, rotation: r, duration: 0.62, ease: 'saida' }, 0.55 + i * 0.1);
    });
    arte.fromTo(fita, { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'saida' }, 1.1);
    // a loja abre: o toldo desenrola, as lâmpadas da vitrine acendem uma a uma
    // e a porta de enrolar do postal sobe (o desenho já nasce aberto: sem js e
    // com movimento reduzido fica assim)
    var toldo = $('.loja-toldo'), lampadas = $$('.loja-lampada'), luzes = $$('.loja-luz'), enrolar = $('.postal-porta');
    var tLoja = comAbertura ? 0.3 : 0.9;
    gsap.set(toldo, { svgOrigin: '100 98' });
    arte.fromTo(toldo, { scaleY: 0.12 }, { scaleY: 1, duration: 0.7, ease: 'saida' }, tLoja);
    lampadas.forEach(function (l, i) {
      var t = tLoja + 0.5 + i * 0.16;
      arte.fromTo(l, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: 'none' }, t)
        .fromTo(luzes[i], { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'saida' }, t);
    });
    arte.fromTo(enrolar, { y: 26 }, { y: 0, duration: 0.8, ease: 'saida' }, 1.05);
    folhas.forEach(function (el, i) {
      var r = gsap.getProperty(el, 'rotation');
      arte.fromTo(el, { opacity: 0, xPercent: i === 0 ? -30 : 40, yPercent: 24, rotation: r + 14 }, { opacity: 1, xPercent: 0, yPercent: 0, rotation: r, duration: 1.1, ease: 'saida' }, 0.3 + i * 0.1);
    });

    // no celular, sem abertura, a colagem fica abaixo da dobra: cola quando chega na tela
    if (modo === 'pequeno' && !comAbertura) {
      arte.pause();
      aoEntrar('.inicio-arte', function () { arte.play(); }, 'top 85%');
    } else {
      tl.add(arte, 0);
    }
    return tl;
  }

  /* ---------------------------------------------------------------------
     O FILME: partes 1 a 4 numa linha do tempo, na tela grande
     --------------------------------------------------------------------- */
  function montarFilme() {
    var retrato = doc.classList.contains('retrato');
    var filme = $('#filme'), palco = $('#palco');
    var inicio = $('#inicio'), texto = $('.inicio-texto'), arte = $('.inicio-arte'), rolar = $('.rolar');
    // cada recorte anda numa velocidade (fração da altura da tela)
    var pecas = [['.h-sol', 0.16], ['.h-f1', 0.46], ['.h-selo', 0.34], ['.h-roda', 0.42], ['.h-postal', 0.62], ['.h-f3', 0.7], ['.h-f2', 0.82]].map(function (x) { return [$(x[0]), x[1]]; });
    var janela = $('.janela'), alvo = $('.janela-alvo'), corpoJ = $('.janela-corpo'), loja = $('.loja'), porta = $('.loja-porta');
    var olhar = $('#olhar'), olharH = $('#titulo-olhar'), olharPal = dividirPalavras(olharH, false), olharCols = $$('.olhar-colunas .lead');
    var olharEm = $('em', olharH), olharFaixa = $('.faixa', olharH), olharAz = $$('.olhar-tira .az > i');
    var portfolio = $('#portfolio'), caixaCartas = $('.cartas'), cartas = $$('.carta'), corte = $('.carta-corte');
    var vira = $('.carta-vira'), viraMiolo = vira.firstElementChild;
    var pRotulo = $('.portfolio-topo .rotulo'), pTitulo = $('#titulo-portfolio'), pPal = dividirPalavras(pTitulo, true);
    var processo = $('#processo'), folhaP = $('.processo-folha'), trilho = $('.trilho'), linha = $('.trilho-linha'), cheio = $('.trilho-cheio');
    var marcos = $$('.marco'), miolos = marcos.map(function (m) { return m.firstElementChild; });
    var etapas = $$('.etapa'), fita = $('.contador-fita'), contador = $('.contador');
    var prRotulo = $('.processo-topo .rotulo'), prResumo = $('.processo-resumo'), prPal = dividirPalavras($('#titulo-processo'), true);
    var faixa = $('.faixa-vira'), inund = $('.inundacao');
    var q = function (el, s) { return el.querySelector(s); };
    var GIRO = [-1.4, 1.2, 1.6];               // giro de cada recorte quando fechado

    // caixa de layout relativa ao palco, sem contar transform
    function caixa(el) {
      var x = 0, y = 0, e = el;
      while (e && e !== palco) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
    }
    var G = {};
    // em pé o arco mora na colagem (7% da esquerda, 8% do alto, 42% da
    // largura, na proporção 20:28 do desenho): a .janela-alvo vai para lá
    function alvoNaColagem() {
      var b = caixa(arte), w = arte.offsetWidth;
      alvo.style.left = (b.x + 0.07 * w) + 'px'; alvo.style.top = (b.y + 0.08 * w) + 'px';
      alvo.style.width = (0.42 * w) + 'px'; alvo.style.height = (0.588 * w) + 'px';
    }
    function medir() {
      if (retrato) alvoNaColagem();
      G.vw = palco.clientWidth; G.vh = palco.clientHeight;
      G.J = caixa(janela); G.A = caixa(alvo); G.C = caixa(caixaCartas); G.F = caixa(olharEm);
      G.W = cartas[0].offsetWidth; G.H = cartas[0].offsetHeight;
      // a porta da loja (centro do vão, em 156 x 205 no desenho de 200 x 280) em px
      // dentro da .loja de tamanho cheio, e o centro da tela no mesmo sistema
      var bj = corpoJ.clientLeft, lw = loja.offsetWidth, lh = loja.offsetHeight, sl = Math.max(lw / 200, lh / 280);
      G.P = { x: (lw - 200 * sl) / 2 + 156 * sl, y: (lh - 280 * sl) / 2 + 205 * sl };
      G.V = { x: G.vw / 2 - (G.J.x + bj), y: G.vh / 2 - (G.J.y + bj) };
      // faixa visível de cada recorte fechado: de lado na tela deitada, em cima na tela em pé
      G.passo = retrato ? (G.C.h - G.H) / 2 : (G.C.w - G.W) / 2;
      var m0 = caixa(marcos[0]), m3 = caixa(marcos[3]);
      G.m = marcos[0].offsetWidth;
      // (o azulejo mora dentro da etapa, e o offsetLeft não conta a borda dela)
      var b0 = etapas[0], b3 = etapas[3];
      G.d1 = { x: m0.x + b0.clientLeft + m0.w / 2, y: m0.y + b0.clientTop + m0.h / 2 };
      // o azulejo 01 gira com a etapa dele: o centro de verdade e o giro
      var e0 = caixa(etapas[0]), ex = e0.x + e0.w / 2, ey = e0.y + e0.h / 2;
      G.g1 = gsap.getProperty(etapas[0], 'rotation') || 0;
      var rad = G.g1 * Math.PI / 180, dx = G.d1.x - ex, dy = G.d1.y - ey;
      G.d1r = { x: ex + dx * Math.cos(rad) - dy * Math.sin(rad), y: ey + dx * Math.sin(rad) + dy * Math.cos(rad) };
      // a cara de azulejo do último recorte: um quadrado do lado menor, no
      // meio, com a borda e a letra (que desenha o arco) na escala do recorte
      G.lado = Math.min(G.W, G.H);
      var k = G.lado / G.m, bm = parseFloat(getComputedStyle(marcos[0]).borderTopWidth) || 3;
      vira.style.width = vira.style.height = vira.style.fontSize = G.lado + 'px';
      vira.style.left = (G.W - G.lado) / 2 + 'px'; vira.style.top = (G.H - G.lado) / 2 + 'px';
      vira.style.borderWidth = bm * k + 'px';
      G.fim = trilho.offsetWidth - G.vw;     // quanto a faixa anda
      G.d4 = { x: m3.x + b3.clientLeft + m3.w / 2 - G.fim, y: m3.y + b3.clientTop + m3.h / 2 };
      // metade do lado do quadrado que, alinhado, cobre a tela a partir do marco 04
      G.R = Math.max(G.d4.x, G.vw - G.d4.x, G.d4.y, G.vh - G.d4.y) + 8;
      inund.style.width = inund.style.height = (2 * G.R) + 'px';
      // a faixa amarela mora no lugar do primeiro recorte aberto e é reduzida até a frase
      faixa.style.left = G.C.x + 'px'; faixa.style.top = G.C.y + 'px';
      faixa.style.width = G.W + 'px'; faixa.style.height = G.H + 'px';
      // a borda direita do último recorte enquanto ele está fechado e cortado pela caixa
      // (em pé, a borda de baixo)
      var bw = parseFloat(getComputedStyle(q(cartas[2], '.carta-papel')).borderLeftWidth) || 0;
      corte.style[retrato ? 'top' : 'left'] = Math.max(0, G.passo - 2 * bw) + 'px';
    }
    // posição do recorte j quando o recorte i está aberto, no eixo da sanfona
    function posX(j, i) { return j <= i ? j * G.passo : (retrato ? G.C.h : G.C.w) - (3 - j) * G.passo; }
    // o eixo da sanfona: x deitada, y em pé
    function eixo(v, resto) {
      var o = {}; o[retrato ? 'y' : 'x'] = v;
      for (var k in resto) o[k] = resto[k];
      return o;
    }
    medir();
    ScrollTrigger.addEventListener('refreshInit', medir);

    // nas telas grandes as fotos do portfólio precisam estar prontas antes de entrar
    // e decodificadas: imagem que só decodifica quando aparece pisca vazia no primeiro quadro
    $$('.carta img').forEach(function (img) {
      img.loading = 'eager';
      if (img.decode) img.decode().catch(function () { /* a imagem aparece quando chegar */ });
    });

    // estados de partida que nenhum fromTo cobre
    gsap.set(cartas[0], { x: 0, rotation: 0 });
    cartas.slice(1).forEach(function (c, k) {
      gsap.set(c, { rotation: GIRO[k + 1] });
      gsap.set(q(c, '.carta-aberta'), { opacity: 0 });
      gsap.set(q(c, '.carta-fechada'), { opacity: 1 });
      gsap.set(q(c, '.carta-sombra'), { opacity: 0.72 });
    });
    gsap.set(linha, { transformOrigin: '0 50%' });

    var tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });

    // um fromTo por elemento, nunca stagger: no refresh o ScrollTrigger reverte
    // a linha e re-renderiza no zero só os filhos diretos com immediateRender,
    // e o stagger esconde os outros alvos num tween interno (eles voltavam ao
    // estado do css, visíveis antes da hora)
    function cada(alvos, de, para, pos, passo) {
      alvos.forEach(function (el, i) {
        var p = {};
        for (var k in para) p[k] = typeof para[k] === 'function' && k !== 'onComplete' ? para[k](i) : para[k];
        tl.fromTo(el, de, p, pos + i * passo);
      });
    }

    // 1 → 2: o cartaz sobe, cada recorte anda numa velocidade e o arco da loja
    // cresce até encher a tela; a câmera vai até a porta, a porta abre e o vão
    // de papel lá dentro fica do tamanho da tela: é a folha do "Nosso olhar"
    tl.to(texto, { y: function () { return -0.3 * G.vh; }, duration: 1.0 }, 0)
      .to(texto, { opacity: 0, duration: 0.5 }, 0.08)
      // o aviso de rolar já cumpriu o papel: sobe com a colagem e sai logo
      .to(rolar, { y: function () { return -0.3 * G.vh; }, duration: 1.0 }, 0)
      .to(rolar, { opacity: 0, duration: 0.2 }, 0.06);
    pecas.forEach(function (x) { tl.to(x[0], { y: function () { return -x[1] * G.vh; }, duration: 1.0 }, 0); });
    tl.to(arte, { opacity: 0, duration: 0.3 }, 0.55)
      .fromTo(janela, {
        x: function () { return G.A.x - G.J.x; },
        y: function () { return G.A.y - G.J.y; },
        scale: function () { return G.A.w / G.J.w; },
        rotation: 3.5, transformOrigin: '0 0'
      }, { x: 0, y: 0, scale: 1, rotation: 0, duration: 1.0, ease: 'naTela' }, 0.1)
      .fromTo(loja, {
        x: 0, y: 0, scale: 1,
        transformOrigin: function () { return G.P.x + 'px ' + G.P.y + 'px'; }
      }, {
        x: function () { return G.V.x - G.P.x; },
        y: function () { return G.V.y - G.P.y; },
        scale: 5, duration: 0.8, ease: 'naTela'
      }, 0.2)
      // a porta abre para fora, passa do fio e fica do lado de fora do vão
      .fromTo(porta, { scaleX: 1, skewY: 0, svgOrigin: '128 205' }, { scaleX: -0.34, skewY: -8, duration: 0.42, ease: 'naTela' }, 0.28)
      .to(loja, { opacity: 0, duration: 0.15 }, 1.0);

    // 2: a frase acende palavra a palavra, com a tela presa; a faixa amarela
    // é colada quando "fazer sentido" acende e os azulejos do pé viram
    tl.fromTo(olhar, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.22 }, 0.92);
    var passoO = 1.3 / olharPal.length, iEm = 0;
    olharPal.forEach(function (p, i) {
      if (olharEm.contains(p) && !iEm) iEm = i;
      tl.fromTo(p, { opacity: 0.42 }, { opacity: 1, duration: 0.3 }, 1.2 + i * passoO);
    });
    tl.fromTo(olharFaixa, { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: 'saida' }, 1.2 + iEm * passoO);
    olharAz.forEach(function (i, k) {
      var r = giroAz(i);
      tl.fromTo(i, { rotation: r }, { rotation: r + 90, duration: 0.3, ease: 'naTela' }, 1.1 + k * 0.13);
    });
    cada(olharCols, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'saida' }, 2.45, 0.08);

    // 2 → 3: a folha de papel é puxada para cima com a frase; a faixa amarela
    // sobe e estica até virar o primeiro recorte, e os outros dois saem de trás dele
    var T2 = 2.95;
    tl.to([janela, olhar], { y: function () { return -(G.J.y + G.J.h) - 60; }, duration: 0.72, ease: 'naTela' }, T2)
      .to(olharFaixa, { opacity: 0, duration: 0.01 }, T2)
      .fromTo(faixa, {
        opacity: 0,
        x: function () { return G.F.x - G.C.x; },
        y: function () { return G.F.y - G.C.y; },
        scaleX: function () { return G.F.w / G.W; },
        scaleY: function () { return G.F.h / G.H; },
        rotation: -1.4
      }, { opacity: 1, duration: 0.01 }, T2)
      .to(faixa, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, duration: 0.62, ease: 'naTela' }, T2 + 0.01)
      // só opacidade nas camadas com link (nada de visibility): o Tab precisa achar o botão
      .to(olhar, { autoAlpha: 0, duration: 0.01 }, T2 + 0.74)
      .to(janela, { autoAlpha: 0, duration: 0.01 }, T2 + 0.74)
      .fromTo(portfolio, { opacity: 0 }, { opacity: 1, duration: 0.01 }, T2 - 0.01)
      .fromTo(cartas[0], { opacity: 0 }, { opacity: 1, duration: 0.01 }, 3.6)
      .to(faixa, { opacity: 0, duration: 0.16 }, 3.62)
      .fromTo(q(cartas[0], '.carta-foto'), { scale: 1.12 }, { scale: 1, duration: 1.0 }, 3.6)
      .fromTo(cartas.slice(1), { opacity: 0 }, { opacity: 1, duration: 0.01 }, 3.7)
      .fromTo(cartas[1], eixo(0), eixo(function () { return posX(1, 0); }, { duration: 0.55, ease: 'saida' }), 3.7)
      .fromTo(cartas[2], eixo(0), eixo(function () { return posX(2, 0); }, { duration: 0.62, ease: 'saida' }), 3.76)
      // depois de saírem, o primeiro volta para baixo dos outros
      .fromTo(cartas[0], { zIndex: 4 }, { zIndex: 1, duration: 0.01 }, 4.12);
    cada([pRotulo], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, ease: 'saida' }, 3.2, 0.12);
    palavrasEntram(tl, pPal, 3.25, { dur: 0.45, passo: 0.05 });

    // 3: a sanfona abre um recorte de cada vez, da esquerda para a direita;
    // o aberto endireita e os fechados ficam um pouco tortos
    function abrir(i, t) {
      var a = cartas[i], f = cartas[i - 1];
      tl.to(a, eixo(function () { return posX(i, i); }, { rotation: 0, duration: 0.6, ease: 'naTela' }), t)
        .to(f, { rotation: GIRO[i - 1], duration: 0.6, ease: 'naTela' }, t)
        .to(q(f, '.carta-aberta'), { opacity: 0, duration: 0.2 }, t)
        .to(q(f, '.carta-sombra'), { opacity: 0.72, duration: 0.4 }, t + 0.1)
        .to(q(f, '.carta-fechada'), { opacity: 1, duration: 0.25 }, t + 0.35)
        .to(q(a, '.carta-fechada'), { opacity: 0, duration: 0.15 }, t)
        .to(q(a, '.carta-sombra'), { opacity: 0, duration: 0.4 }, t + 0.1)
        .fromTo(q(a, '.carta-aberta'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35, ease: 'saida' }, t + 0.36)
        .fromTo(q(a, '.carta-foto'), { scale: 1.14 }, { scale: 1, duration: 1.0 }, t);
    }
    abrir(1, 4.15);
    abrir(2, 4.95);
    tl.to(corte, { opacity: 0, duration: 0.2 }, 4.95);

    // 3 → 4: o último recorte se dobra e encolhe até virar o primeiro azulejo;
    // uma folha de papel nova sobe por baixo da sanfona.
    // Desde 22/12/2026 ele VIRA o azulejo (pedido do Lucca: o elemento de
    // antes sempre se torna o de depois): enquanto encolhe, corta até um
    // quadrado e ganha a cara do azulejo 01; pousa no lugar dele e fica ali
    // até a etapa 01 assentar embaixo; aí o azulejo de verdade, idêntico,
    // toma o lugar (TROCA).
    var T3 = 5.75, TROCA = 6.71;
    // (o centro do recorte vai ao centro do marco 01, nos dois eixos)
    tl.to(cartas[2], {
        x: function () { return G.d1r.x - (G.C.x + G.W / 2); },
        y: function () { return G.d1r.y - (G.C.y + G.H / 2); },
        scale: function () { return G.m / G.lado; },
        rotation: function () { return 90 + G.g1; }, duration: 0.58, ease: 'naTela'
      }, T3)
      .fromTo(cartas[2], { clipPath: 'inset(-80px -80px -80px -80px)' }, {
        clipPath: function () {
          var y = (G.H - G.lado) / 2, x = (G.W - G.lado) / 2;
          return 'inset(' + y + 'px ' + x + 'px ' + y + 'px ' + x + 'px)';
        }, duration: 0.58, ease: 'naTela', immediateRender: false
      }, T3)
      .fromTo(vira, { opacity: 0 }, { opacity: 1, duration: 0.26 }, T3 + 0.06)
      // o arco nasce deitado (o recorte gira 90°) e fica em pé no pouso, como o
      // miolo do azulejo de verdade, que vira um quarto de volta logo depois
      .fromTo(viraMiolo, { rotation: function () { return giroAz(miolos[0]) - 90; } }, { rotation: function () { return giroAz(miolos[0]); }, duration: 0.25, ease: 'naTela' }, 6.42)
      .to(cartas[2], { opacity: 0, duration: 0.01 }, TROCA)
      .to(pRotulo, { opacity: 0, y: -30, duration: 0.3, ease: 'saida' }, T3)
      .to(pTitulo, { opacity: 0, y: -30, duration: 0.3, ease: 'saida' }, T3 + 0.04)
      .to(cartas[0], eixo('-=60', { opacity: 0, duration: 0.3, ease: 'saida' }), T3)
      .to(cartas[1], eixo('-=60', { opacity: 0, duration: 0.3, ease: 'saida' }), T3)
      .to(portfolio, { opacity: 0, duration: 0.01 }, TROCA + 0.01)
      .fromTo(processo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, T3)
      .fromTo(folhaP, { y: function () { return G.vh * 1.14; } }, { y: 0, duration: 0.6, ease: 'naTela' }, T3 + 0.04)
      .fromTo(contador, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.4, ease: 'saida' }, 6.15)
      .fromTo(linha, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'naTela' }, 6.0)
      // (o de verdade acende por baixo um instante antes, e o recorte sai de cima)
      .fromTo(marcos[0], { opacity: 0 }, { opacity: 1, duration: 0.01 }, TROCA - 0.02)
      .fromTo(miolos[0], { rotation: giroAz(miolos[0]) }, { rotation: giroAz(miolos[0]) + 90, duration: 0.25, ease: 'naTela' }, 6.42);
    cada([prRotulo, prResumo], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, ease: 'saida' }, 6.0, 0.12);
    cada(etapas, { y: 50, opacity: 0 }, { y: 0, opacity: function (i) { return i === 0 ? 1 : 0.42; }, duration: 0.4, ease: 'saida' }, 6.3, 0.07);
    cada(marcos.slice(1), { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 0.4, duration: 0.3, ease: 'saida' }, 6.42, 0.08);
    palavrasEntram(tl, prPal, 6.05, { dur: 0.45, passo: 0.04 });

    // 4: a faixa anda presa na tela, a fita enche de amarelo, cada azulejo
    // vira um quarto de volta e acende, e o número troca
    var T0 = 6.75, TD = 2.25;
    tl.to(trilho, { x: function () { return -G.fim; }, duration: TD }, T0)
      .fromTo(cheio, { scaleX: 0 }, { scaleX: 1, duration: TD }, T0);
    [1, 2, 3].forEach(function (k) {
      var tk = T0 + (TD * k) / 3, r = giroAz(miolos[k]);
      tl.to(fita, { yPercent: -25 * k, duration: 0.16, ease: 'naTela' }, tk - 0.08)
        .to(marcos[k], { opacity: 1, duration: 0.12 }, tk - 0.06)
        .fromTo(miolos[k], { rotation: r }, { rotation: r + 90, duration: 0.22, ease: 'naTela' }, tk - 0.06)
        .to(etapas[k], { opacity: 1, duration: 0.25 }, tk - 0.3);
    });

    // 4 → 5: o azulejo 04 cresce girando até cobrir a tela de amarelo
    tl.fromTo(inund, {
        x: function () { return G.d4.x - G.R; },
        y: function () { return G.d4.y - G.R; },
        scale: function () { return G.m / (2 * G.R); },
        rotation: 0, opacity: 0
      }, { opacity: 1, duration: 0.01 }, 9.0)
      .to(inund, { scale: 1, rotation: 90, duration: 0.75, ease: 'naTela' }, 9.01)
      .to({}, { duration: 0.25 }, 9.76);

    var D = tl.duration();
    filme.style.setProperty('--telas', String(D + 1));

    // o que está à vista recebe clique; o resto, não (o js marca .ativa)
    // (na primeira tela só o aviso de rolar é link, e ele já sumiu em 0.26)
    var faixas = [[inicio, 0, 0.15], [portfolio, 3.7, 5.8]];
    var abertas = [[3.7, 4.4], [4.4, 5.2], [5.2, 5.8]];
    function ativar(self) {
      var t = self.progress * D;
      faixas.forEach(function (f) { f[0].classList.toggle('ativa', t >= f[1] && t < f[2]); });
      cartas.forEach(function (c, i) { c.classList.toggle('aberta', t >= abertas[i][0] && t < abertas[i][1]); });
    }

    var st = ScrollTrigger.create({
      trigger: filme, start: 'top top', end: 'bottom bottom',
      animation: tl, scrub: 0.6, invalidateOnRefresh: true, onUpdate: ativar, onRefresh: ativar
    });

    function irParaMomento(t, suave) {
      var y = st.start + (t / D) * (st.end - st.start);
      window.scrollTo({ top: Math.round(y), behavior: suave ? 'smooth' : 'instant' });
    }
    estado.irParaMomento = irParaMomento;

    // ao voltar de outra aba, o navegador devolve o foco ao último link tocado:
    // isso não é Tab, e não pode levar a página de volta até ele
    var voltou = false;
    function aoVoltar(e) {
      if (e.target !== window) return;
      voltou = true;
      setTimeout(function () { voltou = false; }, 0);
    }
    window.addEventListener('focus', aoVoltar);

    // quem navega por teclado: foco num link do filme leva a rolagem até ele
    function aoFocar(e) {
      if (voltou) return;
      var m = e.target.closest('[data-momento]');
      if (!m) return;
      var t = parseFloat(m.getAttribute('data-momento'));
      if (Math.abs(st.progress * D - t) > (m === inicio ? 0.15 : 0.3)) irParaMomento(t, false);
    }
    filme.addEventListener('focusin', aoFocar);

    window.varandaHome = {
      duracao: D, irPara: irParaMomento, gatilho: st, linha: tl,
      // para os testes: chegou ao momento t e a linha alcançou a rolagem
      // (sem o alvo, logo depois do scrollTo as duas ainda estão iguais no lugar antigo)
      assentado: function (t) { return Math.abs(st.progress - t / D) < 0.01 && Math.abs(tl.progress() - st.progress) < 0.002; }
    };

    return function () {
      ScrollTrigger.removeEventListener('refreshInit', medir);
      ['left', 'top', 'width', 'height'].forEach(function (k) { alvo.style[k] = ''; corte.style[k] = ''; });
      filme.removeEventListener('focusin', aoFocar);
      window.removeEventListener('focus', aoVoltar);
      filme.style.removeProperty('--telas');
      inund.style.width = inund.style.height = '';
      ['left', 'top', 'width', 'height'].forEach(function (k) { faixa.style[k] = ''; });
      corte.style.left = '';
      $$('.camada.ativa, .carta.aberta').forEach(function (el) { el.classList.remove('ativa', 'aberta'); });
      estado.irParaMomento = null;
    };
  }

  /* ---------------------------------------------------------------------
     5: o último recorte, "O site é seu", cresce até cobrir a tela e devolve
     o azul-noite (só na tela grande)
     --------------------------------------------------------------------- */
  function montarCobre() {
    var sec = $('#incluido'), cobre = $('.incluido-cobre'), dono = $('.bento .dono');
    function caixaSec(el) {
      var x = 0, y = 0, e = el;
      while (e && e !== sec) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
    }
    var vw = function () { return window.innerWidth; }, vh = function () { return window.innerHeight; };
    var giroDono = parseFloat(getComputedStyle(dono).getPropertyValue('--giro')) || 0;
    var tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    // sem immediateRender: a fita do recorte ainda espera a própria entrada
    tl.fromTo(dono.children, { opacity: 1 }, { opacity: 0, duration: 0.22, immediateRender: false }, 0)
      .fromTo(cobre, {
        x: function () { return caixaSec(dono).x; },
        y: function () { return caixaSec(dono).y; },
        scaleX: function () { return dono.offsetWidth / vw(); },
        scaleY: function () { return dono.offsetHeight / vh(); },
        rotation: giroDono,
        opacity: 0
      }, { opacity: 1, duration: 0.01 }, 0.22)
      // passa um pouco das bordas para não sobrar canto
      .to(cobre, {
        x: function () { return -0.08 * vw(); },
        y: function () { return sec.offsetHeight - vh() * 1.08; },
        scaleX: 1.16, scaleY: 1.16, rotation: 0, duration: 0.78, ease: 'naTela'
      }, 0.23);
    ScrollTrigger.create({ trigger: sec, start: 'bottom bottom', end: '+=100%', pin: true, scrub: 0.6, animation: tl, invalidateOnRefresh: true });
  }

  /* ---------------------------------------------------------------------
     6: as placas de preço. Tela grande: a pilha encolhe, balança e abre em
     leque a partir de um ponto embaixo; o Negócio sobe mais que as outras.
     --------------------------------------------------------------------- */
  // Em pé (placas uma embaixo da outra, celular e tablet) a pilha fica no
  // lugar da primeira: balança, e as outras duas descem para os lugares delas.
  function montarLeque() {
    var lis = $$('.preco'), FIM = [-1.5, 0, 1.5];
    if (lis[1].offsetTop > lis[0].offsetTop + 10) return lequeEmPe(lis, FIM);
    var dx = function () { return lis[1].offsetLeft - lis[0].offsetLeft; };
    gsap.set(lis, { transformOrigin: '50% 130%' });
    gsap.set(lis[0], { x: dx, y: 14, rotation: -7 });
    gsap.set(lis[2], { x: function () { return -dx(); }, y: 14, rotation: 7 });
    var tl = gsap.timeline({ paused: true });
    tl.to(lis, { scale: 0.95, duration: 0.3, ease: 'naTela' }, 0)
      .to(lis[0], { x: 0, y: 0, rotation: FIM[0], scale: 1, duration: 1.05, ease: 'saida' }, 0.3)
      .to(lis[2], { x: 0, y: 0, rotation: FIM[2], scale: 1, duration: 1.05, ease: 'saida' }, 0.34)
      .to(lis[1], { y: -18, scale: 1, duration: 0.95, ease: 'saida' }, 0.3);
    // depois de abertas, os azulejos da cabeça de cada placa viram um quarto
    $$('.preco-cabeca .az > i').forEach(function (i, k) {
      var r = giroAz(i);
      tl.fromTo(i, { rotation: r }, { rotation: r + 90, duration: 0.5, ease: 'naTela', immediateRender: false }, 0.95 + k * 0.035);
    });
    aoEntrar('.precos', function () { tl.play(); }, 'top 72%');
  }
  function lequeEmPe(lis, FIM) {
    var sobe = function (k) { return lis[0].offsetTop - lis[k].offsetTop; };
    gsap.set(lis, { transformOrigin: '50% 50%' });
    gsap.set(lis[1], { y: function () { return sobe(1) + 12; }, rotation: -3 });
    gsap.set(lis[2], { y: function () { return sobe(2) + 24; }, rotation: 3.5 });
    var tl = gsap.timeline({ paused: true });
    // a pilha balança (a de cima vira para o outro lado) e as placas descem
    tl.to(lis, { scale: 0.96, duration: 0.3, ease: 'naTela' }, 0)
      .to(lis[2], { rotation: -2, duration: 0.3, ease: 'naTela' }, 0)
      .to(lis[0], { rotation: FIM[0], scale: 1, duration: 0.7, ease: 'saida' }, 0.3)
      .to(lis[1], { y: 0, rotation: FIM[1], scale: 1, duration: 1.0, ease: 'saida' }, 0.3)
      .to(lis[2], { y: 0, rotation: FIM[2], scale: 1, duration: 1.15, ease: 'saida' }, 0.4);
    $$('.preco-cabeca .az > i').forEach(function (i, k) {
      var r = giroAz(i);
      tl.fromTo(i, { rotation: r }, { rotation: r + 90, duration: 0.5, ease: 'naTela', immediateRender: false }, 0.95 + k * 0.035);
    });
    aoEntrar(lis[0], function () { tl.play(); }, 'top 72%');
  }

  // no celular cada placa é colada quando chega
  function montarPrecosPequeno() {
    $$('.preco').forEach(function (el, i) {
      gsap.set(el, { opacity: 0, y: 40, rotation: i % 2 ? 3 : -3 });
      aoEntrar(el, function () { gsap.to(el, { opacity: 1, y: 0, rotation: 0, duration: 0.9, ease: 'saida' }); }, 'top 85%');
    });
  }

  /* ---------------------------------------------------------------------
     Entradas das seções que rolam normalmente (cena e pequeno)
     --------------------------------------------------------------------- */
  function entradaTitulo(h) {
    var pal = dividirPalavras(h, true);
    var tl = gsap.timeline({ paused: true });
    var rot = h.parentNode.querySelector('.rotulo');
    if (rot) tl.fromTo(rot, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: 0.7, ease: 'saida' }, 0);
    palavrasEntram(tl, pal, 0.1, { dur: 0.9, passo: 0.06 });
    aoEntrar(h, function () { tl.play(); }, 'top 85%');
  }

  function entradaFila(el, deslocar) {
    var filhos = el.tagName === 'FORM' || !el.children.length ? [el] : Array.prototype.slice.call(el.children);
    gsap.set(filhos, deslocar ? { opacity: 0, y: 28 } : { opacity: 0 });
    aoEntrar(el, function () {
      gsap.to(filhos, { opacity: 1, y: 0, duration: deslocar ? 0.85 : 0.5, stagger: 0.08, ease: 'saida' });
    }, 'top 88%');
  }

  // os recortes do incluído são colados um a um, entrando girados e
  // assentando sem quicar; a fita prende depois; o 30 conta de 0 a 30
  function montarIncluido(deslocar) {
    var itens = $$('.bento li'), n = $('.garantia-n'), fitas = $$('.bento .fita');
    if (!deslocar) {
      gsap.set(itens, { opacity: 0 });
      aoEntrar('.bento', function () { gsap.to(itens, { opacity: 1, duration: 0.5, stagger: 0.06 }); }, 'top 80%');
      return null;
    }
    var r0 = itens.map(function (el) { return gsap.getProperty(el, 'rotation'); });
    itens.forEach(function (el, i) { gsap.set(el, { opacity: 0, y: -46, rotation: r0[i] + (i % 2 ? 6 : -6) }); });
    gsap.set(fitas, { opacity: 0, scale: 1.3 });
    n.textContent = '0';
    aoEntrar('.bento', function () {
      itens.forEach(function (el, i) { gsap.to(el, { opacity: 1, y: 0, rotation: r0[i], duration: 0.95, delay: i * 0.09, ease: 'saida' }); });
      gsap.to(fitas, { opacity: 1, scale: 1, duration: 0.35, stagger: 0.14, delay: 0.6, ease: 'saida' });
      var o = { v: 0 };
      gsap.to(o, { v: 30, duration: 1.4, delay: 0.5, ease: 'saida', onUpdate: function () { n.textContent = Math.round(o.v); } });
    }, 'top 80%');
    return function () { n.textContent = '30'; };
  }

  // a frase acende com a rolagem e a faixa amarela é colada na palavra marcada
  function acenderComRolagem(h) {
    var pal = dividirPalavras(h, false), em = $('em', h), faixa = $('.faixa', h);
    var tl = gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 82%', end: 'bottom 64%', scrub: 0.5 } });
    var iEm = -1;
    pal.forEach(function (p, i) {
      if (em && iEm < 0 && em.contains(p)) iEm = i;
      tl.fromTo(p, { opacity: 0.42 }, { opacity: 1, duration: 0.1, ease: 'none' }, i * 0.1);
    });
    if (faixa) tl.fromTo(faixa, { scaleX: 0 }, { scaleX: 1, duration: 0.16, ease: 'saida' }, Math.max(0, iEm) * 0.1);
  }

  function montarSobre() {
    acenderComRolagem($('#titulo-sobre'));
    var tl = gsap.timeline({ scrollTrigger: { trigger: '.sobre-linha', start: 'top 90%', end: 'top 50%', scrub: 0.5 } });
    // o botão vira fita: a pílula achata e a fita é puxada até as bordas
    tl.fromTo('.sobre-pilula', { opacity: 1, scaleX: 1, scaleY: 1 }, { scaleX: 0.6, scaleY: 0.05, opacity: 0, duration: 0.55, ease: 'naTela' }, 0)
      .fromTo('.sobre-fio', { scaleX: 0.235 }, { scaleX: 1, duration: 1, ease: 'naTela' }, 0.1);
  }

  // as tiras de papel entram da direita, giradas, e assentam uma depois da outra
  function montarDuvidas(deslocar) {
    var linhas = $$('.duvida');
    var r0 = linhas.map(function (el) { return gsap.getProperty(el, 'rotation'); });
    linhas.forEach(function (el, i) { gsap.set(el, deslocar ? { x: deslocar, opacity: 0, rotation: r0[i] + 3 } : { opacity: 0 }); });
    aoEntrar('.duvidas-lista', function () {
      linhas.forEach(function (el, i) {
        gsap.to(el, deslocar ? { x: 0, opacity: 1, rotation: r0[i], duration: 0.85, delay: i * 0.07, ease: 'saida' } : { opacity: 1, duration: 0.5, delay: i * 0.05 });
      });
    }, 'top 80%');
  }

  // o símbolo é colado de novo, como na abertura, e a tira de azulejo vira
  function montarFecho(deslocar) {
    var arte = $('.contato-arte');
    if (!deslocar) {
      gsap.set(arte, { opacity: 0 });
      aoEntrar(arte, function () { gsap.to(arte, { opacity: 1, duration: 0.6 }); });
      return;
    }
    var tl = gsap.timeline({ paused: true });
    colarSimbolo(tl, pecasSimbolo($('.ct-simbolo')), 0);
    aoEntrar(arte, function () { tl.play(); }, 'top 85%');
    girarTira('.contato-tira');
  }

  // celular: o portfólio e o processo entram ao chegar; a linha enche com a rolagem
  function montarPequeno() {
    ['#titulo-portfolio', '#titulo-processo'].forEach(function (s) { entradaTitulo($(s)); });
    acenderComRolagem($('#titulo-olhar'));
    entradaFila($('.olhar-colunas'), true);
    girarTira('.olhar-tira');
    $$('.carta').forEach(function (c) {
      gsap.set(c, { opacity: 0, y: 40 });
      aoEntrar(c, function () { gsap.to(c, { opacity: 1, y: 0, duration: 0.9, ease: 'saida' }); }, 'top 88%');
    });
    entradaFila($('.processo-resumo'), true);
    gsap.fromTo('.trilho-cheio', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.trilho', start: 'top 70%', end: 'bottom 70%', scrub: 0.5 } });
    $$('.etapa').forEach(function (e) {
      var miolo = e.querySelector('.marco > i'), r = giroAz(miolo);
      gsap.set(e, { opacity: 0, y: 30 });
      gsap.set(miolo, { rotation: r - 90 });
      aoEntrar(e, function () {
        gsap.to(e, { opacity: 1, y: 0, duration: 0.8, ease: 'saida' });
        gsap.to(miolo, { rotation: r, duration: 0.6, delay: 0.25, ease: 'naTela' });
      }, 'top 72%');
    });
  }

  // prazo e pagamento: a ficha é colada girando pouco e assenta; as duas
  // partes entram em fila; a barra do pagamento enche na ordem em que se
  // paga, primeiro os 30 e depois os 70, e as legendas acendem por último.
  // Com movimento reduzido a ficha inteira só aparece.
  function montarCondicoes(deslocar) {
    var ficha = $('[data-condicoes]');
    if (!ficha) return;
    if (!deslocar) {
      gsap.set(ficha, { opacity: 0 });
      aoEntrar(ficha, function () { gsap.to(ficha, { opacity: 1, duration: 0.6, ease: 'saida' }); }, 'top 88%');
      return;
    }
    var partes = $$('.condicao', ficha), barras = $$('.parcela-barra', ficha), legendas = $$('.parcela-quando', ficha);
    gsap.set(ficha, { opacity: 0, y: 40, rotation: -2.6 });
    gsap.set(partes, { opacity: 0, y: 16 });
    gsap.set(barras, { clipPath: 'inset(0% 100% 0% 0%)' });
    gsap.set(legendas, { opacity: 0 });
    aoEntrar(ficha, function () {
      gsap.timeline()
        .to(ficha, { opacity: 1, y: 0, rotation: -0.4, duration: 0.8, ease: 'saida' }, 0)
        .to(partes, { opacity: 1, y: 0, duration: 0.6, stagger: 0.12, ease: 'saida' }, 0.25)
        .to(barras[0], { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.45, ease: 'saida' }, 0.6)
        .to(barras[1], { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'saida' }, 0.95)
        .to(legendas, { opacity: 1, duration: 0.4, stagger: 0.1, ease: 'saida' }, 1.15);
    }, 'top 85%');
  }

  function montarReduzido() {
    // tudo aparece ao chegar, sem sair do lugar
    $$('[data-palavras]').forEach(function (h) {
      if (h.id === 'titulo-inicio') return;
      gsap.set(h, { opacity: 0 });
      aoEntrar(h, function () { gsap.to(h, { opacity: 1, duration: 0.6 }); }, 'top 88%');
    });
    $$('.carta, .etapa, .preco').forEach(function (el) {
      gsap.set(el, { opacity: 0 });
      aoEntrar(el, function () { gsap.to(el, { opacity: 1, duration: 0.5 }); }, 'top 90%');
    });
    $$('[data-fila]').forEach(function (el) { entradaFila(el, false); });
    montarCondicoes(false);
    montarIncluido(false);
    montarDuvidas(0);
    montarFecho(false);
  }

  /* ---------------------------------------------------------------------
     Liga tudo, depois das fontes (as medidas dependem delas)
     --------------------------------------------------------------------- */
  function iniciar() {
    var mm = gsap.matchMedia();
    // as condições se sobrepõem de propósito: vale a primeira da ordem
    // reduzido, cena, retrato, pequeno (o pequeno pega o que sobra)
    mm.add({
      cena: '(min-width: 1024px) and (min-height: 560px) and (min-aspect-ratio: 1001/1000) and (prefers-reduced-motion: no-preference)',
      retrato: '(max-aspect-ratio: 1/1) and (min-width: 320px) and (min-height: 540px) and (prefers-reduced-motion: no-preference)',
      pequeno: '(prefers-reduced-motion: no-preference)',
      reduzido: '(prefers-reduced-motion: reduce)'
    }, function (ctx) {
      var c = ctx.conditions;
      var modo = c.reduzido ? 'reduzido' : c.cena ? 'cena' : c.retrato ? 'retrato' : 'pequeno';
      var filme = modo === 'cena' || modo === 'retrato';
      var limpar = [];
      if (filme) doc.classList.add('cena');
      if (modo === 'retrato') doc.classList.add('retrato');

      var intro = montarIntro(modo);
      estado.intro = intro ? function () { intro.play(); estado.intro = null; } : null;

      if (modo === 'reduzido') {
        montarReduzido();
      } else {
        if (filme) limpar.push(montarFilme()); else montarPequeno();
        $$('#incluido [data-palavras], #investimento [data-palavras], #duvidas [data-palavras], #contato [data-palavras]').forEach(entradaTitulo);
        $$('[data-fila]').forEach(function (el) { entradaFila(el, true); });
        montarCondicoes(true);
        limpar.push(montarIncluido(true));
        if (filme) { montarCobre(); montarLeque(); } else { montarPrecosPequeno(); }
        montarSobre();
        montarDuvidas(modo === 'cena' ? 90 : modo === 'retrato' ? 48 : 32);
        montarFecho(true);
      }

      return function () {
        doc.classList.remove('cena', 'retrato');
        limpar.forEach(function (f) { if (f) f(); });
        estado.intro = null;
      };
    });

    estado.iniciado = true;
    liberar(false);
    var abriu = tocarAbertura();
    if (!abriu && estado.intro) estado.intro();
    ScrollTrigger.refresh();

    // endereço com âncora: o layout mudou depois da rolagem do navegador.
    // Com a abertura, a ida à âncora espera a cortina sair.
    if (location.hash) {
      var alvo = document.getElementById(location.hash.slice(1));
      if (alvo) {
        var irAncora = function () { irParaAlvo(alvo, false); };
        if (abriu) estado.depoisAbertura = irAncora; else requestAnimationFrame(irAncora);
      }
    }
  }

  var fontes = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  var esperou = false;
  function uma() { if (!esperou) { esperou = true; iniciar(); } }
  fontes.then(uma, uma);
  setTimeout(uma, 1500);
})();
