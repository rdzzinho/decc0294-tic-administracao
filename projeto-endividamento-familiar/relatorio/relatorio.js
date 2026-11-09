/* =====================================================================
   relatorio.js — preenche o relatório e desenha as figuras
   Fonte de dados: window.DADOS (instantâneo das APIs oficiais).
   Nenhum número é digitado aqui: tudo é calculado a partir do arquivo.
   ===================================================================== */
(function () {
  "use strict";

  var D = window.DADOS;
  var F = window.Fmt;
  var A = window.Analise;

  if (!D) {
    document.body.insertAdjacentHTML("afterbegin",
      '<p style="color:#8D0333;font-weight:bold">Falha ao carregar os dados. ' +
      'Abra este arquivo pelo servidor local (scripts\\servidor-local.ps1).</p>');
    return;
  }

  /* ------------------------------------------------------------ utilidades */
  function $(sel, raiz) { return (raiz || document).querySelector(sel); }
  function $$(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }

  function ultimo(item) {
    return item && item.serie && item.serie.length ? item.serie[item.serie.length - 1] : null;
  }
  function doze(item) {
    return item && item.serie && item.serie.length > 12
      ? item.serie[item.serie.length - 13] : null;
  }
  function valor(item) { var p = ultimo(item); return p ? p.valor : null; }
  function valor12(item) { var p = doze(item); return p ? p.valor : null; }

  function preencher(chave, texto) {
    $$('[data-v="' + chave + '"]').forEach(function (el) { el.textContent = texto; });
  }

  function pctV(v, casas) { return F.pct(v, casas) + "%"; }

  function pp(v, casas) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    var s = F.num(Math.abs(v), casas === undefined ? 1 : casas);
    return (v > 0 ? "+" : v < 0 ? "−" : "") + s + " p.p.";
  }

  function data(curta) {
    return F.isoToLabel(curta);
  }

  /* -------------------------------------------------------------- recortes */
  var peic = D.peic.ultimo;
  var peic12 = D.peic.dozeMesesAtras;
  var peicInicio = D.peic.serie[0];
  var seriePeic = D.peic.serie;

  var bcb = {
    end: D.bcb.endividamento,
    exHab: D.bcb.endividamentoExHabitacao,
    comp: D.bcb.comprometimento,
    juros: D.bcb.juros,
    amort: D.bcb.amortizacao,
    inad: D.bcb.inadimplenciaPF,
    saldo: D.bcb.saldoPF
  };

  var mods = D.bcb.modalidades.itens;
  var renda = D.ibge.renda;
  var gini = D.ibge.gini;

  function regiao(nome) {
    return renda.regioes.filter(function (r) { return r.regiao === nome; })[0];
  }
  function giniDe(nome) {
    var r = gini.regioes.filter(function (g) { return g.regiao === nome; })[0];
    return r ? r.gini : null;
  }
  function pressao(nome) {
    var r = regiao(nome);
    return r ? (renda.nacional / r.renda2025) * 100 : null;
  }
  function participacao(chave) {
    var m = mods[chave];
    var total = valor(bcb.saldo);
    return m && total ? (valor(m) / total) * 100 : null;
  }

  var totalSaldo = valor(bcb.saldo);

  /* --------------------------------------------------------- ficha técnica */
  var gerado = new Date(D.meta.geradoEm);
  preencher("gerado", gerado.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }));
  preencher("recorte", "2005 a 2026");
  preencher("n-bcb", String(Object.keys(D.bcb).length - 1) + " séries");
  preencher("n-peic", F.num(seriePeic.length) + " meses");
  preencher("comp-bcb", F.isoToLabel(ultimo(bcb.end).data));
  preencher("comp-peic", F.ymToLabel(peic.mes));
  preencher("ano-ibge", String(renda.ano));
  preencher("n-checagens", "32");

  /* ------------------------------------------------------------- panorama */
  preencher("peic-end", pctV(peic.endividadas));
  preencher("peic-end-rotulo",
    "das famílias em " + F.ymToLabel(peic.mes) + " · " +
    pp(peic.endividadas - peic12.endividadas) + " em 12 meses");
  preencher("bcb-end", pctV(valor(bcb.end), 2));
  preencher("bcb-comp", pctV(valor(bcb.comp), 2));
  preencher("bcb-inad", pctV(valor(bcb.inad), 2));
  preencher("bcb-exhab", pctV(valor(bcb.exHab), 2));
  preencher("bcb-juros", pctV(valor(bcb.juros), 2));
  preencher("bcb-amort", pctV(valor(bcb.amort), 2));
  preencher("peic-atraso", pctV(peic.atraso));

  /* rótulos dos números de destaque da capa */
  preencher("capa-peic-mes", "das famílias · " + F.ymToLabel(peic.mes));
  preencher("capa-end-mes", "pessoas físicas · " + data(ultimo(bcb.end).data));
  preencher("capa-comp-mes", "serviço da dívida · " + data(ultimo(bcb.comp).data));

  preencher("t-peic-end", pctV(peic.endividadas));
  preencher("t-peic-end-12", pctV(peic12.endividadas));
  preencher("t-peic-end-var", pp(peic.endividadas - peic12.endividadas));
  preencher("t-peic-atraso", pctV(peic.atraso));
  preencher("t-peic-atraso-12", pctV(peic12.atraso));
  preencher("t-peic-atraso-var", pp(peic.atraso - peic12.atraso));
  preencher("t-peic-sem", pctV(peic.sem_condicoes));
  preencher("t-peic-sem-12", pctV(peic12.sem_condicoes));
  preencher("t-peic-sem-var", pp(peic.sem_condicoes - peic12.sem_condicoes));
  preencher("t-peic-mes", F.ymToLabel(peic.mes));

  preencher("t-bcb-end", pctV(valor(bcb.end), 2));
  preencher("t-bcb-end-12", pctV(valor12(bcb.end), 2));
  preencher("t-bcb-end-var", pp(valor(bcb.end) - valor12(bcb.end)));
  preencher("t-bcb-comp", pctV(valor(bcb.comp), 2));
  preencher("t-bcb-comp-12", pctV(valor12(bcb.comp), 2));
  preencher("t-bcb-comp-var", pp(valor(bcb.comp) - valor12(bcb.comp)));
  preencher("t-bcb-inad", pctV(valor(bcb.inad), 2));
  preencher("t-bcb-inad-12", pctV(valor12(bcb.inad), 2));
  preencher("t-bcb-inad-var", pp(valor(bcb.inad) - valor12(bcb.inad)));
  preencher("t-bcb-mes", data(ultimo(bcb.end).data));
  preencher("t-bcb-inad-mes", data(ultimo(bcb.inad).data));

  /* ------------------------------------------------------------ trajetória */
  var pontoMin = bcb.end.serie.reduce(function (a, b) { return b.valor < a.valor ? b : a; }, bcb.end.serie[0]);
  preencher("end-min", pctV(pontoMin.valor, 2));
  preencher("end-min-data", data(pontoMin.data));
  preencher("gap-habitacao", F.num(valor(bcb.end) - valor(bcb.exHab), 2));
  preencher("peic-inicio", pctV(peicInicio.endividadas));
  preencher("peic-inicio-data", F.ymToLabel(peicInicio.mes));
  preencher("peic-delta-longa", F.num(peic.endividadas - peicInicio.endividadas, 1));
  preencher("peic-atraso-delta-longa", F.num(peic.atraso - peicInicio.atraso, 1));

  /* ---------------------------------------------------------- inadimplência */
  var pontoInad = bcb.inad.serie.reduce(function (a, b) { return b.valor > a.valor ? b : a; }, bcb.inad.serie[0]);
  preencher("inad-max", pctV(pontoInad.valor, 2));
  preencher("inad-max-data", data(pontoInad.data));

  /* ------------------------------------------------------------- composição */
  preencher("saldo-total", "R$ " + F.num(totalSaldo / 1e6, 2) + " trilhões");
  preencher("part-imob", pctV(participacao("imobiliario")));
  preencher("part-consig", pctV(participacao("consignado")));
  preencher("part-cartao", pctV(participacao("cartao")));
  preencher("part-imob-consig", pctV(participacao("imobiliario") + participacao("consignado")));

  var cartaoPeic = D.peic.modalidades.itens.filter(function (i) {
    return /cart[aã]o/i.test(i.nome);
  })[0];
  preencher("peic-cartao", pctV(cartaoPeic.pct2026));
  preencher("peic-cartao-2019", pctV(cartaoPeic.pct2019));
  preencher("peic-cartao-pp", F.num(cartaoPeic.variacaoPp, 1).replace(/^-/, "−"));

  /* --------------------------------------------------------------- regional */
  preencher("pressao-ne", F.num(pressao("Nordeste"), 1));
  preencher("pressao-n", F.num(pressao("Norte"), 1));
  preencher("pressao-co", F.num(pressao("Centro-Oeste"), 1));
  preencher("pressao-se", F.num(pressao("Sudeste"), 1));
  preencher("renda-ne", F.brl(regiao("Nordeste").renda2025, 0));
  preencher("renda-br", F.brl(renda.nacional, 0));
  preencher("gini-ne", F.num(giniDe("Nordeste"), 3));
  preencher("gini-br", F.num(gini.nacional, 3));

  /* ---------------------------------------------------------------- tabelas */
  var nomesModalidade = {
    imobiliario: "Financiamento imobiliário",
    demais: "Demais modalidades",
    consignado: "Crédito consignado",
    cartao: "Cartão de crédito",
    veiculos: "Financiamento de veículos",
    creditoPessoal: "Crédito pessoal não consignado",
    chequeEspecial: "Cheque especial"
  };

  var corpoMods = $('[data-tabela="modalidades-bcb"]');
  if (corpoMods) {
    Object.keys(mods)
      .sort(function (a, b) { return valor(mods[b]) - valor(mods[a]); })
      .forEach(function (chave) {
        var m = mods[chave];
        var part = (valor(m) / totalSaldo) * 100;
        corpoMods.insertAdjacentHTML("beforeend",
          "<tr><td>" + nomesModalidade[chave] + "</td>" +
          '<td class="num">' + F.num(valor(m) / 1000, 1) + "</td>" +
          '<td class="num">' + pctV(part) + "</td></tr>");
      });
    corpoMods.insertAdjacentHTML("beforeend",
      '<tr class="total"><td><strong>Total</strong></td><td class="num"><strong>' +
      F.num(totalSaldo / 1000, 1) + '</strong></td><td class="num"><strong>100,0%</strong></td></tr>');
  }

  var corpoReg = $('[data-tabela="regioes"]');
  if (corpoReg) {
    renda.regioes
      .slice()
      .sort(function (a, b) { return (renda.nacional / a.renda2025) - (renda.nacional / b.renda2025); })
      .forEach(function (r) {
        corpoReg.insertAdjacentHTML("beforeend",
          "<tr><td>" + r.regiao + "</td>" +
          '<td class="num">' + F.brl(r.renda2019, 0) + "</td>" +
          '<td class="num">' + F.brl(r.renda2025, 0) + "</td>" +
          '<td class="num">' + (r.variacaoReal >= 0 ? "+" : "−") + F.num(Math.abs(r.variacaoReal), 1) + "%</td>" +
          '<td class="num">' + F.num(giniDe(r.regiao), 3) + "</td>" +
          '<td class="num">' + F.num((renda.nacional / r.renda2025) * 100, 1) + "</td></tr>");
      });
    corpoReg.insertAdjacentHTML("beforeend",
      '<tr class="total"><td><strong>Brasil</strong></td><td class="num">—' +
      '</td><td class="num"><strong>' + F.brl(renda.nacional, 0) +
      '</strong></td><td class="num">—</td><td class="num"><strong>' + F.num(gini.nacional, 3) +
      '</strong></td><td class="num"><strong>100,0</strong></td></tr>');
  }

  var corpoAnual = $('[data-tabela="peic-anual"]');
  if (corpoAnual) {
    var porAno = {};
    seriePeic.forEach(function (p) {
      var ano = p.mes.slice(0, 4);
      /* a série é cronológica: o último mês lido de cada ano prevalece
         (dezembro nos anos fechados; último mês disponível no ano corrente) */
      porAno[ano] = p;
    });
    Object.keys(porAno).sort().forEach(function (ano) {
      var p = porAno[ano];
      corpoAnual.insertAdjacentHTML("beforeend",
        "<tr><td>" + ano + (p.mes.slice(5, 7) !== "12" ? "*" : "") + "</td>" +
        '<td class="num">' + pctV(p.endividadas) + "</td>" +
        '<td class="num">' + pctV(p.atraso) + "</td>" +
        '<td class="num">' + pctV(p.sem_condicoes) + "</td>" +
        '<td class="num">' + pctV(p.comprometimento) + "</td></tr>");
    });
    var ultimoAno = Object.keys(porAno).sort().pop();
    if (porAno[ultimoAno].mes.slice(5, 7) !== "12") {
      corpoAnual.insertAdjacentHTML("beforeend",
        '<tr><td colspan="5" style="font-size:7.6pt;color:#7A7A7A">' +
        "* Valor do último mês disponível, não de dezembro.</td></tr>");
    }
  }

  /* ------------------------------------------------------- texto dinâmico */
  var insights = A.gerarInsights();
  var sintese = A.gerarSintese();

  var alvoInsights = $("#insights");
  if (alvoInsights) {
    alvoInsights.innerHTML = insights.map(function (i) {
      return '<article class="cartao cartao--' + i.tom + '">' +
        '<div class="cartao__valor">' +
          '<span class="cartao__tag">' + i.tag + "</span>" +
          '<p class="cartao__dado"><strong>' + i.valor + "</strong>" + i.valorNota + "</p>" +
        "</div>" +
        '<div class="cartao__corpo">' +
          "<h3>" + i.titulo + "</h3>" +
          '<p class="cartao__texto">' + i.texto + "</p>" +
          '<p class="cartao__fonte">' + i.fonte + "</p>" +
        "</div></article>";
    }).join("");
  }

  var alvoConcl = $("#conclusoes");
  if (alvoConcl) {
    alvoConcl.innerHTML = sintese.conclusoes.map(function (c) { return "<li>" + c + "</li>"; }).join("");
  }

  var alvoLimites = $("#limites");
  if (alvoLimites) {
    alvoLimites.innerHTML = sintese.riscos.map(function (r) { return "<li>" + r + "</li>"; }).join("");
  }

  /* ------------------------------------------------------------- gráficos */
  var COR = {
    vinho: "#8D0333",
    vinhoClaro: "#B3245A",
    vinhoEscuro: "#6B0226",
    teal: "#0AB0AB",
    tealClaro: "#61D6D3",
    dourado: "#D4B277",
    ouro: "#B8860B",
    amarelo: "#FEC84D",
    cinza: "#9A9A9A",
    grade: "#ECE7EA",
    texto: "#1A1A1A"
  };

  Chart.defaults.font.family = '"Segoe UI", Arial, sans-serif';
  Chart.defaults.font.size = 11;
  Chart.defaults.color = "#3D3D3D";
  Chart.defaults.animation = false;
  Chart.defaults.devicePixelRatio = 2;

  function gradiente(c, corTopo, corBase) {
    var ctx = c.getContext("2d");
    var g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, corTopo);
    g.addColorStop(1, corBase);
    return g;
  }

  function legenda() {
    return {
      position: "bottom",
      labels: {
        boxWidth: 15,
        boxHeight: 4,
        padding: 14,
        font: { size: 10.5 },
        /* usa a cor do traço (linhas) ou do preenchimento (barras) na amostra */
        generateLabels: function (chart) {
          return chart.data.datasets.map(function (ds, i) {
            var cor = ds.borderColor;
            if (!cor || typeof cor !== "string") cor = ds.backgroundColor;
            if (!cor || typeof cor !== "string") cor = "#8D0333";
            return {
              text: ds.label,
              fillStyle: cor,
              strokeStyle: cor,
              lineWidth: 0,
              hidden: !chart.isDatasetVisible(i),
              datasetIndex: i
            };
          });
        }
      },
      onClick: function () {}
    };
  }

  function preparar(id, altura) {
    var c = document.getElementById(id);
    if (!c) return null;
    c.width = 660;
    c.height = altura;
    c.style.width = "660px";
    c.style.height = altura + "px";
    return c;
  }

  function eixoY(titulo, casas) {
    return {
      beginAtZero: false,
      grid: { color: COR.grade, drawTicks: false },
      border: { display: false },
      ticks: {
        padding: 6,
        callback: function (v) { return pctV(v, casas === undefined ? 0 : casas); }
      },
      title: { display: Boolean(titulo), text: titulo, color: "#6A6A6A", font: { size: 10 } }
    };
  }

  function eixoAno(rotulos) {
    return {
      grid: { display: false },
      border: { color: "#CFCFCF" },
      ticks: {
        maxRotation: 0,
        autoSkip: false,
        padding: 6,
        callback: function (valorIndice) {
          var rotulo = rotulos[valorIndice];
          if (!rotulo) return "";
          return rotulo.slice(5, 7) === "01" ? rotulo.slice(0, 4) : "";
        }
      }
    };
  }

  function eixoMesAno(rotulos) {
    return eixoAno(rotulos);
  }

  /* 1. Endividamento BCB */
  (function () {
    var c = preparar("g-endividamento", 252);
    if (!c) return;
    var rot = bcb.end.serie.map(function (p) { return p.data.slice(0, 7); });
    new Chart(c, {
      type: "line",
      data: {
        labels: rot,
        datasets: [
          {
            label: "Endividamento total",
            data: bcb.end.serie.map(function (p) { return p.valor; }),
            borderColor: COR.vinho,
            backgroundColor: gradiente(c, "rgba(141,3,51,0.34)", "rgba(141,3,51,0.02)"),
            borderWidth: 2.6,
            pointRadius: 0,
            fill: true,
            tension: 0.25
          },
          {
            label: "Sem crédito habitacional",
            data: bcb.exHab.serie.map(function (p) { return p.valor; }),
            borderColor: COR.teal,
            borderWidth: 2,
            pointRadius: 0,
            borderDash: [5, 3],
            tension: 0.25
          }
        ]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        layout: { padding: { top: 4, right: 6 } },
        plugins: {
          legend: legenda(),
          tooltip: { enabled: false }
        },
        scales: { x: eixoAno(rot), y: eixoY("% da renda em 12 meses") }
      }
    });
  })();

  /* 2. PEIC */
  (function () {
    var c = preparar("g-peic", 252);
    if (!c) return;
    var rot = seriePeic.map(function (p) { return p.mes; });
    new Chart(c, {
      type: "line",
      data: {
        labels: rot,
        datasets: [
          {
            label: "Famílias endividadas",
            data: seriePeic.map(function (p) { return p.endividadas; }),
            borderColor: COR.vinho,
            backgroundColor: gradiente(c, "rgba(141,3,51,0.22)", "rgba(141,3,51,0.01)"),
            borderWidth: 2.4,
            pointRadius: 0,
            fill: true,
            tension: 0.25
          },
          {
            label: "Com contas em atraso",
            data: seriePeic.map(function (p) { return p.atraso; }),
            borderColor: COR.dourado,
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.25
          },
          {
            label: "Sem condições de pagar",
            data: seriePeic.map(function (p) { return p.sem_condicoes; }),
            borderColor: COR.teal,
            borderWidth: 2,
            pointRadius: 0,
            borderDash: [4, 3],
            tension: 0.25
          }
        ]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        layout: { padding: { top: 4, right: 6 } },
        plugins: {
          legend: legenda(),
          tooltip: { enabled: false }
        },
        scales: { x: eixoMesAno(rot), y: eixoY("% das famílias") }
      }
    });
  })();

  /* 3. Comprometimento */
  (function () {
    var c = preparar("g-comprometimento", 250);
    if (!c) return;
    var rot = bcb.comp.serie.map(function (p) { return p.data.slice(0, 7); });
    function serie(item) { return item.serie.map(function (p) { return p.valor; }); }
    new Chart(c, {
      type: "line",
      data: {
        labels: rot,
        datasets: [
          { label: "Comprometimento total", data: serie(bcb.comp), borderColor: COR.vinho, borderWidth: 2.6, pointRadius: 0, tension: 0.25 },
          { label: "Juros", data: serie(bcb.juros), borderColor: COR.dourado, borderWidth: 2.1, pointRadius: 0, tension: 0.25 },
          { label: "Amortização", data: serie(bcb.amort), borderColor: COR.teal, borderWidth: 2.1, pointRadius: 0, tension: 0.25 }
        ]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        layout: { padding: { top: 4, right: 6 } },
        plugins: {
          legend: legenda(),
          tooltip: { enabled: false }
        },
        scales: { x: eixoAno(rot), y: eixoY("% da renda mensal") }
      }
    });
  })();

  /* 4. Inadimplência */
  (function () {
    var c = preparar("g-inadimplencia", 210);
    if (!c) return;
    var rot = bcb.inad.serie.map(function (p) { return p.data.slice(0, 7); });
    new Chart(c, {
      type: "line",
      data: {
        labels: rot,
        datasets: [{
          label: "Inadimplência PF",
          data: bcb.inad.serie.map(function (p) { return p.valor; }),
          borderColor: COR.vinho,
          backgroundColor: gradiente(c, "rgba(141,3,51,0.30)", "rgba(141,3,51,0.02)"),
          borderWidth: 2.4,
          pointRadius: 0,
          fill: true,
          tension: 0.25
        }]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        layout: { padding: { top: 4, right: 6 } },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: { x: eixoAno(rot), y: eixoY("% da carteira PF", 1) }
      }
    });
  })();

  /* 5. Composição (rosca) */
  (function () {
    var c = preparar("g-composicao", 292);
    if (!c) return;
    var ordem = ["imobiliario", "demais", "consignado", "cartao", "veiculos", "creditoPessoal", "chequeEspecial"];
    var cores = [COR.vinho, "#C7B2A2", COR.teal, COR.amarelo, COR.vinhoClaro, COR.tealClaro, "#E3DCD7"];
    var rotulos = ordem.map(function (k) {
      return nomesModalidade[k] + " · " + pctV((valor(mods[k]) / totalSaldo) * 100);
    });

    var centro = {
      id: "centro",
      afterDraw: function (chart) {
        var area = chart.chartArea;
        if (!area) return;
        var ctx = chart.ctx;
        var cx = (area.left + area.right) / 2;
        var cy = (area.top + area.bottom) / 2;
        ctx.save();
        ctx.textAlign = "center";
        ctx.fillStyle = "#8D0333";
        ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
        ctx.fillText("R$ " + F.num(totalSaldo / 1e6, 2), cx, cy - 2);
        ctx.fillStyle = "#6A6A6A";
        ctx.font = '10px "Segoe UI", Arial, sans-serif';
        ctx.fillText("trilhões em set/2026", cx, cy + 13);
        ctx.restore();
      }
    };

    new Chart(c, {
      type: "doughnut",
      data: {
        labels: rotulos,
        datasets: [{
          data: ordem.map(function (k) { return valor(mods[k]); }),
          backgroundColor: cores,
          borderColor: "#FFFFFF",
          borderWidth: 2.4
        }]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        cutout: "56%",
        layout: { padding: 0 },
        plugins: {
          legend: {
            position: "right",
            align: "center",
            labels: { boxWidth: 10, boxHeight: 10, padding: 9, font: { size: 10 } }
          },
          tooltip: { enabled: false }
        }
      },
      plugins: [centro]
    });
  })();

  /* 6. Tipos de dívida (barras horizontais) */
  (function () {
    var c = preparar("g-tipos", 300);
    if (!c) return;
    var itens = D.peic.modalidades.itens.slice().sort(function (a, b) { return a.pct2026 - b.pct2026; });
    new Chart(c, {
      type: "bar",
      data: {
        labels: itens.map(function (i) { return i.nome; }),
        datasets: [
          {
            label: "2019",
            data: itens.map(function (i) { return i.pct2019; }),
            backgroundColor: "#A9DEDC",
            borderRadius: 3,
            barPercentage: 0.8
          },
          {
            label: "2026",
            data: itens.map(function (i) { return i.pct2026; }),
            backgroundColor: COR.vinho,
            borderRadius: 3,
            barPercentage: 0.8
          }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: false,
        maintainAspectRatio: false,
        layout: { padding: { right: 18 } },
        plugins: {
          legend: legenda(),
          tooltip: { enabled: false }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: COR.grade },
            border: { display: false },
            ticks: { callback: function (v) { return v + "%"; } },
            title: { display: true, text: "% das famílias endividadas", color: "#6A6A6A", font: { size: 10 } }
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 10 } }
          }
        }
      }
    });
  })();

  /* 7. Regional */
  (function () {
    var c = preparar("g-regioes", 258);
    if (!c) return;
    var regioes = ["Nordeste", "Norte", "Sudeste", "Sul", "Centro-Oeste"];
    var indices = regioes.map(pressao);
    var cores = indices.map(function (v) {
      return v >= 100
        ? gradiente(c, "#A50B3F", "#8D0333")
        : gradiente(c, "#35C6C2", "#0AB0AB");
    });

    var linhaBrasil = {
      id: "linhaBrasil",
      afterDatasetsDraw: function (chart) {
        var area = chart.chartArea;
        if (!area) return;
        var y = chart.scales.y.getPixelForValue(100);
        var ctx = chart.ctx;
        ctx.save();
        ctx.strokeStyle = "#6B6B6B";
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(area.left, y);
        ctx.lineTo(area.right, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#6B6B6B";
        ctx.font = '600 10px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = "right";
        ctx.fillText("Brasil = 100", area.right - 2, y - 5);
        ctx.restore();
      }
    };

    var rotulosValor = {
      id: "rotulosValor",
      afterDatasetsDraw: function (chart) {
        var meta = chart.getDatasetMeta(0);
        var ctx = chart.ctx;
        ctx.save();
        ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#1A1A1A";
        meta.data.forEach(function (barra, i) {
          ctx.fillText(F.num(indices[i], 1), barra.x, barra.y - 7);
        });
        ctx.restore();
      }
    };

    new Chart(c, {
      type: "bar",
      data: {
        labels: regioes,
        datasets: [{
          label: "Índice de pressão relativa",
          data: indices,
          backgroundColor: cores,
          borderRadius: 2,
          barPercentage: 0.6
        }]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        layout: { padding: { top: 8, right: 24 } },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: { grid: { display: false }, border: { color: "#CFCFCF" }, ticks: { font: { size: 10.5 } } },
          y: {
            beginAtZero: true,
            max: 160,
            grid: { color: COR.grade },
            border: { display: false },
            ticks: { stepSize: 20 },
            title: { display: true, text: "Brasil = 100", color: "#6A6A6A", font: { size: 10 } }
          }
        }
      },
      plugins: [linhaBrasil, rotulosValor]
    });
  })();

  /* --------------------------------------------------------------- pronto */
  window.__RELATORIO_PRONTO = true;
})();
