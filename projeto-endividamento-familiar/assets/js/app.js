/* =====================================================================
   app.js — inicialização, navegação, filtros e atualização ao vivo
   Depende de: DADOS, Fmt, API, Analise, Graficos e Tabelas.
   Expõe: window.App
   ===================================================================== */
(function (global) {
  "use strict";

  var estado = {
    anoInicio: null,
    anoFim: null,
    atualizando: false,
    toastTimer: null
  };

  var secoes = [];
  var navegando = false;

  function qs(seletor, raiz) {
    return (raiz || document).querySelector(seletor);
  }

  function qsa(seletor, raiz) {
    return Array.prototype.slice.call((raiz || document).querySelectorAll(seletor));
  }

  /* ------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------ */
  function toast(mensagem, tipo) {
    var el = document.getElementById("toast");
    if (!el) return;
    var msg = el.querySelector(".toast__msg");
    if (msg) msg.textContent = mensagem;
    el.classList.remove("toast--erro");
    if (tipo === "erro") el.classList.add("toast--erro");
    el.classList.add("is-visible");
    clearTimeout(estado.toastTimer);
    estado.toastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
    }, 5200);
  }

  /* ------------------------------------------------------------------
     Navegação e topbar
     ------------------------------------------------------------------ */
  function fecharMenu() {
    var nav = document.getElementById("nav-principal");
    var botao = document.getElementById("menu-btn");
    if (nav) nav.classList.remove("is-open");
    if (botao) {
      botao.setAttribute("aria-expanded", "false");
      botao.setAttribute("aria-label", "Abrir menu");
    }
    document.body.classList.remove("menu-aberto");
  }

  function alternarMenu() {
    var nav = document.getElementById("nav-principal");
    var botao = document.getElementById("menu-btn");
    if (!nav || !botao) return;
    var aberto = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", aberto);
    botao.setAttribute("aria-expanded", aberto ? "true" : "false");
    botao.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
    document.body.classList.toggle("menu-aberto", aberto);
  }

  function configurarNavegacao() {
    var botao = document.getElementById("menu-btn");
    if (botao) {
      botao.addEventListener("click", alternarMenu);
    }

    qsa('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function () {
        fecharMenu();
      });
    });

    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape") fecharMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) fecharMenu();
    });

    secoes = qsa("main section[id]");
    var topbar = document.getElementById("topbar");

    var agendar = false;
    function aoRolar() {
      if (agendar) return;
      agendar = true;
      window.requestAnimationFrame(function () {
        agendar = false;
        var y = window.scrollY + 140;
        var atual = secoes.length ? secoes[0].id : null;

        secoes.forEach(function (secao) {
          if (secao.offsetTop <= y) atual = secao.id;
        });

        if (window.scrollY > 12) {
          if (topbar) topbar.classList.add("is-scrolled");
        } else if (topbar) {
          topbar.classList.remove("is-scrolled");
        }

        if (atual && !navegando) {
          qsa(".nav__link").forEach(function (link) {
            var ativo = link.getAttribute("href") === "#" + atual;
            link.classList.toggle("is-active", ativo);
          });
        }
      });
    }

    window.addEventListener("scroll", aoRolar, { passive: true });
    aoRolar();
  }

  /* ------------------------------------------------------------------
     Filtros de período
     ------------------------------------------------------------------ */
  function anosDisponiveis() {
    var d = global.DADOS;
    var anos = [];
    if (!d) return anos;
    var series = [d.bcb && d.bcb.endividamento, d.bcb && d.bcb.inadimplenciaPF];
    series.forEach(function (item) {
      if (item && Array.isArray(item.serie)) {
        item.serie.forEach(function (p) {
          var ano = Fmt.isoToYear(p.data);
          if (ano && anos.indexOf(ano) === -1) anos.push(ano);
        });
      }
    });
    if (d.peic && Array.isArray(d.peic.serie)) {
      d.peic.serie.forEach(function (p) {
        var ano = Number(String(p.mes).slice(0, 4));
        if (ano && anos.indexOf(ano) === -1) anos.push(ano);
      });
    }
    return anos.sort(function (a, b) { return a - b; });
  }

  function popularAnos() {
    var selectInicio = document.getElementById("ano-inicio");
    var selectFim = document.getElementById("ano-fim");
    if (!selectInicio || !selectFim) return;

    var anos = anosDisponiveis();
    if (!anos.length) return;

    var valorInicio = Number(selectInicio.value) || estado.anoInicio || anos[0];
    var valorFim = Number(selectFim.value) || estado.anoFim || anos[anos.length - 1];

    var html = anos.map(function (ano) {
      return '<option value="' + ano + '">' + ano + "</option>";
    }).join("");

    selectInicio.innerHTML = html;
    selectFim.innerHTML = html;

    selectInicio.value = String(anos.indexOf(valorInicio) === -1 ? anos[0] : valorInicio);
    selectFim.value = String(anos.indexOf(valorFim) === -1 ? anos[anos.length - 1] : valorFim);

    estado.anoInicio = Number(selectInicio.value);
    estado.anoFim = Number(selectFim.value);

    if (estado.anoInicio > estado.anoFim) {
      var troca = estado.anoInicio;
      estado.anoInicio = estado.anoFim;
      estado.anoFim = troca;
      selectInicio.value = String(estado.anoInicio);
      selectFim.value = String(estado.anoFim);
    }
  }

  function atualizarStatusFiltro() {
    var alvo = document.getElementById("filtro-status");
    if (!alvo) return;
    var anos = anosDisponiveis();
    var completo = estado.anoInicio === anos[0] && estado.anoFim === anos[anos.length - 1];
    var rotulo = completo
      ? "Série completa · " + anos[0] + "–" + anos[anos.length - 1]
      : "Recorte de " + estado.anoInicio + " a " + estado.anoFim;
    alvo.textContent = rotulo;
  }

  function aplicarFiltro() {
    popularAnos();
    atualizarStatusFiltro();
    if (global.Graficos) {
      global.Graficos.aplicarPeriodo(estado.anoInicio, estado.anoFim);
    }
  }

  function configurarFiltros() {
    var selectInicio = document.getElementById("ano-inicio");
    var selectFim = document.getElementById("ano-fim");

    if (selectInicio) {
      selectInicio.addEventListener("change", function () {
        estado.anoInicio = Number(selectInicio.value);
        if (estado.anoInicio > estado.anoFim) {
          estado.anoFim = estado.anoInicio;
          if (selectFim) selectFim.value = String(estado.anoFim);
        }
        qsa(".chip[data-periodo]").forEach(function (c) { c.classList.remove("is-active"); });
        aplicarFiltro();
      });
    }

    if (selectFim) {
      selectFim.addEventListener("change", function () {
        estado.anoFim = Number(selectFim.value);
        if (estado.anoFim < estado.anoInicio) {
          estado.anoInicio = estado.anoFim;
          if (selectInicio) selectInicio.value = String(estado.anoInicio);
        }
        qsa(".chip[data-periodo]").forEach(function (c) { c.classList.remove("is-active"); });
        aplicarFiltro();
      });
    }

    qsa(".chip[data-periodo]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var anos = anosDisponiveis();
        var periodo = chip.getAttribute("data-periodo");
        var fim = anos[anos.length - 1];

        if (periodo === "total") {
          estado.anoInicio = anos[0];
          estado.anoFim = fim;
        } else {
          var quantidade = Number(periodo) || 5;
          estado.anoInicio = Math.max(anos[0], fim - quantidade + 1);
          estado.anoFim = fim;
        }

        if (selectInicio) selectInicio.value = String(estado.anoInicio);
        if (selectFim) selectFim.value = String(estado.anoFim);

        qsa(".chip[data-periodo]").forEach(function (c) { c.classList.remove("is-active"); });
        chip.classList.add("is-active");
        aplicarFiltro();
      });
    });

    popularAnos();
    atualizarStatusFiltro();
  }

  /* ------------------------------------------------------------------
     Atualização ao vivo do BCB
     ------------------------------------------------------------------ */
  function marcarCarregando(carregando) {
    var botao = document.getElementById("btn-atualizar");
    var dot = document.getElementById("dot-status");
    var progresso = document.getElementById("status-atualizacao");

    estado.atualizando = carregando;

    if (botao) {
      botao.disabled = carregando;
      var texto = botao.querySelector("span");
      if (texto) texto.textContent = carregando ? "Atualizando…" : "Atualizar dados";
    }

    if (dot) {
      dot.classList.toggle("is-loading", carregando);
      dot.classList.remove("is-offline");
      dot.title = carregando ? "Consultando a API do Banco Central" : "Base local carregada";
    }

    if (progresso) {
      progresso.classList.toggle("is-loading", carregando);
      progresso.setAttribute("aria-label", carregando
        ? "Consultando as séries do Banco Central"
        : "Atualização concluída");
    }
  }

  function atualizarDados() {
    if (estado.atualizando) return;
    if (!global.API) {
      toast("Módulo de atualização não carregado.", "erro");
      return;
    }

    marcarCarregando(true);
    toast("Consultando as séries do Banco Central…", "info");

    global.API.atualizarBCB().then(function (relatorio) {
      marcarCarregando(false);

      if (global.Tabelas) global.Tabelas.renderTudo();
      if (global.Analise) global.Analise.render();
      if (global.Graficos) global.Graficos.renderTudo();
      aplicarFiltro();
      configurarRevelacao();

      var dot = document.getElementById("dot-status");
      if (dot) {
        dot.classList.remove("is-offline");
        dot.classList.add("is-online");
        var hora = relatorio.atualizadoEm
          ? new Date(relatorio.atualizadoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
          : "";
        dot.title = "Séries do BCB consultadas" + (hora ? " às " + hora : "");
      }

      if (relatorio.falhas.length) {
        toast("Atualização parcial: " + relatorio.atualizadas + " de " + relatorio.total +
          " séries atualizadas. " + relatorio.falhas.length + " falharam. O instantâneo local foi mantido onde necessário.",
          "erro");
      } else {
        toast("Dados atualizados: " + relatorio.atualizadas + " séries e " +
          Fmt.num(relatorio.pontos) + " observações conferidas.", "sucesso");
      }
    }).catch(function (erro) {
      marcarCarregando(false);
      var dot = document.getElementById("dot-status");
      if (dot) dot.classList.add("is-offline");
      toast("Não foi possível atualizar: " + (erro && erro.message ? erro.message : "falha de rede") +
        ". O painel continua com o instantâneo local.", "erro");
      // Mantém a base local intacta.
      if (global.Tabelas) global.Tabelas.renderTudo();
    });
  }

  /* ------------------------------------------------------------------
     Revelação suave
     ------------------------------------------------------------------ */
  function configurarRevelacao() {
    if (typeof IntersectionObserver === "undefined") return;

    var alvos = qsa(
      ".section__head, .kpi, .chart-card, .table-card, .insight, .synthesis, " +
      ".method-main > .acc, .method-side > .card, .download-card, .callout"
    );

    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("is-visible");
          observador.unobserve(entrada.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });

    alvos.forEach(function (elemento, indice) {
      if (elemento.classList.contains("is-visible")) return;
      elemento.classList.add("reveal");
      elemento.style.transitionDelay = Math.min((indice % 4) * 55, 165) + "ms";
      observador.observe(elemento);
    });
  }

  /* ------------------------------------------------------------------
     Inicialização
     ------------------------------------------------------------------ */
  function iniciar() {
    configurarNavegacao();
    configurarFiltros();

    if (global.Tabelas) global.Tabelas.init();
    if (global.Analise) global.Analise.render();
    if (global.Graficos) global.Graficos.renderTudo();

    aplicarFiltro();
    configurarRevelacao();

    var botao = document.getElementById("btn-atualizar");
    if (botao) botao.addEventListener("click", atualizarDados);

    // Recalcula o status do filtro após a primeira renderização.
    atualizarStatusFiltro();

    // Expõe helpers para depuração no console.
    global.App = {
      toast: toast,
      atualizarDados: atualizarDados,
      estado: estado,
      aplicarFiltro: aplicarFiltro
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})(window);
