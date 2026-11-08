/* =====================================================================
   graficos.js — todos os gráficos do painel (Chart.js 4)
   Depende de: window.Chart, window.DADOS, window.Fmt, window.Analise
   Expõe: window.Graficos

   Regras visuais:
   - uma escala por gráfico; nunca dois eixos y;
   - linha para tempo, barra para comparação, rosca para participação;
   - cores institucionais com contraste e legenda explícita;
   - fonte, competência e unidade sempre no rodapé do cartão.
   ===================================================================== */
(function (global) {
  "use strict";

  var CORES = {
    vinho: "#8d0333",
    vinhoEscuro: "#4d011c",
    vinhoClaro: "#c2567d",
    teal: "#0ab0ab",
    tealEscuro: "#056b68",
    dourado: "#d4b277",
    douradoEscuro: "#a8863f",
    amarelo: "#fec84d",
    cinza: "#9b978f",
    cinzaEscuro: "#68686f",
    grade: "rgba(26, 26, 26, 0.08)",
    texto: "#68686f"
  };

  var PALETA_MODALIDADES = {
    imobiliario: "#8d0333",
    demais: "#b9b3a8",
    consignado: "#0ab0ab",
    cartao: "#d4b277",
    veiculos: "#3b8f8c",
    creditoPessoal: "#c98a3c",
    chequeEspecial: "#e3cf9f"
  };

  var NOMES_MODALIDADES = {
    imobiliario: "Imobiliário",
    demais: "Demais",
    consignado: "Consignado",
    cartao: "Cartão de crédito",
    veiculos: "Veículos",
    creditoPessoal: "Crédito pessoal",
    chequeEspecial: "Cheque especial"
  };

  var ORDEM_MODALIDADES = [
    "demais",
    "imobiliario",
    "consignado",
    "cartao",
    "veiculos",
    "creditoPessoal",
    "chequeEspecial"
  ];

  var instancias = {};
  var periodo = { inicio: null, fim: null };

  function hexToRgba(hex, alpha) {
    var h = hex.replace("#", "");
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    return "rgba(" + r + ", " + g + ", " + b + ", " + (alpha === undefined ? 1 : alpha) + ")";
  }

  function gradiente(contexto, cor, alphaTopo) {
    var chart = contexto.chart;
    var area = chart.chartArea;
    if (!area) return hexToRgba(cor, 0.18);
    var g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    g.addColorStop(0, hexToRgba(cor, alphaTopo === undefined ? 0.26 : alphaTopo));
    g.addColorStop(1, hexToRgba(cor, 0.01));
    return g;
  }

  function configurarChartJS() {
    if (typeof global.Chart === "undefined") return false;
    var Chart = global.Chart;

    Chart.defaults.font.family = '"Segoe UI", "Inter", system-ui, sans-serif';
    Chart.defaults.font.size = 11;
    Chart.defaults.color = CORES.texto;
    Chart.defaults.animation.duration = 650;
    Chart.defaults.animation.easing = "easeOutQuart";
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.pointStyle = "circle";
    Chart.defaults.plugins.legend.labels.boxWidth = 7;
    Chart.defaults.plugins.legend.labels.boxHeight = 7;
    Chart.defaults.plugins.legend.labels.padding = 14;
    Chart.defaults.plugins.legend.labels.font = { size: 10.5, weight: "600" };
    Chart.defaults.plugins.tooltip.backgroundColor = "#241f21";
    Chart.defaults.plugins.tooltip.titleFont = { size: 11, weight: "700" };
    Chart.defaults.plugins.tooltip.bodyFont = { size: 11 };
    Chart.defaults.plugins.tooltip.padding = 11;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.plugins.tooltip.displayColors = true;
    Chart.defaults.plugins.tooltip.boxPadding = 4;
    Chart.defaults.elements.line.tension = 0.32;
    Chart.defaults.elements.line.borderWidth = 2.2;
    Chart.defaults.elements.point.radius = 0;
    Chart.defaults.elements.point.hoverRadius = 5;
    Chart.defaults.elements.point.hitRadius = 12;
    Chart.defaults.elements.bar.borderRadius = 5;
    Chart.defaults.elements.bar.borderSkipped = false;

    // Rótulos de valor em barras
    Chart.register({
      id: "rotulosBarras",
      afterDatasetsDraw: function (chart, args, opts) {
        if (!opts || !opts.enabled) return;
        var ctx = chart.ctx;
        var formatter = opts.formatter || function (v) { return Fmt.num(v, 1); };
        ctx.save();
        ctx.font = '600 10px "Segoe UI", sans-serif';
        ctx.fillStyle = opts.color || "#3c3c42";
        chart.data.datasets.forEach(function (dataset, di) {
          var meta = chart.getDatasetMeta(di);
          if (!meta || meta.hidden) return;
          meta.data.forEach(function (element, index) {
            var raw = dataset.data[index];
            var valor = typeof raw === "object" && raw !== null ? raw.y : raw;
            if (valor === null || valor === undefined || isNaN(valor)) return;
            var texto = formatter(valor, dataset, index);
            if (!texto) return;
            if (chart.options.indexAxis === "y") {
              ctx.textAlign = "left";
              ctx.textBaseline = "middle";
              ctx.fillText(texto, Math.min(element.x + 7, chart.chartArea.right + 34), element.y);
            } else {
              ctx.textAlign = "center";
              ctx.textBaseline = "bottom";
              ctx.fillText(texto, element.x, element.y - 5);
            }
          });
        });
        ctx.restore();
      }
    });

    // Linha de referência (usada no índice de pressão)
    Chart.register({
      id: "linhaReferencia",
      afterDraw: function (chart, args, opts) {
        if (!opts || opts.value === undefined || opts.value === null) return;
        var escala = chart.scales[opts.axis || "x"];
        if (!escala) return;
        var posicao = escala.getPixelForValue(opts.value);
        var area = chart.chartArea;
        var ctx = chart.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([5, 5]);
        ctx.moveTo(posicao, area.top);
        ctx.lineTo(posicao, area.bottom);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = opts.color || "rgba(26,26,26,0.38)";
        ctx.stroke();
        if (opts.label) {
          ctx.setLineDash([]);
          ctx.font = '600 9.5px "Segoe UI", sans-serif';
          ctx.fillStyle = opts.color || "#68686f";
          ctx.textAlign = "left";
          ctx.textBaseline = "top";
          ctx.fillText(opts.label, posicao + 5, area.top + 5);
        }
        ctx.restore();
      }
    });

    // Texto central da rosca
    Chart.register({
      id: "textoCentral",
      afterDraw: function (chart, args, opts) {
        if (!opts || !opts.text) return;
        var area = chart.chartArea;
        if (!area) return;
        var ctx = chart.ctx;
        var cx = (area.left + area.right) / 2;
        var cy = (area.top + area.bottom) / 2;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#1a1a1a";
        ctx.font = '700 18px "Segoe UI", sans-serif';
        ctx.fillText(opts.text, cx, cy - 7);
        if (opts.sub) {
          ctx.fillStyle = "#8b8b92";
          ctx.font = '500 9.5px "Segoe UI", sans-serif';
          ctx.fillText(opts.sub, cx, cy + 14);
        }
        ctx.restore();
      }
    });

    return true;
  }

  function destruir(id) {
    if (instancias[id]) {
      instancias[id].destroy();
      delete instancias[id];
    }
  }

  function criar(id, config) {
    var canvas = document.getElementById(id);
    if (!canvas) return null;
    destruir(id);
    var chart = new global.Chart(canvas.getContext("2d"), config);
    instancias[id] = chart;
    return chart;
  }

  function dados() {
    return global.DADOS || {};
  }

  function bcb(chave) {
    var d = dados();
    return d.bcb ? d.bcb[chave] : null;
  }

  function serie(chave) {
    var item = bcb(chave);
    return item && Array.isArray(item.serie) ? item.serie : [];
  }

  function filtrarPorPeriodo(pontos) {
    if (!Array.isArray(pontos)) return [];
    return pontos.filter(function (p) {
      var ano = Fmt.isoToYear(p.data);
      return (periodo.inicio === null || ano >= periodo.inicio) &&
        (periodo.fim === null || ano <= periodo.fim);
    });
  }

  function filtrarPEIC() {
    var d = dados();
    var pontos = d.peic && Array.isArray(d.peic.serie) ? d.peic.serie : [];
    return pontos.filter(function (p) {
      var ano = Number(String(p.mes).slice(0, 4));
      return (periodo.inicio === null || ano >= periodo.inicio) &&
        (periodo.fim === null || ano <= periodo.fim);
    });
  }

  function ultimo(item) {
    return item && Array.isArray(item.serie) && item.serie.length
      ? item.serie[item.serie.length - 1]
      : null;
  }

  function ultimoValor(item) {
    var p = ultimo(item);
    return p ? p.valor : null;
  }

  // Devolve uma configuração completa do Chart.js. Os chamadores completam
  // `config.data` e podem ajustar `config.options` antes de criar o gráfico.
  function configLinha(unidade, sufixo) {
    return {
      type: "line",
      data: { labels: [], datasets: [] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false, axis: "x" },
        layout: { padding: { top: 6, right: 8, left: 0, bottom: 0 } },
        plugins: {
          legend: {
            position: "top",
            align: "start",
            labels: { padding: 14 }
          },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " " + ctx.dataset.label + ": " + Fmt.pct(ctx.parsed.y, 2) + (sufixo || "%");
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              maxRotation: 0,
              autoSkip: true,
              autoSkipPadding: 16,
              maxTicksLimit: 9,
              font: { size: 10 }
            }
          },
          y: {
            beginAtZero: false,
            grid: { color: CORES.grade, drawTicks: false },
            border: { display: false },
            ticks: {
              padding: 6,
              callback: function (value) {
                return Fmt.pct(value, 0) + (unidade || "%");
              }
            },
            title: { display: false }
          }
        }
      }
    };
  }

  function linhaSimples(id, opcoes) {
    if (!opcoes || !opcoes.pontos || !opcoes.pontos.length) return null;
    var labels = opcoes.pontos.map(function (p) { return Fmt.isoToLabel(p.data); });
    var valores = opcoes.pontos.map(function (p) { return p.valor; });
    var config = configLinha("%", "%");
    config.data = {
      labels: labels,
      datasets: [{
        label: opcoes.label,
        data: valores,
        borderColor: opcoes.cor || CORES.vinho,
        backgroundColor: function (context) {
          return gradiente(context, opcoes.cor || CORES.vinho, 0.24);
        },
        fill: true,
        pointBackgroundColor: opcoes.cor || CORES.vinho,
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2
      }]
    };
    config.options.plugins.tooltip.callbacks.label = function (ctx) {
      return " " + opcoes.label + ": " + Fmt.pct(ctx.parsed.y, 2) + "%";
    };
    config.options.plugins.legend.display = false;
    return criar(id, config);
  }

  /* ------------------------------------------------------------------
     Sparklines
     ------------------------------------------------------------------ */
  function criarSpark(id, pontos, cor, preenchimento) {
    if (!pontos || pontos.length < 2) return null;
    var recorte = pontos.slice(-72);
    return criar(id, {
      type: "line",
      data: {
        labels: recorte.map(function (p) { return p.rotulo; }),
        datasets: [{
          data: recorte.map(function (p) { return p.valor; }),
          borderColor: cor,
          backgroundColor: function (context) {
            return gradiente(context, cor, preenchimento === false ? 0.02 : 0.22);
          },
          borderWidth: 1.8,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 500 },
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            displayColors: false,
            callbacks: {
              title: function (ctx) { return ctx[0].label; },
              label: function (ctx) { return Fmt.pct(ctx.parsed.y, 2) + "%"; }
            }
          }
        },
        scales: {
          x: { display: false },
          y: { display: false }
        },
        layout: { padding: 0 }
      }
    });
  }

  function sparkPEIC(id, campo, cor) {
    var d = dados();
    var pontos = d.peic && Array.isArray(d.peic.serie) ? d.peic.serie : [];
    return criarSpark(id, pontos.map(function (p) {
      return { rotulo: Fmt.ymToLabel(p.mes), valor: p[campo] };
    }), cor);
  }

  function sparkBCB(id, chave, cor) {
    return criarSpark(id, serie(chave).map(function (p) {
      return { rotulo: Fmt.isoToLabel(p.data), valor: p.valor };
    }), cor);
  }

  function renderSparks() {
    var d = dados();
    var peic = d.peic && Array.isArray(d.peic.serie) ? d.peic.serie : [];
    var heroPontos = peic.map(function (p) {
      return { rotulo: Fmt.ymToLabel(p.mes), valor: p.endividadas };
    });
    criarSpark("hero-spark", heroPontos, CORES.dourado, true);
    sparkPEIC("spark-peic-endividadas", "endividadas", CORES.vinho);
    sparkPEIC("spark-peic-atraso", "atraso", CORES.teal);
    sparkPEIC("spark-peic-sem-condicoes", "sem_condicoes", CORES.douradoEscuro);
    sparkPEIC("spark-peic-comprometimento", "comprometimento", CORES.vinho);
    sparkBCB("spark-bcb-endividamento", "endividamento", CORES.vinho);
    sparkBCB("spark-bcb-inadimplencia", "inadimplenciaPF", CORES.teal);
  }

  /* ------------------------------------------------------------------
     Séries temporais
     ------------------------------------------------------------------ */
  function renderEndividamento() {
    var total = filtrarPorPeriodo(serie("endividamento"));
    var exHab = filtrarPorPeriodo(serie("endividamentoExHabitacao"));
    if (!total.length) return null;

    var labels = total.map(function (p) { return Fmt.isoToLabel(p.data); });
    var config = configLinha("%", "%");
    config.data = {
      labels: labels,
      datasets: [
        {
          label: "Endividamento total",
          data: total.map(function (p) { return p.valor; }),
          borderColor: CORES.vinho,
          backgroundColor: function (context) { return gradiente(context, CORES.vinho, 0.2); },
          fill: true,
          pointBackgroundColor: CORES.vinho,
          pointBorderColor: "#fff",
          pointBorderWidth: 2
        },
        {
          label: "Sem habitação",
          data: exHab.map(function (p) { return p.valor; }),
          borderColor: CORES.teal,
          backgroundColor: "transparent",
          fill: false,
          pointBackgroundColor: CORES.teal,
          pointBorderColor: "#fff",
          pointBorderWidth: 2
        }
      ]
    };
    config.options.scales.y.suggestedMin = 0;
    return criar("grafico-endividamento", config);
  }

  function renderComprometimento() {
    var total = filtrarPorPeriodo(serie("comprometimento"));
    var juros = filtrarPorPeriodo(serie("juros"));
    var amortizacao = filtrarPorPeriodo(serie("amortizacao"));
    if (!total.length) return null;

    var labels = total.map(function (p) { return Fmt.isoToLabel(p.data); });
    var config = configLinha("%", "%");
    config.data = {
      labels: labels,
      datasets: [
        {
          label: "Serviço total",
          data: total.map(function (p) { return p.valor; }),
          borderColor: CORES.vinho,
          backgroundColor: "transparent",
          fill: false,
          pointBackgroundColor: CORES.vinho
        },
        {
          label: "Juros",
          data: juros.map(function (p) { return p.valor; }),
          borderColor: CORES.douradoEscuro,
          backgroundColor: "transparent",
          fill: false,
          pointBackgroundColor: CORES.douradoEscuro
        },
        {
          label: "Amortização",
          data: amortizacao.map(function (p) { return p.valor; }),
          borderColor: CORES.teal,
          backgroundColor: "transparent",
          fill: false,
          pointBackgroundColor: CORES.teal
        }
      ]
    };
    config.options.scales.y.suggestedMin = 0;
    return criar("grafico-comprometimento", config);
  }

  function renderPEIC() {
    var pontos = filtrarPEIC();
    if (!pontos.length) return null;

    var config = configLinha("%", "%");
    config.data = {
      labels: pontos.map(function (p) { return Fmt.ymToLabel(p.mes); }),
      datasets: [
        {
          label: "Endividadas",
          data: pontos.map(function (p) { return p.endividadas; }),
          borderColor: CORES.vinho,
          backgroundColor: function (context) { return gradiente(context, CORES.vinho, 0.18); },
          fill: true,
          pointBackgroundColor: CORES.vinho
        },
        {
          label: "Com dívidas em atraso",
          data: pontos.map(function (p) { return p.atraso; }),
          borderColor: CORES.teal,
          backgroundColor: "transparent",
          fill: false,
          pointBackgroundColor: CORES.teal
        },
        {
          label: "Sem condições de pagar",
          data: pontos.map(function (p) { return p.sem_condicoes; }),
          borderColor: CORES.douradoEscuro,
          backgroundColor: "transparent",
          fill: false,
          pointBackgroundColor: CORES.douradoEscuro
        }
      ]
    };
    config.options.scales.y.suggestedMin = 0;
    config.options.scales.y.suggestedMax = 100;
    return criar("grafico-peic", config);
  }

  function renderInadimplencia() {
    var pontos = filtrarPorPeriodo(serie("inadimplenciaPF"));
    if (!pontos.length) return null;
    return linhaSimples("grafico-inadimplencia", {
      label: "Inadimplência PF",
      pontos: pontos,
      cor: CORES.vinho
    });
  }

  /* ------------------------------------------------------------------
     Modalidades
     ------------------------------------------------------------------ */
  function itensModalidades() {
    var d = dados();
    return d.bcb && d.bcb.modalidades && d.bcb.modalidades.itens
      ? d.bcb.modalidades.itens
      : null;
  }

  function saldoTotal() {
    return ultimoValor(bcb("saldoPF"));
  }

  function dadosModalidades() {
    var itens = itensModalidades();
    if (!itens) return [];
    return ORDEM_MODALIDADES.map(function (chave) {
      var item = itens[chave];
      var p = item ? ultimo(item) : null;
      return {
        chave: chave,
        nome: NOMES_MODALIDADES[chave] || (item ? item.nome : chave),
        valor: p ? p.valor : 0,
        data: p ? p.data : null,
        cor: PALETA_MODALIDADES[chave] || CORES.cinza
      };
    }).filter(function (item) { return item.valor > 0; });
  }

  function renderSaldoModalidades() {
    var itens = dadosModalidades().slice().sort(function (a, b) {
      return a.valor - b.valor;
    });
    if (!itens.length) return null;

    var total = saldoTotal();
    return criar("grafico-saldo-modalidades", {
      type: "bar",
      data: {
        labels: itens.map(function (i) { return i.nome; }),
        datasets: [{
          label: "Saldo",
          data: itens.map(function (i) { return i.valor / 1000; }),
          backgroundColor: itens.map(function (i) { return i.cor; }),
          borderRadius: 5,
          barThickness: 22
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { right: 58 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                var valor = ctx.parsed.x;
                return " R$ " + Fmt.pct(valor, 1) + " bi";
              },
              afterLabel: function (ctx) {
                return total ? "Participação: " + Fmt.pct((ctx.parsed.x * 1000 / total) * 100, 1) + "%" : "";
              }
            }
          },
          rotulosBarras: {
            enabled: true,
            formatter: function (v) { return "R$ " + Fmt.pct(v, 0) + " bi"; },
            color: "#3c3c42"
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: CORES.grade, drawTicks: false },
            border: { display: false },
            ticks: {
              padding: 6,
              callback: function (v) { return "R$ " + Fmt.pct(v, 0) + " bi"; }
            }
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 10.5, weight: "600" }, padding: 6 }
          }
        }
      }
    });
  }

  function renderDonutModalidades() {
    var itens = dadosModalidades().filter(function (i) { return i.chave !== "demais"; });
    var total = saldoTotal();
    if (!itens.length || !total) return null;

    var demais = dadosModalidades().filter(function (i) { return i.chave === "demais"; })[0];
    if (demais) itens.push(demais);

    return criar("grafico-donut-modalidades", {
      type: "doughnut",
      data: {
        labels: itens.map(function (i) { return i.nome; }),
        datasets: [{
          data: itens.map(function (i) { return i.valor; }),
          backgroundColor: itens.map(function (i) { return i.cor; }),
          borderColor: "#ffffff",
          borderWidth: 2,
          hoverOffset: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "68%",
        layout: { padding: 6 },
        plugins: {
          legend: {
            position: "bottom",
            labels: { padding: 10, font: { size: 9.5 } }
          },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " " + ctx.label + ": " + Fmt.pct((ctx.parsed / total) * 100, 1) + "% · R$ " +
                  Fmt.pct(ctx.parsed / 1000, 1) + " bi";
              }
            }
          },
          textoCentral: {
            text: "R$ " + Fmt.pct(total / 1e6, 2) + " tri",
            sub: "saldo de pessoas físicas"
          }
        }
      }
    });
  }

  function renderPEICModalidades() {
    var d = dados();
    var itens = d.peic && d.peic.modalidades && Array.isArray(d.peic.modalidades.itens)
      ? d.peic.modalidades.itens.slice()
      : [];
    if (!itens.length) return null;

    itens.sort(function (a, b) { return b.pct2026 - a.pct2026; });

    return criar("grafico-peic-modalidades", {
      type: "bar",
      data: {
        labels: itens.map(function (i) { return i.nome; }),
        datasets: [
          {
            label: "2019",
            data: itens.map(function (i) { return i.pct2019; }),
            backgroundColor: hexToRgba(CORES.dourado, 0.62),
            borderColor: CORES.dourado,
            borderWidth: 1,
            borderRadius: 4,
            barThickness: 12
          },
          {
            label: "2026",
            data: itens.map(function (i) { return i.pct2026; }),
            backgroundColor: CORES.vinho,
            borderColor: CORES.vinho,
            borderWidth: 1,
            borderRadius: 4,
            barThickness: 12
          }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { right: 42 } },
        interaction: { mode: "index", intersect: false, axis: "y" },
        plugins: {
          legend: { position: "top", align: "start" },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " " + ctx.dataset.label + ": " + Fmt.pct(ctx.parsed.x, 1) + "%";
              }
            }
          },
          rotulosBarras: {
            enabled: true,
            formatter: function (v) { return Fmt.pct(v, 0) + "%"; },
            color: "#3c3c42"
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: CORES.grade, drawTicks: false },
            border: { display: false },
            ticks: { callback: function (v) { return Fmt.pct(v, 0) + "%"; } }
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 10.5, weight: "600" }, padding: 6 }
          }
        }
      }
    });
  }

  function renderEvolucaoModalidades() {
    var itens = itensModalidades();
    if (!itens) return null;

    var base = serie("saldoPF");
    if (!base.length) return null;
    var labels = base.map(function (p) { return Fmt.isoToLabel(p.data); });

    var datasets = ORDEM_MODALIDADES.map(function (chave) {
      var item = itens[chave];
      if (!item) return null;
      var mapa = {};
      (item.serie || []).forEach(function (p) { mapa[p.data] = p.valor; });
      return {
        label: NOMES_MODALIDADES[chave] || item.nome,
        data: base.map(function (p) {
          return mapa[p.data] === undefined ? null : mapa[p.data] / 1e6;
        }),
        borderColor: PALETA_MODALIDADES[chave] || CORES.cinza,
        backgroundColor: hexToRgba(PALETA_MODALIDADES[chave] || CORES.cinza, 0.78),
        borderWidth: 0.8,
        fill: true,
        stack: "saldo",
        pointRadius: 0,
        tension: 0.25
      };
    }).filter(Boolean);

    return criar("grafico-evolucao-modalidades", {
      type: "line",
      data: { labels: labels, datasets: datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false, axis: "x" },
        plugins: {
          legend: {
            position: "top",
            align: "start",
            labels: { padding: 12, font: { size: 9.5 } }
          },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " " + ctx.dataset.label + ": R$ " + Fmt.pct(ctx.parsed.y, 2) + " tri";
              },
              footer: function (items) {
                var soma = items.reduce(function (acc, item) {
                  return acc + (item.parsed.y || 0);
                }, 0);
                return "Total: R$ " + Fmt.pct(soma, 2) + " tri";
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 10, font: { size: 10 } }
          },
          y: {
            stacked: true,
            beginAtZero: true,
            grid: { color: CORES.grade, drawTicks: false },
            border: { display: false },
            ticks: {
              callback: function (v) { return "R$ " + Fmt.num(v, 1) + " tri"; }
            }
          }
        }
      }
    });
  }

  /* ------------------------------------------------------------------
     Regiões
     ------------------------------------------------------------------ */
  function regioesRenda() {
    var d = dados();
    return d.ibge && d.ibge.renda && Array.isArray(d.ibge.renda.regioes)
      ? d.ibge.renda.regioes.slice()
      : [];
  }

  function regioesGini() {
    var d = dados();
    return d.ibge && d.ibge.gini && Array.isArray(d.ibge.gini.regioes)
      ? d.ibge.gini.regioes.slice()
      : [];
  }

  function renderRendaRegioes() {
    var regioes = regioesRenda().sort(function (a, b) {
      return a.renda2025 - b.renda2025;
    });
    if (!regioes.length) return null;

    var cores = {
      "Nordeste": CORES.vinho,
      "Norte": CORES.vinhoClaro,
      "Sudeste": CORES.teal,
      "Sul": CORES.tealEscuro,
      "Centro-Oeste": CORES.dourado
    };

    return criar("grafico-renda-regioes", {
      type: "bar",
      data: {
        labels: regioes.map(function (r) { return r.regiao; }),
        datasets: [{
          label: "Renda média",
          data: regioes.map(function (r) { return r.renda2025; }),
          backgroundColor: regioes.map(function (r) { return cores[r.regiao] || CORES.vinho; }),
          borderRadius: 5,
          barThickness: 34
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 18 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) { return " " + Fmt.brl(ctx.parsed.y, 0) + " por mês"; }
            }
          },
          rotulosBarras: {
            enabled: true,
            formatter: function (v) { return "R$ " + Fmt.num(v, 0); },
            color: "#3c3c42"
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 10.5, weight: "600" } }
          },
          y: {
            beginAtZero: true,
            grid: { color: CORES.grade, drawTicks: false },
            border: { display: false },
            ticks: {
              callback: function (v) { return "R$ " + Fmt.num(v / 1000, 1) + " mil"; }
            }
          }
        }
      }
    });
  }

  function renderPressaoRegioes() {
    var regioes = regioesRenda().map(function (r) {
      return {
        regiao: r.regiao,
        renda: r.renda2025,
        indice: global.Analise ? global.Analise.indicePressao(r.regiao) : null
      };
    }).filter(function (r) { return r.indice !== null; }).sort(function (a, b) {
      return a.indice - b.indice;
    });
    if (!regioes.length) return null;

    return criar("grafico-pressao-regioes", {
      type: "bar",
      data: {
        labels: regioes.map(function (r) { return r.regiao; }),
        datasets: [{
          label: "Índice de pressão",
          data: regioes.map(function (r) { return r.indice; }),
          backgroundColor: regioes.map(function (r) {
            return r.indice >= 100 ? CORES.vinho : CORES.teal;
          }),
          borderRadius: 5,
          barThickness: 24
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { right: 40, left: 2 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                var regiao = regioes[ctx.dataIndex];
                return " Índice: " + Fmt.pct(ctx.parsed.x, 1) + " · renda " + Fmt.brl(regiao.renda, 0);
              }
            }
          },
          rotulosBarras: {
            enabled: true,
            formatter: function (v) { return Fmt.pct(v, 1); },
            color: "#3c3c42"
          },
          linhaReferencia: {
            value: 100,
            axis: "x",
            label: "Brasil = 100",
            color: "rgba(26,26,26,0.45)"
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: 160,
            grid: { color: CORES.grade, drawTicks: false },
            border: { display: false },
            ticks: { callback: function (v) { return Fmt.num(v, 0); } }
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 10.5, weight: "600" }, padding: 6 }
          }
        }
      }
    });
  }

  function renderRendaVariacao() {
    var regioes = regioesRenda().sort(function (a, b) {
      return b.variacaoReal - a.variacaoReal;
    });
    if (!regioes.length) return null;

    return criar("grafico-renda-variacao", {
      type: "bar",
      data: {
        labels: regioes.map(function (r) { return r.regiao; }),
        datasets: [{
          label: "Variação real",
          data: regioes.map(function (r) { return r.variacaoReal; }),
          backgroundColor: regioes.map(function (r) {
            return r.variacaoReal >= 15 ? CORES.teal : CORES.dourado;
          }),
          borderRadius: 5,
          barThickness: 32
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 16 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) { return " " + Fmt.pct(ctx.parsed.y, 1) + "% em termos reais"; }
            }
          },
          rotulosBarras: {
            enabled: true,
            formatter: function (v) { return "+" + Fmt.pct(v, 1) + "%"; },
            color: "#3c3c42"
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 10 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: CORES.grade, drawTicks: false },
            border: { display: false },
            ticks: { callback: function (v) { return Fmt.pct(v, 0) + "%"; } }
          }
        }
      }
    });
  }

  function renderGini() {
    var regioes = regioesGini().sort(function (a, b) {
      return b.gini - a.gini;
    });
    if (!regioes.length) return null;

    return criar("grafico-gini", {
      type: "bar",
      data: {
        labels: regioes.map(function (r) { return r.regiao; }),
        datasets: [{
          label: "Gini",
          data: regioes.map(function (r) { return r.gini; }),
          backgroundColor: regioes.map(function (r) {
            return r.gini >= 0.5 ? CORES.vinho : CORES.teal;
          }),
          borderRadius: 5,
          barThickness: 32
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 16 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) { return " Gini: " + Fmt.pct(ctx.parsed.y, 3); }
            }
          },
          rotulosBarras: {
            enabled: true,
            formatter: function (v) { return Fmt.pct(v, 3); },
            color: "#3c3c42"
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 10 } }
          },
          y: {
            beginAtZero: false,
            min: 0.4,
            max: 0.55,
            grid: { color: CORES.grade, drawTicks: false },
            border: { display: false },
            ticks: { callback: function (v) { return Fmt.pct(v, 2); } }
          }
        }
      }
    });
  }

  /* ------------------------------------------------------------------
     Pills e orquestração
     ------------------------------------------------------------------ */
  function atualizarPills() {
    var d = dados();
    var peic = d.peic ? d.peic.ultimo : null;

    var definir = function (id, texto) {
      var el = document.getElementById(id);
      if (el) el.textContent = texto;
    };

    var e = ultimo(bcb("endividamento"));
    definir("pill-endividamento", e ? Fmt.pct(e.valor, 2) + "% · " + Fmt.isoToLabel(e.data) : "—");

    var c = ultimo(bcb("comprometimento"));
    definir("pill-comprometimento", c ? Fmt.pct(c.valor, 2) + "% · " + Fmt.isoToLabel(c.data) : "—");

    definir("pill-peic", peic ? Fmt.pct(peic.endividadas) + "% · " + Fmt.ymToLabel(peic.mes) : "—");

    var i = ultimo(bcb("inadimplenciaPF"));
    definir("pill-inadimplencia", i ? Fmt.pct(i.valor, 2) + "% · " + Fmt.isoToLabel(i.data) : "—");

    var total = saldoTotal();
    definir("pill-saldo-total", total ? "R$ " + Fmt.pct(total / 1e6, 2) + " tri" : "—");

    var renda = d.ibge && d.ibge.renda ? d.ibge.renda : null;
    definir("pill-renda-nacional", renda ? Fmt.brl(renda.nacional, 0) : "—");

    var gini = d.ibge && d.ibge.gini ? d.ibge.gini : null;
    definir("pill-gini", gini ? "Brasil " + Fmt.pct(gini.nacional, 3) : "—");
  }

  function renderTudo() {
    if (!configurarChartJS()) return;
    renderSparks();
    renderEndividamento();
    renderComprometimento();
    renderPEIC();
    renderInadimplencia();
    renderSaldoModalidades();
    renderDonutModalidades();
    renderPEICModalidades();
    renderEvolucaoModalidades();
    renderRendaRegioes();
    renderPressaoRegioes();
    renderRendaVariacao();
    renderGini();
    atualizarPills();
  }

  function aplicarPeriodo(inicio, fim) {
    periodo.inicio = inicio === null || inicio === undefined || inicio === "" ? null : Number(inicio);
    periodo.fim = fim === null || fim === undefined || fim === "" ? null : Number(fim);
    renderEndividamento();
    renderComprometimento();
    renderPEIC();
    renderInadimplencia();
  }

  global.Graficos = {
    CORES: CORES,
    renderTudo: renderTudo,
    renderSparks: renderSparks,
    renderEndividamento: renderEndividamento,
    renderComprometimento: renderComprometimento,
    renderPEIC: renderPEIC,
    renderInadimplencia: renderInadimplencia,
    renderSaldoModalidades: renderSaldoModalidades,
    renderDonutModalidades: renderDonutModalidades,
    renderPEICModalidades: renderPEICModalidades,
    renderEvolucaoModalidades: renderEvolucaoModalidades,
    renderRendaRegioes: renderRendaRegioes,
    renderPressaoRegioes: renderPressaoRegioes,
    renderRendaVariacao: renderRendaVariacao,
    renderGini: renderGini,
    atualizarPills: atualizarPills,
    aplicarPeriodo: aplicarPeriodo
  };
})(window);
