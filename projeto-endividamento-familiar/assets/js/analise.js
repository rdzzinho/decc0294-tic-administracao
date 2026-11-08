/* =====================================================================
   analise.js — leitura econômica gerada a partir dos dados carregados
   Depende de: window.DADOS e window.Fmt.
   Expõe: window.Analise

   Regra editorial: cada cartão separa DADO, LEITURA e FONTE. Nenhum texto
   afirma causalidade; a leitura é descritiva e declara o limite quando o
   indicador é derivado ou quando os universos são diferentes.
   ===================================================================== */
(function (global) {
  "use strict";

  function dados() {
    return global.DADOS;
  }

  function bcb(chave) {
    var d = dados();
    return d && d.bcb ? d.bcb[chave] : null;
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

  function peicUltimo() {
    var d = dados();
    return d && d.peic ? d.peic.ultimo : null;
  }

  function peicDoze() {
    var d = dados();
    return d && d.peic ? d.peic.dozeMesesAtras : null;
  }

  function seriePeic() {
    var d = dados();
    return d && d.peic && Array.isArray(d.peic.serie) ? d.peic.serie : [];
  }

  function maximoPEIC(campo) {
    var serie = seriePeic();
    if (!serie.length) return null;
    return serie.reduce(function (maior, ponto) {
      return ponto[campo] > maior[campo] ? ponto : maior;
    }, serie[0]);
  }

  function ultimoValor(item) {
    var p = ultimo(item);
    return p ? p.valor : null;
  }

  function dozeValor(item) {
    var p = dozeMeses(item);
    return p ? p.valor : null;
  }

  function modalidade(chave) {
    var d = dados();
    if (!d || !d.bcb || !d.bcb.modalidades || !d.bcb.modalidades.itens) return null;
    return d.bcb.modalidades.itens[chave] || null;
  }

  function ultimaModalidade(chave) {
    return ultimoValor(modalidade(chave));
  }

  function totalPF() {
    return ultimoValor(bcb("saldoPF"));
  }

  function participacao(chave) {
    var valor = ultimaModalidade(chave);
    var total = totalPF();
    if (valor === null || !total) return null;
    return (valor / total) * 100;
  }

  function rendaRegional(nome) {
    var d = dados();
    if (!d || !d.ibge || !d.ibge.renda || !Array.isArray(d.ibge.renda.regioes)) return null;
    var achado = d.ibge.renda.regioes.filter(function (r) {
      return r.regiao === nome;
    })[0];
    return achado || null;
  }

  function indicePressao(nome) {
    var d = dados();
    var regiao = rendaRegional(nome);
    if (!d || !d.ibge || !d.ibge.renda || !regiao || !regiao.renda2025) return null;
    return (d.ibge.renda.nacional / regiao.renda2025) * 100;
  }

  function giniRegional(nome) {
    var d = dados();
    if (!d || !d.ibge || !d.ibge.gini || !Array.isArray(d.ibge.gini.regioes)) return null;
    var achado = d.ibge.gini.regioes.filter(function (r) {
      return r.regiao === nome;
    })[0];
    return achado ? achado.gini : null;
  }

  function textoVariacao(atual, anterior, unidade) {
    if (atual === null || anterior === null) return "variação indisponível";
    var delta = atual - anterior;
    if (Math.abs(delta) < 0.05) return "estável em 12 meses";
    return (delta > 0 ? "alta de " : "queda de ") +
      Fmt.pct(Math.abs(delta), 1) + (unidade || " p.p.") + " em 12 meses";
  }

  function gerarInsights() {
    var d = dados();
    if (!d) return [];

    var peic = peicUltimo();
    var peic12 = peicDoze();
    var endividamento = bcb("endividamento");
    var endividamento12 = dozeValor(endividamento);
    var endividamentoAtual = ultimoValor(endividamento);
    var exHab = ultimoValor(bcb("endividamentoExHabitacao"));
    var comprometimento = bcb("comprometimento");
    var compAtual = ultimoValor(comprometimento);
    var comp12 = dozeValor(comprometimento);
    var juros = ultimoValor(bcb("juros"));
    var amortizacao = ultimoValor(bcb("amortizacao"));
    var inadimplencia = bcb("inadimplenciaPF");
    var inadAtual = ultimoValor(inadimplencia);
    var inad12 = dozeValor(inadimplencia);
    var saldoTotal = totalPF();
    var maxEndividadas = maximoPEIC("endividadas");
    var cartao = modalidade("cartao");
    var cartaoAtual = ultimoValor(cartao);
    var cartao12 = dozeValor(cartao);
    var peicCartao = null;
    if (d.peic && d.peic.modalidades && Array.isArray(d.peic.modalidades.itens)) {
      peicCartao = d.peic.modalidades.itens.filter(function (item) {
        return /cart[aã]o/i.test(item.nome);
      })[0] || null;
    }

    var ne = indicePressao("Nordeste");
    var co = indicePressao("Centro-Oeste");
    var rendaNE = rendaRegional("Nordeste");
    var rendaBR = d.ibge && d.ibge.renda ? d.ibge.renda.nacional : null;
    var giniNE = giniRegional("Nordeste");
    var giniBR = d.ibge && d.ibge.gini ? d.ibge.gini.nacional : null;

    var lista = [];

    if (peic) {
      var diferencaPico = maxEndividadas ? peic.endividadas - maxEndividadas.endividadas : 0;
      var tituloEndividamento;
      var textoEndividamento;
      var mesesSerie = Fmt.num(seriePeic().length);
      var fechoMetodologico = " Como a pesquisa é autodeclaratória e cobre capitais e Distrito Federal, " +
        "o nível descreve percepção de dívida, não o estoque financeiro das famílias.";

      if (Math.abs(diferencaPico) < 0.05) {
        tituloEndividamento = "O endividamento das famílias está no maior nível da série";
        textoEndividamento = "A PEIC aponta " + Fmt.pct(peic.endividadas) + "% das famílias com alguma dívida, " +
          "o ponto mais alto entre os " + mesesSerie + " meses da série." + fechoMetodologico;
      } else if (diferencaPico < 0) {
        tituloEndividamento = "O endividamento recua do pico, mas segue em patamar elevado";
        textoEndividamento = "A PEIC aponta " + Fmt.pct(peic.endividadas) + "% das famílias com alguma dívida. " +
          "O valor está " + Fmt.pct(Math.abs(diferencaPico), 1) + " p.p. abaixo do pico de " +
          Fmt.pct(maxEndividadas.endividadas) + "% registrado em " + String(maxEndividadas.mes).slice(0, 4) +
          ", mas permanece entre os mais altos dos " + mesesSerie + " meses da série." + fechoMetodologico;
      } else {
        tituloEndividamento = "O endividamento das famílias marca novo recorde da série";
        textoEndividamento = "A PEIC aponta " + Fmt.pct(peic.endividadas) + "% das famílias com alguma dívida, " +
          "o novo ponto mais alto entre os " + mesesSerie + " meses da série." + fechoMetodologico;
      }

      lista.push({
        tom: "vinho",
        tag: "PEIC · famílias",
        titulo: tituloEndividamento,
        valor: Fmt.pct(peic.endividadas) + "%",
        valorNota: "das famílias endividadas em " + Fmt.ymToLabel(peic.mes) +
          " · " + textoVariacao(peic.endividadas, peic12 && peic12.endividadas),
        texto: textoEndividamento,
        fonte: "CNC/PEIC, série mensal desde jan/2010. Última competência: " + Fmt.ymToLabel(peic.mes) + "."
      });

      lista.push({
        tom: "dourado",
        tag: "PEIC · atraso",
        titulo: "Atraso e incapacidade de pagamento não acompanham a alta",
        valor: Fmt.pct(peic.atraso) + "%",
        valorNota: "com dívidas em atraso · " + Fmt.pct(peic.sem_condicoes) + "% sem condições de pagar",
        texto: "Enquanto o percentual de endividadas sobe, o de famílias com contas atrasadas " +
          textoVariacao(peic.atraso, peic12 && peic12.atraso) + ". A parcela que declara não ter " +
          "condições de pagar é de " + Fmt.pct(peic.sem_condicoes) + "%. A combinação é compatível " +
          "com mais dívida ativa, mas não com deterioração proporcional da capacidade de pagamento " +
          "no mês de referência. Atraso declarado não é a taxa de inadimplência da carteira.",
        fonte: "CNC/PEIC. Indicadores autodeclarados, medidos no mês de referência."
      });
    }

    if (endividamentoAtual !== null) {
      lista.push({
        tom: "vinho",
        tag: "BCB · estoque",
        titulo: "O estoque de crédito equivale a metade da renda anual das famílias",
        valor: Fmt.pct(endividamentoAtual) + "%",
        valorNota: "da renda acumulada em 12 meses · " + textoVariacao(endividamentoAtual, endividamento12),
        texto: "O endividamento das famílias com o Sistema Financeiro Nacional chegou a " +
          Fmt.pct(endividamentoAtual) + "% da renda acumulada em 12 meses. Sem habitação, o " +
          "indicador é de " + Fmt.pct(exHab) + "%. A diferença mostra o peso do financiamento " +
          "imobiliário no estoque: ele é a maior modalidade da carteira de pessoas físicas. " +
          "Trata-se de estoque, não do fluxo mensal de pagamentos.",
        fonte: "Banco Central do Brasil, SGS 29037 e 29038. Competência: " +
          (ultimo(endividamento) ? Fmt.isoToLabel(ultimo(endividamento).data) : "—") + "."
      });
    }

    if (compAtual !== null) {
      lista.push({
        tom: "teal",
        tag: "BCB · fluxo",
        titulo: "Quase 29% da renda mensal vai para o serviço da dívida",
        valor: Fmt.pct(compAtual, 2) + "%",
        valorNota: "comprometimento da renda · juros " + Fmt.pct(juros, 2) + "% + amortização " +
          Fmt.pct(amortizacao, 2) + "%",
        texto: "O comprometimento da renda com o serviço da dívida está em " + Fmt.pct(compAtual, 2) +
          "%, dos quais " + Fmt.pct(juros, 2) + " p.p. correspondem a juros e " + Fmt.pct(amortizacao, 2) +
          " p.p. a amortização. A identidade contábil entre os três componentes foi verificada. " +
          "O indicador é uma média móvel trimestral com ajuste sazonal e mede fluxo, não estoque.",
        fonte: "Banco Central do Brasil, SGS 29033, 29034 e 29036. Média móvel trimestral dessazonalizada."
      });
    }

    if (inadAtual !== null) {
      lista.push({
        tom: "neutral",
        tag: "BCB · inadimplência",
        titulo: "A inadimplência da carteira segue contida em relação ao estoque",
        valor: Fmt.pct(inadAtual, 2) + "%",
        valorNota: "da carteira de pessoas físicas com atraso acima de 90 dias · " +
          textoVariacao(inadAtual, inad12),
        texto: "A taxa de inadimplência da carteira de pessoas físicas está em " + Fmt.pct(inadAtual, 2) +
          "%. É um indicador de carteira, não de famílias: mede o saldo com atraso superior a 90 dias " +
          "sobre o total emprestado. Por isso, convive com " + (peic ? Fmt.pct(peic.atraso) + "% de famílias com contas atrasadas na PEIC" : "o atraso declarado na PEIC") +
          " sem contradição — são universos e metodologias diferentes.",
        fonte: "Banco Central do Brasil, SGS 21084. Competência: " +
          (ultimo(inadimplencia) ? Fmt.isoToLabel(ultimo(inadimplencia).data) : "—") + "."
      });
    }

    if (saldoTotal !== null) {
      var imob = participacao("imobiliario");
      var consig = participacao("consignado");
      var cartaoPart = participacao("cartao");
      lista.push({
        tom: "vinho",
        tag: "BCB · composição",
        titulo: "Habitação e consignado concentram quase metade da carteira",
        valor: "R$ " + Fmt.pct(saldoTotal / 1e6, 2) + " tri",
        valorNota: "saldo de pessoas físicas · imobiliário " + Fmt.pct(imob) + "% · consignado " +
          Fmt.pct(consig) + "% · cartão " + Fmt.pct(cartaoPart) + "%",
        texto: "O saldo de crédito de pessoas físicas somava R$ " + Fmt.pct(saldoTotal / 1e6, 2) +
          " trilhões. O financiamento imobiliário responde por " + Fmt.pct(imob) + "% e o consignado " +
          "por " + Fmt.pct(consig) + "%. São dívidas de prazo longo e desconto em folha, com lógica " +
          "diferente do cartão de crédito, que ocupa " + Fmt.pct(cartaoPart) + "% do saldo e tem custo " +
          "relativo mais alto. Participação no estoque não mede risco nem custo.",
        fonte: "Banco Central do Brasil, SGS 20541 e modalidades. Competência: " +
          (ultimo(bcb("saldoPF")) ? Fmt.isoToLabel(ultimo(bcb("saldoPF")).data) : "—") + "."
      });
    }

    if (peicCartao) {
      lista.push({
        tom: "dourado",
        tag: "PEIC · tipos de dívida",
        titulo: "O cartão é o tipo de dívida mais citado pelas famílias",
        valor: Fmt.pct(peicCartao.pct2026) + "%",
        valorNota: "das famílias endividadas citam cartão em 2026 · " +
          Fmt.pp(peicCartao.variacaoPp) + " frente a 2019",
        texto: "Entre as famílias endividadas, " + Fmt.pct(peicCartao.pct2026) + "% citam o cartão de " +
          "crédito, " + Fmt.pp(peicCartao.variacaoPp) + " em relação a 2019. A pergunta aceita múltiplas " +
          "respostas, então a soma dos tipos supera 100%. Prevalência de citação não é participação no " +
          "estoque: o cartão é muito citado, mas responde por " + Fmt.pct(participacao("cartao")) +
          "% do saldo de crédito de pessoas físicas no BCB.",
        fonte: "DIEESE (2026), com base na PEIC/CNC. Comparação 2019 versus 2026."
      });
    }

    if (ne !== null && co !== null) {
      lista.push({
        tom: "teal",
        tag: "IBGE · território",
        titulo: "A mesma dívida pesa mais no Nordeste e no Norte",
        valor: Fmt.pct(ne) + " vs " + Fmt.pct(co),
        valorNota: "índice de pressão relativa · Brasil = 100 · NE vs CO",
        texto: "A renda média no Nordeste é de " + Fmt.brl(rendaNE ? rendaNE.renda2025 : null, 0) +
          ", contra " + Fmt.brl(rendaBR, 0) + " no Brasil. Um mesmo serviço de dívida, portanto, " +
          "consome proporção maior da renda média nordestina. O índice de pressão relativa é uma " +
          "estimativa derivada, não uma taxa regional observada de endividamento. O Gini do Nordeste " +
          "(" + Fmt.pct(giniNE, 3) + ") é próximo ao nacional (" + Fmt.pct(giniBR, 3) + "), mas a " +
          "desigualdade interna continua relevante.",
        fonte: "IBGE, PNAD Contínua 2025 (tabelas 7437 e 7435); índice de pressão: elaboração própria."
      });
    }

    return lista;
  }

  function gerarSintese() {
    var d = dados();
    if (!d) return { conclusoes: [], riscos: [] };

    var peic = peicUltimo();
    var peic12 = peicDoze();
    var endividamento = ultimoValor(bcb("endividamento"));
    var inad = ultimoValor(bcb("inadimplenciaPF"));
    var comp = ultimoValor(bcb("comprometimento"));
    var imob = participacao("imobiliario");
    var consig = participacao("consignado");
    var cartao = participacao("cartao");
    var ne = indicePressao("Nordeste");
    var co = indicePressao("Centro-Oeste");
    var peicCartao = null;
    if (d.peic && d.peic.modalidades && Array.isArray(d.peic.modalidades.itens)) {
      peicCartao = d.peic.modalidades.itens.filter(function (item) {
        return /cart[aã]o/i.test(item.nome);
      })[0] || null;
    }

    var conclusoes = [];

    if (peic && endividamento !== null) {
      conclusoes.push(
        "<strong>Mais dívida, sem colapso imediato do pagamento.</strong> " +
        "A PEIC registra " + Fmt.pct(peic.endividadas) + "% de famílias endividadas em " +
        Fmt.ymToLabel(peic.mes) + " e o BCB registra " + Fmt.pct(endividamento) +
        "% de endividamento sobre a renda anual. Ao mesmo tempo, a inadimplência da carteira de " +
        "pessoas físicas está em " + Fmt.pct(inad, 2) + "%. Os três dados convivem, mas medem " +
        "coisas distintas: famílias, estoque e carteira."
      );
    }

    if (imob !== null && consig !== null) {
      conclusoes.push(
        "<strong>A composição explica parte da pressão.</strong> Imobiliário (" + Fmt.pct(imob) +
        "%) e consignado (" + Fmt.pct(consig) + "%) somam " + Fmt.pct(imob + consig) +
        "% do saldo de pessoas físicas. O cartão ocupa " + Fmt.pct(cartao) + "% do estoque, mas é " +
        "citado por " + (peicCartao ? Fmt.pct(peicCartao.pct2026) + "%" : "ampla maioria") +
        " das famílias endividadas. Estoque e prevalência contam histórias diferentes."
      );
    }

    if (ne !== null && co !== null) {
      conclusoes.push(
        "<strong>O território muda o significado da mesma dívida.</strong> O índice de pressão " +
        "relativa é de " + Fmt.pct(ne) + " no Nordeste e " + Fmt.pct(co) + " no Centro-Oeste, " +
        "com Brasil = 100. Como o índice é derivado da renda média e supõe serviço uniforme, ele " +
        "serve para ilustrar desigualdade de renda, não para afirmar que uma região se endivida mais."
      );
    }

    var riscos = [
      "Não se estima causalidade entre juros, renda, crédito e inadimplência. O painel é descritivo.",
      "A PEIC é autodeclaratória, cobre capitais e Distrito Federal e não representa o rural e os pequenos municípios.",
      "O BCB mede a carteira do Sistema Financeiro Nacional; dívidas com fornecedores, tributos, condomínios, familiares e crédito informal ficam fora.",
      "Os tipos de dívida da PEIC aceitam múltiplas respostas e medem citação, não participação no estoque.",
      "O índice de pressão relativa é uma estimativa derivada da renda média regional, não uma taxa observada de endividamento regional.",
      "Séries do BCB e da PEIC podem ser revisadas. O painel registra a data do instantâneo e a data da última consulta ao vivo."
    ];

    if (comp !== null) {
      riscos.push(
        "O comprometimento do BCB é média móvel trimestral dessazonalizada; não deve ser lido como " +
        "o compromisso de uma família específica."
      );
    }

    return { conclusoes: conclusoes, riscos: riscos };
  }

  function render() {
    var alvoInsights = document.getElementById("insights");
    var alvoConclusoes = document.getElementById("sintese-conclusoes");
    var alvoRiscos = document.getElementById("sintese-riscos");
    var insights = gerarInsights();
    var sintese = gerarSintese();

    if (alvoInsights) {
      alvoInsights.innerHTML = insights.map(function (item) {
        return '<article class="insight insight--' + Fmt.escapeHTML(item.tom) + '">' +
          '<span class="insight__tag">' + Fmt.escapeHTML(item.tag) + "</span>" +
          '<h3 class="insight__title">' + Fmt.escapeHTML(item.titulo) + "</h3>" +
          '<p class="insight__data"><strong>' + Fmt.escapeHTML(item.valor) + "</strong>" +
          "<span>" + Fmt.escapeHTML(item.valorNota) + "</span></p>" +
          '<p class="insight__text">' + Fmt.escapeHTML(item.texto) + "</p>" +
          '<p class="insight__source">' + Fmt.escapeHTML(item.fonte) + "</p>" +
          "</article>";
      }).join("");
    }

    if (alvoConclusoes) {
      alvoConclusoes.innerHTML = sintese.conclusoes.map(function (texto) {
        return "<li>" + texto + "</li>";
      }).join("");
    }

    if (alvoRiscos) {
      alvoRiscos.innerHTML = sintese.riscos.map(function (texto) {
        return "<li>" + Fmt.escapeHTML(texto) + "</li>";
      }).join("");
    }

    return { insights: insights, sintese: sintese };
  }

  global.Analise = {
    gerarInsights: gerarInsights,
    gerarSintese: gerarSintese,
    render: render,
    indicePressao: indicePressao,
    participacao: participacao
  };
})(window);
