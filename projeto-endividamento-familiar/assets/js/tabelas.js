/* =====================================================================
   tabelas.js — cartões de indicadores, hero, tabelas e exportações
   Depende de: window.DADOS, window.Fmt e window.Analise.
   Expõe: window.Tabelas
   ===================================================================== */
(function (global) {
  "use strict";

  var estado = {
    aba: "peic",
    pagina: 1,
    busca: "",
    serieBCB: "endividamento"
  };

  var ITENS_POR_PAGINA = {
    peic: 18,
    bcb: 18,
    modalidades: 10,
    regioes: 10
  };

  function dados() {
    return global.DADOS || {};
  }

  function bcb(chave) {
    var d = dados();
    return d.bcb ? d.bcb[chave] : null;
  }

  function ultimo(item) {
    return item && Array.isArray(item.serie) && item.serie.length
      ? item.serie[item.serie.length - 1]
      : null;
  }

  function dozeMeses(item) {
    return item && Array.isArray(item.serie) && item.serie.length > 12
      ? item.serie[item.serie.length - 13]
      : null;
  }

  function ultimoValor(item) {
    var p = ultimo(item);
    return p ? p.valor : null;
  }

  function variacao12(item) {
    var atual = ultimo(item);
    var anterior = dozeMeses(item);
    if (!atual || !anterior) return null;
    return Fmt.variation(atual.valor, anterior.valor);
  }

  /* ------------------------------------------------------------------
     Hero e cartões de indicadores
     ------------------------------------------------------------------ */
  function renderHero() {
    var d = dados();
    var peic = d.peic ? d.peic.ultimo : null;
    var serie = d.peic && Array.isArray(d.peic.serie) ? d.peic.serie : [];
    if (!peic) return;

    // Identifica o pico e todos os meses empatados nele, para não atribuir o
    // recorde a um único mês quando a série repete o mesmo valor.
    var valorMaximo = -Infinity;
    var mesesMaximo = [];
    serie.forEach(function (ponto) {
      if (ponto.endividadas > valorMaximo + 1e-9) {
        valorMaximo = ponto.endividadas;
        mesesMaximo = [ponto.mes];
      } else if (Math.abs(ponto.endividadas - valorMaximo) <= 1e-9) {
        mesesMaximo.push(ponto.mes);
      }
    });
    var diferenca = peic.endividadas - valorMaximo;

    var data = document.getElementById("hero-data");
    var valor = document.getElementById("hero-valor");
    var nota = document.getElementById("hero-nota");
    var end = ultimoValor(bcb("endividamento"));
    var comp = ultimoValor(bcb("comprometimento"));
    var heroEnd = document.getElementById("hero-bcb-endividamento");
    var heroComp = document.getElementById("hero-bcb-comprometimento");

    if (data) data.textContent = Fmt.ymToLabel(peic.mes);
    if (valor) valor.innerHTML = Fmt.pct(peic.endividadas) + "<span>%</span>";
    if (nota) {
      if (Math.abs(diferenca) < 0.05) {
        nota.textContent = "o maior nível da série histórica da PEIC";
      } else if (diferenca < 0) {
        var primeiroMes = String(mesesMaximo[0]);
        var ultimoMes = String(mesesMaximo[mesesMaximo.length - 1]);
        var rotuloPico;
        if (mesesMaximo.length === 1) {
          rotuloPico = Fmt.ymToLabel(primeiroMes);
        } else if (primeiroMes.slice(0, 4) === ultimoMes.slice(0, 4)) {
          var nomesMeses = mesesMaximo.map(function (mes) {
            return Fmt.monthShort(Number(String(mes).slice(5, 7)) - 1);
          });
          rotuloPico = nomesMeses.slice(0, -1).join(", ") + " e " +
            nomesMeses[nomesMeses.length - 1] + "/" + primeiroMes.slice(0, 4);
        } else {
          rotuloPico = Fmt.ymToLabel(primeiroMes) + " e " + Fmt.ymToLabel(ultimoMes);
        }
        nota.textContent = Fmt.pct(Math.abs(diferenca), 1) + " p.p. abaixo do pico de " +
          Fmt.pct(valorMaximo) + "% em " + rotuloPico;
      } else {
        nota.textContent = "novo pico da série histórica da PEIC";
      }
    }
    if (heroEnd) heroEnd.textContent = Fmt.pct(end, 1) + "%";
    if (heroComp) heroComp.textContent = Fmt.pct(comp, 1) + "%";
  }

  function renderKPI(chave, valor, variacao, fonte, referencia, casas) {
    var card = document.querySelector('[data-kpi="' + chave + '"]');
    if (!card) return;

    var alvoValor = card.querySelector("[data-valor]");
    var alvoVar = card.querySelector("[data-variacao]");
    var alvoFonte = card.querySelector("[data-fonte]");
    var alvoRef = card.querySelector("[data-ref]");

    if (alvoValor) alvoValor.textContent = Fmt.pct(valor, casas === undefined ? 1 : casas);
    if (alvoFonte) alvoFonte.textContent = fonte;
    if (alvoRef) alvoRef.textContent = referencia;

    if (alvoVar) {
      alvoVar.className = "badge";
      if (!variacao || variacao.absolute === null) {
        alvoVar.textContent = "—";
        alvoVar.classList.add("badge--neutral");
      } else {
        alvoVar.textContent = Fmt.pp(variacao.absolute, 1);
        alvoVar.classList.add(variacao.className);
        alvoVar.title = "Variação absoluta em pontos percentuais frente ao mesmo mês do ano anterior.";
      }
    }
  }

  function renderKPIs() {
    var d = dados();
    var peic = d.peic ? d.peic.ultimo : null;
    var peic12 = d.peic ? d.peic.dozeMesesAtras : null;
    var mesPEIC = peic ? Fmt.ymToLabel(peic.mes) : "—";
    var fontePEIC = "CNC/PEIC";

    if (peic && peic12) {
      renderKPI("peic-endividadas", peic.endividadas,
        Fmt.variation(peic.endividadas, peic12.endividadas), fontePEIC, mesPEIC);
      renderKPI("peic-atraso", peic.atraso,
        Fmt.variation(peic.atraso, peic12.atraso), fontePEIC, mesPEIC);
      renderKPI("peic-sem-condicoes", peic.sem_condicoes,
        Fmt.variation(peic.sem_condicoes, peic12.sem_condicoes), fontePEIC, mesPEIC);
      renderKPI("peic-comprometimento", peic.comprometimento,
        Fmt.variation(peic.comprometimento, peic12.comprometimento), fontePEIC, mesPEIC);
    }

    var endividamento = bcb("endividamento");
    var pontoEnd = ultimo(endividamento);
    if (pontoEnd) {
      renderKPI("bcb-endividamento", pontoEnd.valor, variacao12(endividamento),
        "BCB/SGS 29037", Fmt.isoToLabel(pontoEnd.data), 2);
    }

    var inadimplencia = bcb("inadimplenciaPF");
    var pontoInad = ultimo(inadimplencia);
    if (pontoInad) {
      renderKPI("bcb-inadimplencia", pontoInad.valor, variacao12(inadimplencia),
        "BCB/SGS 21084", Fmt.isoToLabel(pontoInad.data), 2);
    }
  }

  /* ------------------------------------------------------------------
     Helpers de tabela
     ------------------------------------------------------------------ */
  function participacao(chave) {
    var itens = dados().bcb && dados().bcb.modalidades ? dados().bcb.modalidades.itens : null;
    if (!itens || !itens[chave]) return null;
    var valor = ultimoValor(itens[chave]);
    var total = ultimoValor(bcb("saldoPF"));
    if (valor === null || !total) return null;
    return (valor / total) * 100;
  }

  function variacaoModalidade(chave) {
    var item = dados().bcb && dados().bcb.modalidades ? dados().bcb.modalidades.itens[chave] : null;
    return item ? variacao12(item) : null;
  }

  function listaModalidades() {
    var d = dados();
    var itens = d.bcb && d.bcb.modalidades ? d.bcb.modalidades.itens : null;
    if (!itens) return [];
    var ordem = ["imobiliario", "demais", "consignado", "cartao", "veiculos", "creditoPessoal", "chequeEspecial"];
    return ordem.filter(function (chave) {
      return itens[chave];
    }).map(function (chave) {
      var item = itens[chave];
      var p = ultimo(item);
      return {
        chave: chave,
        nome: item.nome,
        saldo: p ? p.valor : null,
        participacao: participacao(chave),
        variacao: variacaoModalidade(chave),
        data: p ? p.data : null
      };
    });
  }

  function listaRegioes() {
    var d = dados();
    var renda = d.ibge && d.ibge.renda ? d.ibge.renda : null;
    var gini = d.ibge && d.ibge.gini ? d.ibge.gini : null;
    if (!renda || !Array.isArray(renda.regioes)) return [];

    return renda.regioes.map(function (r) {
      var g = gini && Array.isArray(gini.regioes) ? gini.regioes.filter(function (x) {
        return x.regiao === r.regiao;
      })[0] : null;
      return {
        regiao: r.regiao,
        renda: r.renda2025,
        renda2019: r.renda2019,
        variacao: r.variacaoReal,
        gini: g ? g.gini : null,
        pressao: global.Analise ? global.Analise.indicePressao(r.regiao) : null
      };
    });
  }

  /* ------------------------------------------------------------------
     Tabelas fixas (modalidades e regiões)
     ------------------------------------------------------------------ */
  function renderTabelaModalidades() {
    var corpo = document.querySelector("#tabela-modalidades tbody");
    if (!corpo) return;
    var itens = listaModalidades();
    var total = ultimoValor(bcb("saldoPF"));
    var totalVar = variacao12(bcb("saldoPF"));

    var linhas = itens.map(function (item) {
      return "<tr>" +
        "<td class=\"strong\">" + Fmt.escapeHTML(item.nome) + "</td>" +
        "<td class=\"num\">" + Fmt.millionsToBillions(item.saldo, 1) + "</td>" +
        "<td class=\"num\">" + Fmt.pct(item.participacao, 1) + "%</td>" +
        "<td class=\"num " + (item.variacao && item.variacao.absolute >= 0 ? "" : "muted") + "\">" +
          (item.variacao ? Fmt.pctSign(item.variacao.relative, 1) + "%" : "—") + "</td>" +
        "</tr>";
    });

    if (total !== null) {
      linhas.push("<tr class=\"strong\">" +
        "<td>Total de pessoas físicas</td>" +
        "<td class=\"num\">" + Fmt.millionsToBillions(total, 1) + "</td>" +
        "<td class=\"num\">100,0%</td>" +
        "<td class=\"num\">" + (totalVar ? Fmt.pctSign(totalVar.relative, 1) + "%" : "—") + "</td>" +
        "</tr>");
    }

    corpo.innerHTML = linhas.join("");
  }

  function renderTabelaRegioes() {
    var corpo = document.querySelector("#tabela-regioes tbody");
    if (!corpo) return;
    var regioes = listaRegioes().sort(function (a, b) {
      return b.pressao - a.pressao;
    });
    var d = dados();
    var linhas = regioes.map(function (r) {
      return "<tr>" +
        "<td class=\"strong\">" + Fmt.escapeHTML(r.regiao) + "</td>" +
        "<td class=\"num\">" + Fmt.brl(r.renda, 0) + "</td>" +
        "<td class=\"num\">" + Fmt.pctSign(r.variacao, 1) + "%</td>" +
        "<td class=\"num\">" + Fmt.pct(r.gini, 3) + "</td>" +
        "<td class=\"num strong\">" + Fmt.pct(r.pressao, 1) + "</td>" +
        "</tr>";
    });

    if (d.ibge && d.ibge.renda && d.ibge.gini) {
      linhas.push("<tr class=\"strong\">" +
        "<td>Brasil</td>" +
        "<td class=\"num\">" + Fmt.brl(d.ibge.renda.nacional, 0) + "</td>" +
        "<td class=\"num\">—</td>" +
        "<td class=\"num\">" + Fmt.pct(d.ibge.gini.nacional, 3) + "</td>" +
        "<td class=\"num\">100,0</td>" +
        "</tr>");
    }

    corpo.innerHTML = linhas.join("");
  }

  /* ------------------------------------------------------------------
     Explorador de dados
     ------------------------------------------------------------------ */
  function coluna(label, align, render, csv) {
    return { label: label, align: align || "left", render: render, csv: csv };
  }

  function construirAbaPEIC() {
    var d = dados();
    var serie = d.peic && Array.isArray(d.peic.serie) ? d.peic.serie.slice().reverse() : [];
    return {
      titulo: "PEIC — série mensal",
      descricao: "Percentuais de famílias endividadas, em atraso, sem condições de pagar e renda comprometida.",
      caption: "Série mensal da PEIC/CNC, de janeiro de 2010 a setembro de 2026",
      colunas: [
        coluna("Competência", "left", function (r) { return Fmt.ymToLabel(r.mes); },
          function (r) { return r.mes; }),
        coluna("Endividadas", "num", function (r) { return Fmt.pct(r.endividadas) + "%"; },
          function (r) { return r.endividadas; }),
        coluna("Em atraso", "num", function (r) { return Fmt.pct(r.atraso) + "%"; },
          function (r) { return r.atraso; }),
        coluna("Sem condições", "num", function (r) { return Fmt.pct(r.sem_condicoes) + "%"; },
          function (r) { return r.sem_condicoes; }),
        coluna("Renda comprometida", "num", function (r) { return Fmt.pct(r.comprometimento) + "%"; },
          function (r) { return r.comprometimento; })
      ],
      registros: serie,
      busca: function (r) { return Fmt.ymToLabel(r.mes) + " " + r.mes; },
      nomeCSV: "peic-serie-mensal.csv"
    };
  }

  function construirAbaBCB() {
    var chave = estado.serieBCB || "endividamento";
    var item = bcb(chave);
    if (!item) return null;
    var serie = Array.isArray(item.serie) ? item.serie.slice().reverse() : [];
    var unidade = item.unidade || "";
    var percentual = /%/.test(unidade);
    var nome = item.nome || chave;

    var registros = serie.map(function (ponto, indice) {
      // A série está invertida; o ponto 12 meses anterior é o índice +12.
      var anterior = serie[indice + 12] || null;
      var variacao = anterior ? Fmt.variation(ponto.valor, anterior.valor) : null;
      return {
        data: ponto.data,
        valor: ponto.valor,
        variacao: variacao,
        unidade: unidade
      };
    });

    return {
      titulo: "BCB — " + nome,
      descricao: "Série mensal do Banco Central do Brasil, série SGS " + item.codigo +
        ". Unidade: " + unidade + ".",
      caption: "Série histórica " + nome + ", SGS " + item.codigo,
      colunas: [
        coluna("Competência", "left", function (r) { return Fmt.isoToLabel(r.data); },
          function (r) { return r.data; }),
        coluna("Valor", "num", function (r) {
          return percentual ? Fmt.pct(r.valor, 2) + "%" : Fmt.num(r.valor, 0) + " mi";
        }, function (r) { return r.valor; }),
        coluna("Var. 12 meses", "num", function (r) {
          if (!r.variacao) return "—";
          return percentual ? Fmt.pp(r.variacao.absolute, 2) : Fmt.pctSign(r.variacao.relative, 1) + "%";
        }, function (r) {
          if (!r.variacao) return "";
          // Arredonda para evitar artefatos de ponto flutuante no CSV.
          return percentual
            ? Number(r.variacao.absolute.toFixed(2))
            : Number(r.variacao.relative.toFixed(1));
        }),
        coluna("Unidade", "left", function (r) { return r.unidade; },
          function (r) { return r.unidade; })
      ],
      registros: registros,
      busca: function (r) { return Fmt.isoToLabel(r.data) + " " + nome + " " + unidade; },
      nomeCSV: "bcb-" + Fmt.slugify(nome) + ".csv"
    };
  }

  function construirAbaModalidades() {
    var itens = listaModalidades();
    var total = ultimoValor(bcb("saldoPF"));
    var totalVar = variacao12(bcb("saldoPF"));
    var registros = itens.map(function (item) {
      return {
        nome: item.nome,
        saldo: item.saldo,
        participacao: item.participacao,
        variacao: item.variacao,
        data: item.data
      };
    });
    if (total !== null) {
      registros.push({
        nome: "Total de pessoas físicas",
        saldo: total,
        participacao: 100,
        variacao: totalVar,
        data: ultimo(bcb("saldoPF")) ? ultimo(bcb("saldoPF")).data : null
      });
    }

    return {
      titulo: "Modalidades — saldo e participação",
      descricao: "Saldo da carteira de pessoas físicas por modalidade, participação no total e variação em 12 meses.",
      caption: "Saldo de crédito de pessoas físicas por modalidade, setembro de 2026",
      colunas: [
        coluna("Modalidade", "left", function (r) { return r.nome; },
          function (r) { return r.nome; }),
        coluna("Saldo (R$ bi)", "num", function (r) { return Fmt.millionsToBillions(r.saldo, 1); },
          function (r) { return r.saldo === null ? "" : (r.saldo / 1000).toFixed(1).replace(".", ","); }),
        coluna("Participação", "num", function (r) { return Fmt.pct(r.participacao, 1) + "%"; },
          function (r) { return r.participacao; }),
        coluna("Var. 12 meses", "num", function (r) {
          return r.variacao ? Fmt.pctSign(r.variacao.relative, 1) + "%" : "—";
        }, function (r) { return r.variacao ? r.variacao.relative : ""; })
      ],
      registros: registros,
      busca: function (r) { return r.nome; },
      nomeCSV: "bcb-modalidades.csv"
    };
  }

  function construirAbaRegioes() {
    var regioes = listaRegioes().sort(function (a, b) {
      return b.pressao - a.pressao;
    });
    var d = dados();
    var registros = regioes.slice();
    if (d.ibge && d.ibge.renda && d.ibge.gini) {
      registros.push({
        regiao: "Brasil",
        renda: d.ibge.renda.nacional,
        renda2019: null,
        variacao: null,
        gini: d.ibge.gini.nacional,
        pressao: 100
      });
    }

    return {
      titulo: "Regiões — renda, desigualdade e pressão",
      descricao: "Renda média mensal, variação real, índice de Gini e índice derivado de pressão relativa da dívida.",
      caption: "Indicadores regionais do IBGE e índice de pressão relativa da dívida",
      colunas: [
        coluna("Região", "left", function (r) { return r.regiao; },
          function (r) { return r.regiao; }),
        coluna("Renda 2025", "num", function (r) { return Fmt.brl(r.renda, 0); },
          function (r) { return r.renda; }),
        coluna("Var. 2019–25", "num", function (r) {
          return r.variacao === null ? "—" : Fmt.pctSign(r.variacao, 1) + "%";
        }, function (r) { return r.variacao === null ? "" : r.variacao; }),
        coluna("Gini 2025", "num", function (r) { return Fmt.pct(r.gini, 3); },
          function (r) { return r.gini; }),
        coluna("Pressão (BR = 100)", "num", function (r) { return Fmt.pct(r.pressao, 1); },
          function (r) { return r.pressao; })
      ],
      registros: registros,
      busca: function (r) { return r.regiao; },
      nomeCSV: "ibge-regioes.csv"
    };
  }

  function construirAba(nome) {
    switch (nome) {
      case "bcb": return construirAbaBCB();
      case "modalidades": return construirAbaModalidades();
      case "regioes": return construirAbaRegioes();
      case "peic":
      default:
        return construirAbaPEIC();
    }
  }

  function filtrarRegistros(aba) {
    var termo = estado.busca.trim().toLowerCase();
    if (!termo) return aba.registros;
    return aba.registros.filter(function (registro) {
      return aba.busca(registro).toLowerCase().indexOf(termo) !== -1;
    });
  }

  function paginasVisiveis(atual, total) {
    if (total <= 7) {
      var todas = [];
      for (var i = 1; i <= total; i += 1) todas.push(i);
      return todas;
    }
    if (atual <= 4) return [1, 2, 3, 4, 5, "…", total];
    if (atual >= total - 3) return [1, "…", total - 4, total - 3, total - 2, total - 1, total];
    return [1, "…", atual - 1, atual, atual + 1, "…", total];
  }

  function renderPaginacao(totalPaginas) {
    var alvo = document.getElementById("tabela-paginacao");
    if (!alvo) return;
    if (totalPaginas <= 1) {
      alvo.innerHTML = "";
      return;
    }

    var html = '<button type="button" data-pagina="' + (estado.pagina - 1) +
      '" aria-label="Página anterior"' + (estado.pagina === 1 ? " disabled" : "") + ">‹</button>";

    paginasVisiveis(estado.pagina, totalPaginas).forEach(function (pagina) {
      if (pagina === "…") {
        html += '<button type="button" disabled aria-hidden="true">…</button>';
      } else {
        html += '<button type="button" data-pagina="' + pagina + '"' +
          (pagina === estado.pagina ? ' class="is-active" aria-current="page"' : "") +
          ">" + pagina + "</button>";
      }
    });

    html += '<button type="button" data-pagina="' + (estado.pagina + 1) +
      '" aria-label="Próxima página"' + (estado.pagina === totalPaginas ? " disabled" : "") + ">›</button>";

    alvo.innerHTML = html;
  }

  function renderExplorador() {
    var aba = construirAba(estado.aba);
    if (!aba) return;

    var titulo = document.getElementById("tabela-titulo");
    var descricao = document.getElementById("tabela-descricao");
    var caption = document.getElementById("tabela-caption");
    var thead = document.getElementById("tabela-thead");
    var tbody = document.getElementById("tabela-tbody");
    var info = document.getElementById("tabela-info");

    if (titulo) titulo.textContent = aba.titulo;
    if (descricao) descricao.textContent = aba.descricao;
    if (caption) caption.textContent = aba.caption;

    if (thead) {
      thead.innerHTML = "<tr>" + aba.colunas.map(function (c) {
        return '<th scope="col" class="' + (c.align === "num" ? "num" : "") + '">' +
          Fmt.escapeHTML(c.label) + "</th>";
      }).join("") + "</tr>";
    }

    var filtrados = filtrarRegistros(aba);
    var porPagina = ITENS_POR_PAGINA[estado.aba] || 18;
    var totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
    if (estado.pagina > totalPaginas) estado.pagina = totalPaginas;
    if (estado.pagina < 1) estado.pagina = 1;

    var inicio = (estado.pagina - 1) * porPagina;
    var pagina = filtrados.slice(inicio, inicio + porPagina);

    if (tbody) {
      if (!pagina.length) {
        tbody.innerHTML = '<tr><td colspan="' + aba.colunas.length +
          '" class="muted" style="padding:26px;text-align:center">Nenhum registro encontrado para “' +
          Fmt.escapeHTML(estado.busca) + "”.</td></tr>";
      } else {
        tbody.innerHTML = pagina.map(function (registro) {
          return "<tr>" + aba.colunas.map(function (c) {
            return '<td class="' + (c.align === "num" ? "num" : "") + '">' +
              c.render(registro) + "</td>";
          }).join("") + "</tr>";
        }).join("");
      }
    }

    if (info) {
      if (!filtrados.length) {
        info.textContent = "0 registros";
      } else {
        info.textContent = "Mostrando " + (inicio + 1) + "–" + Math.min(inicio + porPagina, filtrados.length) +
          " de " + Fmt.num(filtrados.length) + " registros · página " + estado.pagina + " de " + totalPaginas;
      }
    }

    renderPaginacao(totalPaginas);
  }

  function selecionarAba(nome) {
    if (!nome) return;
    estado.aba = nome;
    estado.pagina = 1;
    estado.busca = "";
    var busca = document.getElementById("busca-tabela");
    if (busca) busca.value = "";

    document.querySelectorAll(".tab[data-tabela]").forEach(function (botao) {
      var ativo = botao.getAttribute("data-tabela") === nome;
      botao.classList.toggle("is-active", ativo);
      botao.setAttribute("aria-selected", ativo ? "true" : "false");
    });

    var campoSerie = document.getElementById("campo-serie-bcb");
    if (campoSerie) campoSerie.hidden = nome !== "bcb";

    renderExplorador();
  }

  function mudarSerieBCB(chave) {
    estado.serieBCB = chave;
    estado.pagina = 1;
    if (estado.aba !== "bcb") selecionarAba("bcb");
    else renderExplorador();
  }

  function buscar(termo) {
    estado.busca = termo || "";
    estado.pagina = 1;
    renderExplorador();
  }

  function irParaPagina(pagina) {
    var numero = Number(pagina);
    if (!isFinite(numero) || numero < 1) return;
    estado.pagina = numero;
    renderExplorador();
  }

  /* ------------------------------------------------------------------
     Exportações
     ------------------------------------------------------------------ */
  function exportarAbaAtual() {
    var aba = construirAba(estado.aba);
    if (!aba) return;
    var filtrados = filtrarRegistros(aba);
    var headers = aba.colunas.map(function (c) { return c.label; });
    var rows = filtrados.map(function (registro) {
      return aba.colunas.map(function (c) {
        return c.csv ? c.csv(registro) : "";
      });
    });
    Fmt.downloadCSV(aba.nomeCSV, headers, rows);
    if (global.App && global.App.toast) {
      global.App.toast(Fmt.num(rows.length) + " registros exportados em CSV.", "sucesso");
    }
  }

  function exportarPorId(id) {
    var d = dados();
    if (!d) return;

    if (id === "bcb-endividamento") {
      var total = bcb("endividamento");
      var exHab = bcb("endividamentoExHabitacao");
      var mapa = {};
      (exHab ? exHab.serie : []).forEach(function (p) { mapa[p.data] = p.valor; });
      var rows = (total ? total.serie : []).map(function (p) {
        return [Fmt.isoToLabel(p.data), p.valor, mapa[p.data] === undefined ? "" : mapa[p.data]];
      });
      Fmt.downloadCSV("bcb-endividamento.csv",
        ["Competência", "Endividamento total (%)", "Sem habitação (%)"], rows);
    } else if (id === "bcb-comprometimento") {
      var comp = bcb("comprometimento");
      var juros = bcb("juros");
      var amort = bcb("amortizacao");
      var mapaJ = {};
      var mapaA = {};
      (juros ? juros.serie : []).forEach(function (p) { mapaJ[p.data] = p.valor; });
      (amort ? amort.serie : []).forEach(function (p) { mapaA[p.data] = p.valor; });
      var rowsComp = (comp ? comp.serie : []).map(function (p) {
        return [Fmt.isoToLabel(p.data), p.valor, mapaJ[p.data], mapaA[p.data]];
      });
      Fmt.downloadCSV("bcb-comprometimento.csv",
        ["Competência", "Serviço total (%)", "Juros (%)", "Amortização (%)"], rowsComp);
    } else if (id === "peic-serie") {
      var serie = d.peic && Array.isArray(d.peic.serie) ? d.peic.serie : [];
      var rowsPEIC = serie.map(function (p) {
        return [p.mes, Fmt.ymToLabel(p.mes), p.endividadas, p.atraso, p.sem_condicoes, p.comprometimento];
      });
      Fmt.downloadCSV("peic-serie.csv",
        ["Competência (AAAA-MM)", "Competência", "Endividadas (%)", "Em atraso (%)",
          "Sem condições (%)", "Renda comprometida (%)"], rowsPEIC);
    } else if (id === "bcb-inadimplencia") {
      var inad = bcb("inadimplenciaPF");
      var rowsInad = (inad ? inad.serie : []).map(function (p) {
        return [Fmt.isoToLabel(p.data), p.valor];
      });
      Fmt.downloadCSV("bcb-inadimplencia.csv", ["Competência", "Inadimplência PF (%)"], rowsInad);
    } else if (id === "bcb-modalidades") {
      var itens = listaModalidades();
      var rowsMod = itens.map(function (item) {
        return [item.nome, item.saldo, item.participacao,
          item.variacao ? item.variacao.relative : ""];
      });
      Fmt.downloadCSV("bcb-modalidades.csv",
        ["Modalidade", "Saldo (R$ milhões)", "Participação (%)", "Variação 12m (%)"], rowsMod);
    } else if (id === "peic-modalidades") {
      var mods = d.peic && d.peic.modalidades && Array.isArray(d.peic.modalidades.itens)
        ? d.peic.modalidades.itens : [];
      var rowsMods = mods.map(function (item) {
        return [item.nome, item.pct2019, item.pct2026, item.variacaoPp];
      });
      Fmt.downloadCSV("peic-tipos-de-divida.csv",
        ["Tipo de dívida", "2019 (%)", "2026 (%)", "Variação (p.p.)"], rowsMods);
    } else if (id === "ibge-renda") {
      var renda = d.ibge && d.ibge.renda ? d.ibge.renda : null;
      var rowsRenda = renda ? renda.regioes.map(function (r) {
        return [r.regiao, r.renda2019, r.renda2025, r.variacaoReal];
      }) : [];
      Fmt.downloadCSV("ibge-renda-regioes.csv",
        ["Região", "Renda 2019 (R$)", "Renda 2025 (R$)", "Variação real 2019–2025 (%)"], rowsRenda);
    } else if (id === "ibge-regioes") {
      var regioes = listaRegioes();
      var rowsReg = regioes.map(function (r) {
        return [r.regiao, r.renda, r.variacao, r.gini, r.pressao];
      });
      Fmt.downloadCSV("ibge-painel-regional.csv",
        ["Região", "Renda 2025 (R$)", "Variação real 2019–2025 (%)", "Gini 2025",
          "Índice de pressão (Brasil = 100)"], rowsReg);
    } else {
      return;
    }

    if (global.App && global.App.toast) {
      global.App.toast("CSV gerado com os dados completos da série.", "sucesso");
    }
  }

  function baixarJSON() {
    var d = dados();
    if (!d) return;
    Fmt.downloadJSON("dados-endividamento-familiar.json", d);
    if (global.App && global.App.toast) {
      global.App.toast("Base completa exportada em JSON.", "sucesso");
    }
  }

  /* ------------------------------------------------------------------
     Datas e inicialização
     ------------------------------------------------------------------ */
  function renderDatas() {
    var d = dados();
    if (!d || !d.meta) return;
    var geracao = Fmt.dateTimeLabel(d.meta.geradoEm);
    var atualizacao = Fmt.dateTimeLabel(d.meta.atualizadoEm || d.meta.geradoEm);
    var alvoGeracao = document.getElementById("data-geracao");
    var alvoFooter = document.getElementById("footer-data");
    if (alvoGeracao) alvoGeracao.textContent = geracao;
    if (alvoFooter) alvoFooter.textContent = atualizacao;
  }

  function preencherSelectSeries() {
    var select = document.getElementById("select-serie-bcb");
    if (!select) return;
    var d = dados();
    var chaves = [
      ["endividamento", "Endividamento / renda"],
      ["endividamentoExHabitacao", "Endividamento sem habitação"],
      ["comprometimento", "Comprometimento da renda"],
      ["comprometimentoExHabitacao", "Comprometimento sem habitação"],
      ["juros", "Comprometimento com juros"],
      ["amortizacao", "Comprometimento com amortização"],
      ["inadimplenciaPF", "Inadimplência PF"],
      ["saldoPF", "Saldo da carteira PF"]
    ];

    select.innerHTML = chaves.map(function (par) {
      var item = d.bcb ? d.bcb[par[0]] : null;
      if (!item) return "";
      return '<option value="' + par[0] + '"' +
        (par[0] === estado.serieBCB ? " selected" : "") + ">" +
        Fmt.escapeHTML(par[1]) + " · SGS " + item.codigo + "</option>";
    }).join("");
  }

  function renderTudo() {
    renderHero();
    renderKPIs();
    renderTabelaModalidades();
    renderTabelaRegioes();
    renderExplorador();
    renderDatas();
  }

  function init() {
    preencherSelectSeries();

    document.querySelectorAll(".tab[data-tabela]").forEach(function (botao) {
      botao.addEventListener("click", function () {
        selecionarAba(botao.getAttribute("data-tabela"));
      });
    });

    var busca = document.getElementById("busca-tabela");
    if (busca) {
      busca.addEventListener("input", Fmt.debounce(function () {
        buscar(busca.value);
      }, 180));
    }

    var select = document.getElementById("select-serie-bcb");
    if (select) {
      select.addEventListener("change", function () {
        mudarSerieBCB(select.value);
      });
    }

    var paginacao = document.getElementById("tabela-paginacao");
    if (paginacao) {
      paginacao.addEventListener("click", function (evento) {
        var botao = evento.target.closest("button[data-pagina]");
        if (botao && !botao.disabled) irParaPagina(botao.getAttribute("data-pagina"));
      });
    }

    var exportar = document.getElementById("btn-exportar-tabela");
    if (exportar) exportar.addEventListener("click", exportarAbaAtual);

    var json1 = document.getElementById("btn-baixar-json");
    var json2 = document.getElementById("btn-json-2");
    if (json1) json1.addEventListener("click", baixarJSON);
    if (json2) json2.addEventListener("click", baixarJSON);

    document.querySelectorAll("[data-export]").forEach(function (botao) {
      botao.addEventListener("click", function () {
        exportarPorId(botao.getAttribute("data-export"));
      });
    });

    renderTudo();
  }

  global.Tabelas = {
    init: init,
    renderTudo: renderTudo,
    renderHero: renderHero,
    renderKPIs: renderKPIs,
    renderExplorador: renderExplorador,
    selecionarAba: selecionarAba,
    exportarAbaAtual: exportarAbaAtual,
    exportarPorId: exportarPorId,
    baixarJSON: baixarJSON
  };
})(window);
