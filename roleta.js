/* Roleta do primeiro cliente — o sorteio é feito no servidor (web_roleta_girar).
   Este arquivo só mostra a animação até a fatia que o servidor sorteou. */
(function () {
  'use strict';

  var PREMIOS = [
    { premio: 'pct5', rotulo: '5%', sub: 'OFF', cor: '#339653', texto: '#FFFFFF',
      grande: '5% OFF', selo: 'VOCÊ GANHOU!', frase: 'no seu primeiro pedido',
      condicao: 'Sem pedido mínimo · desconto de até R$ 10' },
    { premio: 'pct10', rotulo: '10%', sub: 'OFF', cor: '#FCF5E5', texto: '#1F663A',
      grande: '10% OFF', selo: 'VOCÊ GANHOU!', frase: 'no seu primeiro pedido',
      condicao: 'Sem pedido mínimo · desconto de até R$ 20' },
    { premio: 'frete_gratis', rotulo: 'Frete', sub: 'GRÁTIS', cor: '#F06838', texto: '#FFFFFF',
      grande: 'Frete grátis', selo: 'VOCÊ GANHOU!', frase: 'na entrega do seu primeiro pedido',
      condicao: 'Em pedidos a partir de 6 marmitas' },
    { premio: 'fixo5', rotulo: 'R$ 5', sub: 'OFF', cor: '#FCF5E5', texto: '#D14E22',
      grande: 'R$ 5 OFF', selo: 'VOCÊ GANHOU!', frase: 'no seu primeiro pedido',
      condicao: 'Em pedidos a partir de R$ 100' },
    { premio: 'pct15', rotulo: '15%', sub: 'OFF', cor: '#1F663A', texto: '#FFFFFF',
      grande: '15% OFF', selo: 'VOCÊ GANHOU!', frase: 'no seu primeiro pedido — que sorte!',
      condicao: 'Em pedidos a partir de 6 marmitas · desconto de até R$ 30' },
    { premio: 'consolo5', rotulo: 'Quase!', sub: '', cor: '#E2DB56', texto: '#55500E',
      grande: '5% OFF', selo: 'QUASE! MAS VOCÊ GANHOU',
      frase: 'Consolo garantido no seu primeiro pedido — ninguém sai de mãos vazias.',
      condicao: 'Sem pedido mínimo · desconto de até R$ 10' }
  ];
  var FATIA = 60;
  var reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var root = null, els = {}, opcoes = {}, cupomPendente = null;
  var rotacaoAtual = -90, girando = false, telefoneAtual = '';
  var sb = null;

  function dg(s) { return String(s || '').replace(/\D/g, ''); }
  function telNorm(s) {
    var d = dg(s);
    if ((d.length === 12 || d.length === 13) && d.slice(0, 2) === '55') d = d.slice(2);
    return d;
  }
  function fmtTel(v) {
    var d = telNorm(v).slice(0, 11), k = d.length > 10 ? 7 : 6;
    if (d.length > k) return '(' + d.slice(0, 2) + ') ' + d.slice(2, k) + '-' + d.slice(k);
    if (d.length > 2) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    return d;
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function lerJSON(chave, padrao) {
    try {
      var v = JSON.parse(localStorage.getItem(chave) || 'null');
      return v == null ? padrao : v;
    } catch (e) { return padrao; }
  }
  function gravar(chave, valor) {
    try {
      if (valor == null) localStorage.removeItem(chave);
      else localStorage.setItem(chave, typeof valor === 'string' ? valor : JSON.stringify(valor));
    } catch (e) {}
  }
  function clienteSupabase() {
    if (window.LISE_SB) return window.LISE_SB;
    if (sb) return sb;
    try {
      if (window.supabase && window.SUPABASE_URL && window.SUPABASE_KEY) {
        sb = window.supabase.createClient(
          String(window.SUPABASE_URL).trim(), String(window.SUPABASE_KEY).trim());
      }
    } catch (e) { sb = null; }
    return sb;
  }
  function metaPremio(cupom) {
    var i = cupom && Number.isFinite(Number(cupom.fatia)) ? Number(cupom.fatia) : -1;
    if (i >= 0 && i < PREMIOS.length) return PREMIOS[i];
    return PREMIOS.find(function (p) { return p.premio === (cupom && cupom.premio); }) || PREMIOS[0];
  }
  function normalizarCupom(d) {
    if (!d || !d.codigo || !d.premio) return null;
    var meta = metaPremio(d);
    return {
      codigo: String(d.codigo),
      premio: String(d.premio),
      titulo: String(d.titulo || meta.grande),
      condicao: String(d.condicao || meta.condicao),
      fatia: Number(d.fatia == null ? PREMIOS.indexOf(meta) : d.fatia),
      percentual: Number(d.percentual || 0),
      valor_fixo: Number(d.valor_fixo || 0),
      teto: d.teto == null ? null : Number(d.teto),
      minimo_valor: Number(d.minimo_valor || 0),
      minimo_unidades: Number(d.minimo_unidades || 0),
      frete_gratis: !!d.frete_gratis,
      telefone: telNorm(d.telefone),
      expira_em: d.expira_em || null,
      usado: !!d.usado,
      vencido: !!d.vencido
    };
  }
  function getCupom() {
    var c = normalizarCupom(lerJSON('lise_roleta_cupom', null));
    if (!c) return null;
    if (c.expira_em && new Date(c.expira_em).getTime() <= Date.now()) c.vencido = true;
    return c;
  }
  function cupomValido(c) { return !!c && !c.usado && !c.vencido; }
  function salvarCupom(d) {
    var c = normalizarCupom(d);
    if (!c) return null;
    gravar('lise_roleta_cupom', c);
    gravar('lise_roleta_girou', c.telefone || telefoneAtual);
    try {
      window.dispatchEvent(new CustomEvent('lise:roleta-cupom', { detail: c }));
    } catch (e) {}
    return c;
  }
  function limparCupom() { gravar('lise_roleta_cupom', null); }
  function marcarUsado(codigo) {
    var c = getCupom();
    if (c && (!codigo || c.codigo === codigo)) limparCupom();
    if (c && c.telefone) gravar('lise_roleta_girou', c.telefone);
  }
  function lerLocal(chave) { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function jaGirouLocal() { return !!lerLocal('lise_roleta_girou'); }
  function conhecidoAntigoLocal() {
    var ultimo = lerJSON('lise_last', null);
    return !!(ultimo && ultimo.items && ultimo.items.length);
  }
  function telefoneSalvo() {
    var co = lerJSON('lise_co', {});
    return telNorm(co && co.tel);
  }

  function criarDOM() {
    if (root) return;
    root = document.createElement('div');
    root.className = 'lr-overlay';
    root.id = 'liseRoleta';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Roleta de desconto do primeiro pedido');
    root.innerHTML =
      '<div class="lr-card">' +
        '<div class="lr-topo"><img class="lr-logo" src="logo.png" alt="Lise Cozinha">' +
        '<button class="lr-fechar" type="button" aria-label="Fechar a roleta">✕</button></div>' +

        '<section class="lr-tela" data-tela="chamada">' +
          '<span class="lr-pill-presente">PRESENTE DA LISE COZINHA</span>' +
          '<h2>Gire e ganhe um <span class="lr-destaque">desconto</span> no seu primeiro pedido</h2>' +
          '<p class="lr-sub">Todo giro ganha um prêmio — e ele soma com o desconto do kit. Boa sorte!</p>' +
          '<ul class="lr-chips" aria-label="Prêmios possíveis"><li>5% OFF</li><li>10% OFF</li><li>15% OFF</li><li>R$ 5 OFF</li><li>Frete grátis</li></ul>' +
          '<form class="lr-form" novalidate>' +
            '<label for="lrTelefone">Seu WhatsApp (com DDD)</label>' +
            '<input class="lr-telefone" id="lrTelefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(48) 99999-9999">' +
            '<p class="lr-dica">É só pra identificar o seu giro — 1 giro por pessoa, sem spam.</p>' +
            '<p class="lr-erro" role="alert"></p>' +
            '<button class="lr-principal" type="submit">Quero girar</button>' +
          '</form>' +
          '<p class="lr-regras">1 giro por pessoa · cupom vale por 7 dias · soma com o desconto do kit</p>' +
        '</section>' +

        '<section class="lr-tela" data-tela="roleta">' +
          '<span class="lr-pill-presente">BOA SORTE!</span>' +
          '<h2>Gire a <span class="lr-destaque">roleta</span></h2>' +
          '<p class="lr-sub" data-sub-roleta>Toque em GIRAR e cruze os dedos.</p>' +
          '<div class="lr-roda" data-roda>' +
            '<svg class="lr-svg" viewBox="0 0 400 400" role="img" aria-label="Roleta com 6 fatias: 5% OFF, 10% OFF, frete grátis, R$ 5 OFF, 15% OFF e Quase, que vale 5% OFF de consolo">' +
              '<circle cx="200" cy="200" r="197" fill="#1F663A"></circle>' +
              '<g data-grupo></g>' +
              '<circle cx="200" cy="200" r="64" fill="#FFFBF3" stroke="#F7B195" stroke-width="3"></circle>' +
            '</svg>' +
            '<svg class="lr-ponteiro" data-ponteiro viewBox="0 0 46 58" aria-hidden="true">' +
              '<path d="M23 56 C23 56 5 33 5 19 A18 18 0 1 1 41 19 C41 33 23 56 23 56 Z" fill="#F06838" stroke="#FFFBF3" stroke-width="3"></path>' +
              '<circle cx="23" cy="19" r="7" fill="#FFFBF3"></circle>' +
            '</svg>' +
            '<button class="lr-centro" type="button">GIRAR</button>' +
          '</div>' +
          '<button class="lr-principal lr-verde" type="button" data-girar>Girar a roleta</button>' +
          '<p class="lr-regras" data-regras>1 giro por pessoa · cupom vale por 7 dias · soma com o desconto do kit</p>' +
          '<div class="lr-resultado" data-resultado aria-live="polite">' +
            '<span class="lr-selo" data-selo>VOCÊ GANHOU!</span>' +
            '<p class="lr-premio" data-premio>10% OFF</p>' +
            '<p class="lr-premio-sub" data-premio-sub>no seu primeiro pedido</p>' +
            '<p class="lr-condicao" data-condicao></p>' +
            '<div class="lr-cupom"><span class="lr-codigo" data-codigo></span>' +
            '<button class="lr-copiar" type="button">Copiar</button></div>' +
            '<p class="lr-validade" data-validade></p>' +
            '<button class="lr-principal" type="button" data-usar>Usar no meu pedido</button>' +
          '</div>' +
        '</section>' +

        '<section class="lr-tela" data-tela="mensagem">' +
          '<div class="lr-mensagem"><div class="lr-icone" data-msg-icone>🧡</div>' +
          '<h3 data-msg-titulo></h3><p data-msg-texto></p></div>' +
          '<button class="lr-principal" type="button" data-msg-acao>Continuar</button>' +
          '<button class="lr-secundario" type="button" data-msg-fechar>Fechar</button>' +
        '</section>' +
        '<div class="lr-confete-area" data-confete aria-hidden="true"></div>' +
        '<div class="lr-toast" data-toast role="status"></div>' +
      '</div>';
    document.body.appendChild(root);

    els.fechar = root.querySelector('.lr-fechar');
    els.form = root.querySelector('.lr-form');
    els.telefone = root.querySelector('.lr-telefone');
    els.erro = root.querySelector('.lr-erro');
    els.enviar = els.form.querySelector('button[type="submit"]');
    els.grupo = root.querySelector('[data-grupo]');
    els.roda = root.querySelector('[data-roda]');
    els.ponteiro = root.querySelector('[data-ponteiro]');
    els.centro = root.querySelector('.lr-centro');
    els.girar = root.querySelector('[data-girar]');
    els.resultado = root.querySelector('[data-resultado]');
    els.subRoleta = root.querySelector('[data-sub-roleta]');
    els.regras = root.querySelector('[data-regras]');
    els.toast = root.querySelector('[data-toast]');

    montarRoda();
    aplicarRotacao();

    els.fechar.addEventListener('click', function () { fechar(true); });
    root.addEventListener('click', function (e) { if (e.target === root) fechar(true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root && !root.hidden) fechar(true);
    });
    els.telefone.addEventListener('input', function () {
      els.telefone.value = fmtTel(els.telefone.value);
      els.telefone.classList.remove('erro');
      els.erro.classList.remove('visivel');
    });
    els.form.addEventListener('submit', function (e) {
      e.preventDefault();
      pedirGiro();
    });
    els.girar.addEventListener('click', girarAnimacao);
    els.centro.addEventListener('click', girarAnimacao);
    root.querySelector('.lr-copiar').addEventListener('click', copiarCodigo);
    root.querySelector('[data-usar]').addEventListener('click', usarCupom);
    root.querySelector('[data-msg-fechar]').addEventListener('click', function () { fechar(true); });
    root.querySelector('[data-msg-acao]').addEventListener('click', function () {
      var acao = root.querySelector('[data-msg-acao]').dataset.acao;
      if (acao === 'cardapio') { location.href = 'cardapio.html'; return; }
      fechar(false);
      if (typeof opcoes.onContinuar === 'function') opcoes.onContinuar();
    });
  }

  function ponto(angulo, raio) {
    var rad = angulo * Math.PI / 180;
    return [200 + raio * Math.sin(rad), 200 - raio * Math.cos(rad)];
  }
  function montarRoda() {
    var NS = 'http://www.w3.org/2000/svg';
    function el(nome, attrs) {
      var e = document.createElementNS(NS, nome);
      Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      return e;
    }
    PREMIOS.forEach(function (premio, i) {
      var a0 = i * FATIA, a1 = a0 + FATIA, meio = a0 + FATIA / 2;
      var p0 = ponto(a0, 176), p1 = ponto(a1, 176);
      els.grupo.appendChild(el('path', {
        d: 'M200,200 L' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) +
           ' A176,176 0 0 1 ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' Z',
        fill: premio.cor, stroke: '#FFFBF3', 'stroke-width': 3
      }));
      var g = el('g', { transform: 'rotate(' + meio + ' 200 200)' });
      var principal = el('text', {
        x: 200, y: premio.sub ? 92 : 104, 'text-anchor': 'middle',
        'font-family': 'Sora, sans-serif', 'font-weight': 800,
        'font-size': premio.rotulo.length > 4 ? 31 : 37, fill: premio.texto
      });
      principal.textContent = premio.rotulo;
      g.appendChild(principal);
      if (premio.sub) {
        var sub = el('text', {
          x: 200, y: 118, 'text-anchor': 'middle',
          'font-family': 'Sora, sans-serif', 'font-weight': 700,
          'font-size': 16, 'letter-spacing': 3, fill: premio.texto
        });
        sub.textContent = premio.sub;
        g.appendChild(sub);
      }
      els.grupo.appendChild(g);
    });
    for (var d = 0; d < 18; d++) {
      var pd = ponto(d * 20 + 10, 187);
      els.grupo.appendChild(el('circle', {
        cx: pd[0].toFixed(1), cy: pd[1].toFixed(1), r: 4.5,
        fill: d % 2 ? '#E2DB56' : '#FFF3D6'
      }));
    }
  }
  function aplicarRotacao() {
    if (els.grupo) els.grupo.setAttribute('transform', 'rotate(' + rotacaoAtual + ' 200 200)');
  }
  function mostrarTela(nome) {
    root.querySelectorAll('[data-tela]').forEach(function (t) {
      t.classList.toggle('ativa', t.dataset.tela === nome);
    });
    var card = root.querySelector('.lr-card');
    if (card) card.scrollTop = 0;
  }
  function mostrarErro(texto) {
    els.erro.textContent = texto;
    els.erro.classList.add('visivel');
    els.telefone.classList.add('erro');
  }
  function toast(texto) {
    els.toast.textContent = texto;
    els.toast.classList.add('visivel');
    clearTimeout(els.toast._t);
    els.toast._t = setTimeout(function () { els.toast.classList.remove('visivel'); }, 3200);
  }
  function vibrar(padrao) {
    if (navigator.vibrate) { try { navigator.vibrate(padrao); } catch (e) {} }
  }

  function abrir(novasOpcoes) {
    criarDOM();
    opcoes = novasOpcoes || {};
    telefoneAtual = telNorm(opcoes.telefone || telefoneSalvo());
    els.telefone.value = telefoneAtual ? fmtTel(telefoneAtual) : '';
    els.erro.classList.remove('visivel');
    els.telefone.classList.remove('erro');
    els.enviar.disabled = false;
    els.enviar.textContent = jaGirouLocal() && !cupomValido(getCupom())
      ? 'Ver meu cupom' : 'Quero girar';

    var cupom = getCupom();
    root.hidden = false;
    document.body.style.overflow = 'hidden';

    if (cupomValido(cupom)) {
      cupomPendente = cupom;
      mostrarResultado(cupom, true);
      mostrarTela('roleta');
    } else if (cupom && cupom.vencido) {
      mostrarMensagem('⌛', 'Seu cupom venceu',
        'O cupom da roleta valia por 7 dias e já passou do prazo. ' +
        'Você pode montar seu pedido normalmente — o desconto do kit continua valendo.',
        'Montar meu pedido', 'cardapio');
    } else if (opcoes.clienteAntigo) {
      mostrarMensagem('🧡', 'Você já é cliente da Lise',
        'A roleta é um presente para o primeiro pedido. ' +
        'Seu desconto do kit continua valendo normalmente.',
        'Montar meu pedido', 'cardapio');
    } else {
      mostrarTela('chamada');
      setTimeout(function () {
        if (!telefoneAtual && window.innerWidth > 700) els.telefone.focus();
      }, 250);
    }
  }
  function fechar(marcar) {
    if (!root || root.hidden) return;
    root.hidden = true;
    document.body.style.overflow = document.querySelector('#sh.on,#qz.on') ? 'hidden' : '';
    if (marcar && !cupomValido(getCupom())) gravar('lise_roleta_fechada', String(Date.now()));
    if (typeof opcoes.onFechar === 'function') opcoes.onFechar();
  }
  function mostrarMensagem(icone, titulo, texto, botao, acao) {
    root.querySelector('[data-msg-icone]').textContent = icone;
    root.querySelector('[data-msg-titulo]').textContent = titulo;
    root.querySelector('[data-msg-texto]').textContent = texto;
    var b = root.querySelector('[data-msg-acao]');
    b.textContent = botao || 'Continuar';
    b.dataset.acao = acao || '';
    mostrarTela('mensagem');
  }

  function comTimeout(promessa, ms) {
    return Promise.race([
      promessa,
      new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error('timeout')); }, ms);
      })
    ]);
  }

  async function pedirGiro() {
    telefoneAtual = telNorm(els.telefone.value);
    if (telefoneAtual.length < 10 || telefoneAtual.length > 11) {
      mostrarErro('Confira o número: precisa do DDD + o número do celular.');
      els.telefone.focus();
      return;
    }
    var cliente = clienteSupabase();
    if (!cliente) {
      mostrarMensagem('📶', 'Roleta indisponível agora',
        'Não conseguimos falar com o sistema neste momento. ' +
        'Você pode montar seu pedido normalmente e tentar a roleta depois.',
        'Montar meu pedido', 'cardapio');
      return;
    }

    els.enviar.disabled = true;
    els.enviar.textContent = 'Conferindo…';
    els.erro.classList.remove('visivel');

    try {
      var resposta = await comTimeout(
        cliente.rpc('web_roleta_girar', { p_tel: telefoneAtual }), 15000);
      if (resposta.error) throw resposta.error;
      var data = resposta.data;
      if (!data || !data.ok) {
        if (data && data.erro === 'cliente_antigo') {
          gravar('lise_roleta_antigo', telefoneAtual);
          mostrarMensagem('🧡', 'Você já é cliente da Lise',
            'A roleta é um presente para o primeiro pedido. ' +
            'Seu desconto do kit continua valendo normalmente.',
            'Montar meu pedido', 'cardapio');
        } else if (data && data.erro === 'limite') {
          mostrarErro('Muitas tentativas seguidas. Espere um pouquinho e tente de novo.');
        } else if (data && data.erro === 'telefone') {
          mostrarErro('Confira o número: precisa do DDD + o número do celular.');
        } else {
          mostrarMensagem('📶', 'Roleta indisponível agora',
            'Não conseguimos liberar seu giro neste momento. ' +
            'Você pode montar seu pedido normalmente e tentar depois.',
            'Montar meu pedido', 'cardapio');
        }
        return;
      }

      var cupomGuardado = getCupom();
      var cupom = normalizarCupom(data);
      if (!(data.ja_girou && (cupom.usado || cupom.vencido) &&
            cupomValido(cupomGuardado) &&
            cupomGuardado.telefone !== cupom.telefone)) {
        cupom = salvarCupom(data);
      }
      cupomPendente = cupom;
      if (typeof opcoes.onCupom === 'function') opcoes.onCupom(cupom);

      if (data.ja_girou) {
        if (cupom.usado) {
          mostrarMensagem('🧡', 'Você já usou seu cupom',
            'Cada pessoa gira uma vez e usa o cupom uma vez. ' +
            'O desconto do kit continua valendo nos próximos pedidos.',
            'Montar meu pedido', 'cardapio');
        } else if (cupom.vencido) {
          mostrarMensagem('⌛', 'Seu cupom venceu',
            'O cupom da roleta valia por 7 dias e já passou do prazo. ' +
            'Você pode montar seu pedido normalmente.',
            'Montar meu pedido', 'cardapio');
        } else {
          mostrarResultado(cupom, true);
          mostrarTela('roleta');
        }
        return;
      }

      prepararRoleta();
      mostrarTela('roleta');
    } catch (e) {
      var msg = String((e && (e.message || e.code)) || '');
      if (/web_roleta_girar|PGRST202|Could not find the function/i.test(msg)) {
        mostrarMensagem('🎡', 'A roleta está quase pronta',
          'Ela ainda não foi liberada no sistema. ' +
          'Você pode montar seu pedido normalmente — nada fica travado.',
          'Montar meu pedido', 'cardapio');
      } else {
        mostrarErro('Não conseguimos conferir agora. Confira a internet e tente de novo — seu giro não se perde.');
      }
    } finally {
      els.enviar.disabled = false;
      els.enviar.textContent = jaGirouLocal() && !cupomValido(getCupom())
        ? 'Ver meu cupom' : 'Quero girar';
    }
  }

  function prepararRoleta() {
    els.resultado.classList.remove('visivel');
    els.roda.classList.remove('compacta');
    els.girar.style.display = '';
    els.girar.disabled = false;
    els.centro.disabled = false;
    els.centro.textContent = 'GIRAR';
    els.centro.classList.remove('girando');
    els.regras.style.display = '';
    els.subRoleta.textContent = 'Toque em GIRAR e cruze os dedos.';
  }

  function girarAnimacao() {
    if (girando || !cupomPendente) return;
    girando = true;
    els.resultado.classList.remove('visivel');
    els.roda.classList.remove('compacta');
    els.girar.disabled = true;
    els.centro.disabled = true;
    els.centro.textContent = 'GIRANDO';
    els.centro.classList.add('girando');
    els.subRoleta.textContent = 'Girando… boa sorte!';

    var indice = Math.max(0, Math.min(5, Number(cupomPendente.fatia) || 0));
    var centroFatia = indice * FATIA + FATIA / 2;
    var desvio = Math.random() * 34 - 17;
    var destinoMod = -centroFatia + desvio;
    var delta = ((destinoMod - rotacaoAtual) % 360 + 360) % 360;
    var voltas = reduzMovimento ? 1 : 6;
    var inicial = rotacaoAtual;
    var final = rotacaoAtual + voltas * 360 + delta;
    var duracao = reduzMovimento ? 900 : 5400;
    var inicio = null, ultimaFatia = -1;

    function quadro(agora) {
      if (inicio === null) inicio = agora;
      var t = Math.min((agora - inicio) / duracao, 1);
      var ease = 1 - Math.pow(1 - t, 5);
      rotacaoAtual = inicial + (final - inicial) * ease;
      aplicarRotacao();
      var local = ((-rotacaoAtual % 360) + 360) % 360;
      var fatiaPonteiro = Math.floor(local / FATIA);
      if (fatiaPonteiro !== ultimaFatia) {
        if (ultimaFatia !== -1 && t < 0.98) {
          els.ponteiro.classList.remove('tick');
          void els.ponteiro.getBoundingClientRect();
          els.ponteiro.classList.add('tick');
          vibrar(8);
        }
        ultimaFatia = fatiaPonteiro;
      }
      if (t < 1) {
        requestAnimationFrame(quadro);
      } else {
        rotacaoAtual = final;
        aplicarRotacao();
        girando = false;
        els.centro.textContent = 'GIRAR';
        els.centro.classList.remove('girando');
        mostrarResultado(cupomPendente, false);
        vibrar([35, 60, 35]);
        soltarConfete();
      }
    }
    requestAnimationFrame(quadro);
  }

  function mostrarResultado(cupom, jaTinha) {
    var meta = metaPremio(cupom);
    if (jaTinha) {
      rotacaoAtual = -(Math.max(0, Math.min(5, Number(cupom.fatia) || 0)) * FATIA + FATIA / 2);
      aplicarRotacao();
    }
    root.querySelector('[data-selo]').textContent =
      jaTinha ? 'SEU CUPOM ESTÁ AQUI' : meta.selo;
    root.querySelector('[data-premio]').textContent = cupom.titulo || meta.grande;
    root.querySelector('[data-premio-sub]').textContent = meta.frase;
    root.querySelector('[data-condicao]').textContent = cupom.condicao || meta.condicao;
    root.querySelector('[data-codigo]').textContent = cupom.codigo;
    var validade = 'Vale por 7 dias · 1 uso por pessoa<br>Soma com o desconto do kit';
    if (cupom.expira_em) {
      var data = new Date(cupom.expira_em);
      if (!isNaN(data)) {
        validade = 'Vale até ' + data.toLocaleDateString('pt-BR') +
          ' às ' + data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) +
          ' · 1 uso por pessoa<br>Soma com o desconto do kit';
      }
    }
    root.querySelector('[data-validade]').innerHTML = validade;
    root.querySelector('.lr-copiar').textContent = 'Copiar';
    els.subRoleta.textContent = jaTinha
      ? 'Ele já está guardado neste aparelho.'
      : 'Parabéns! Seu cupom está aqui embaixo.';
    els.girar.style.display = 'none';
    els.regras.style.display = 'none';
    els.roda.classList.add('compacta');
    els.resultado.classList.add('visivel');
    setTimeout(function () {
      els.resultado.scrollIntoView({
        behavior: reduzMovimento ? 'auto' : 'smooth', block: 'nearest'
      });
    }, 300);
  }

  function copiarCodigo() {
    var codigo = cupomPendente ? cupomPendente.codigo : '';
    var btn = root.querySelector('.lr-copiar');
    function ok() {
      btn.textContent = 'Copiado!';
      setTimeout(function () { btn.textContent = 'Copiar'; }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(codigo).then(ok, function () {
        toast('Código do cupom: ' + codigo);
      });
    } else {
      toast('Código do cupom: ' + codigo);
    }
  }
  function usarCupom() {
    fechar(false);
    if (typeof opcoes.onUsar === 'function') { opcoes.onUsar(cupomPendente); return; }
    if (/cardapio\.html$/.test(location.pathname)) {
      var menu = document.getElementById('menu');
      if (menu) menu.scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth' });
    } else {
      location.href = 'cardapio.html';
    }
  }
  function soltarConfete() {
    if (reduzMovimento) return;
    var area = root.querySelector('[data-confete]');
    var cores = ['#F06838', '#339653', '#E2DB56', '#F7B195', '#1F663A'];
    for (var i = 0; i < 46; i++) {
      var pedaco = document.createElement('div');
      pedaco.className = 'lr-confete';
      pedaco.style.left = Math.random() * 100 + '%';
      pedaco.style.background = cores[i % cores.length];
      pedaco.style.animationDuration = (2.1 + Math.random() * 1.4) + 's';
      pedaco.style.animationDelay = (Math.random() * 0.35) + 's';
      if (Math.random() > 0.5) pedaco.style.borderRadius = '50%';
      area.appendChild(pedaco);
      (function (p) { setTimeout(function () { p.remove(); }, 4200); })(pedaco);
    }
  }

  function montarConvite(elemento, novasOpcoes) {
    if (!elemento) return;
    novasOpcoes = novasOpcoes || {};
    var cupom = getCupom();
    if (cupomValido(cupom)) {
      elemento.innerHTML =
        '<div class="lr-convite lr-tem-cupom"><span class="lr-pill">CUPOM DA ROLETA ATIVO</span>' +
        '<h3>Você ganhou ' + esc(cupom.titulo) + ' 🎉</h3>' +
        '<p>' + esc(cupom.condicao) + '. O desconto entra sozinho no pedido e soma com o desconto do kit.</p>' +
        '<button class="lr-cta" type="button" data-lr-abrir>Ver meu cupom</button>' +
        '<span class="lr-mini">Código ' + esc(cupom.codigo) + ' · vale por 7 dias</span></div>';
    } else if (novasOpcoes.clienteAntigo || conhecidoAntigoLocal() ||
               lerLocal('lise_roleta_antigo')) {
      elemento.innerHTML = '';
      return;
    } else {
      elemento.innerHTML =
        '<div class="lr-convite"><span class="lr-pill">PRIMEIRO PEDIDO</span>' +
        '<h3>Gire a roleta e ganhe um desconto 🎡</h3>' +
        '<p>Todo giro ganha um prêmio: até 15% OFF, R$ 5 OFF ou frete grátis. ' +
        'E o melhor: soma com o desconto do kit.</p>' +
        '<button class="lr-cta" type="button" data-lr-abrir>' +
        (jaGirouLocal() ? 'Ver meu cupom' : 'Quero girar') + '</button>' +
        '<span class="lr-mini">1 giro por pessoa · cupom vale por 7 dias</span></div>';
    }
    var btn = elemento.querySelector('[data-lr-abrir]');
    if (btn) btn.addEventListener('click', function () { abrir(novasOpcoes); });
  }

  function talvezAbrirAuto(novasOpcoes) {
    novasOpcoes = novasOpcoes || {};
    if (cupomValido(getCupom())) return false;
    if (jaGirouLocal() || conhecidoAntigoLocal() ||
        lerLocal('lise_roleta_antigo') || novasOpcoes.clienteAntigo) return false;
    var fechada = Number(lerLocal('lise_roleta_fechada') || 0);
    if (fechada && Date.now() - fechada < 7 * 24 * 60 * 60 * 1000) return false;
    setTimeout(function () {
      if (!document.hidden) abrir(novasOpcoes);
    }, novasOpcoes.atraso == null ? 1100 : novasOpcoes.atraso);
    return true;
  }

  window.LiseRoleta = {
    abrir: abrir,
    fechar: function () { fechar(true); },
    getCupom: getCupom,
    cupomValido: cupomValido,
    limparCupom: limparCupom,
    marcarUsado: marcarUsado,
    montarConvite: montarConvite,
    talvezAbrirAuto: talvezAbrirAuto,
    telefoneNorm: telNorm
  };
})();
