/* =====================================================================
   api.js — atualização ao vivo das séries do Banco Central (SGS)
   Depende de: window.DADOS e window.Fmt.
   Expõe: window.API

   A API SGS devolve um array [{ data: "dd/MM/aaaa", valor: "12.34" }].
   O painel guarda um instantâneo local em dados.js para funcionar offline.
   A atualização ao vivo substitui apenas as séries do BCB; IBGE e CNC/PEIC
   continuam no instantâneo porque suas APIs não oferecem CORS ou não são
   públicas.
   ===================================================================== */
(function (global) {
  "use strict";

  var ENDPOINT = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.{codigo}/dados?formato=json";
  var TIMEOUT_MS = 20000;

  var SERIES_MACRO = [
    "endividamento",
    "endividamentoExHabitacao",
    "comprometimento",
    "comprometimentoExHabitacao",
    "juros",
    "amortizacao",
    "inadimplenciaPF",
    "saldoPF"
  ];

  var SERIES_MODALIDADES = [
    "cartao",
    "chequeEspecial",
    "creditoPessoal",
    "consignado",
    "veiculos",
    "imobiliario"
  ];

  function fetchComTimeout(url, timeout) {
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = null;

    var options = {
      method: "GET",
      mode: "cors",
      cache: "no-store",
      headers: { Accept: "application/json" }
    };

    if (controller) options.signal = controller.signal;

    var request = fetch(url, options).then(function (response) {
      if (!response.ok) {
        throw new Error("HTTP " + response.status + " em " + url);
      }
      return response.json();
    });

    var timeoutPromise = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error("Tempo esgotado ao consultar " + url));
      }, timeout || TIMEOUT_MS);
    });

    return Promise.race([request, timeoutPromise]).then(function (result) {
      clearTimeout(timer);
      return result;
    }).catch(function (error) {
      clearTimeout(timer);
      throw error;
    });
  }

  function parseBCBDate(value) {
    if (!value) return null;
    var text = String(value).trim();
    var br = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (br) return br[3] + "-" + br[2] + "-" + br[1];
    var iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return iso[1] + "-" + iso[2] + "-" + iso[3];
    return null;
  }

  /**
   * Normaliza, ordena e valida a resposta da API.
   * @param {Array} payload
   * @returns {Array<{data:string, valor:number}>}
   */
  function normalizarSerie(payload) {
    if (!Array.isArray(payload)) {
      throw new Error("Resposta da API não é uma lista.");
    }

    var vistos = {};
    var serie = [];

    payload.forEach(function (item) {
      if (!item) return;
      var data = parseBCBDate(item.data);
      var valor = Fmt.toNumber(item.valor);
      if (!data || valor === null || !isFinite(valor)) return;
      if (vistos[data]) return;
      vistos[data] = true;
      serie.push({ data: data, valor: valor });
    });

    serie.sort(function (a, b) {
      return a.data < b.data ? -1 : a.data > b.data ? 1 : 0;
    });

    if (!serie.length) {
      throw new Error("A série retornada está vazia.");
    }

    return serie;
  }

  function buscarSerie(codigo) {
    if (!codigo) return Promise.reject(new Error("Série sem código."));
    var url = ENDPOINT.replace("{codigo}", String(codigo));
    return fetchComTimeout(url)
      .then(normalizarSerie)
      .then(function (serie) {
        return { codigo: codigo, url: url, serie: serie };
      });
  }

  function pontosDaSerie(serie) {
    return Array.isArray(serie) ? serie.length : 0;
  }

  function ultimaData(serie) {
    if (!Array.isArray(serie) || !serie.length) return "";
    return serie[serie.length - 1].data;
  }

  /**
   * Recalcula o resíduo "Demais modalidades" a partir do saldo total.
   * Retorna a série do resíduo ou null quando faltam dados.
   */
  function recalcularDemais() {
    var bcb = global.DADOS && global.DADOS.bcb;
    if (!bcb || !bcb.modalidades || !bcb.saldoPF) return null;

    var itens = bcb.modalidades.itens;
    var total = bcb.saldoPF.serie || [];
    var mapas = {};

    SERIES_MODALIDADES.forEach(function (chave) {
      var item = itens[chave];
      mapas[chave] = {};
      if (item && Array.isArray(item.serie)) {
        item.serie.forEach(function (p) {
          mapas[chave][p.data] = p.valor;
        });
      }
    });

    var residual = [];
    total.forEach(function (p) {
      var soma = 0;
      var completo = true;
      SERIES_MODALIDADES.forEach(function (chave) {
        var v = mapas[chave][p.data];
        if (v === undefined || v === null) {
          completo = false;
        } else {
          soma += v;
        }
      });
      if (completo) {
        residual.push({ data: p.data, valor: Math.max(0, p.valor - soma) });
      }
    });

    if (!residual.length) return null;
    if (itens.demais) itens.demais.serie = residual;
    return residual;
  }

  /**
   * Atualiza todas as séries do BCB a partir da API SGS.
   * Resolve com um relatório; nunca rejeita por falha parcial.
   * @returns {Promise<{ok:boolean, atualizadas:number, falhas:Array, total:number, pontos:number, atualizadoEm:string}>}
   */
  function atualizarBCB() {
    var dados = global.DADOS;
    if (!dados || !dados.bcb) {
      return Promise.reject(new Error("Base local não carregada."));
    }

    if (typeof fetch !== "function") {
      return Promise.reject(new Error("Este navegador não oferece suporte a fetch."));
    }

    var tarefas = [];
    var mapa = {};

    SERIES_MACRO.forEach(function (chave) {
      var item = dados.bcb[chave];
      if (!item || !item.codigo) return;
      mapa[item.codigo] = { tipo: "macro", chave: chave, item: item };
      tarefas.push(buscarSerie(item.codigo));
    });

    SERIES_MODALIDADES.forEach(function (chave) {
      var item = dados.bcb.modalidades && dados.bcb.modalidades.itens[chave];
      if (!item || !item.codigo) return;
      mapa[item.codigo] = { tipo: "modalidade", chave: chave, item: item };
      tarefas.push(buscarSerie(item.codigo));
    });

    return Promise.allSettled(tarefas).then(function (resultados) {
      var falhas = [];
      var atualizadas = 0;
      var pontos = 0;

      resultados.forEach(function (resultado) {
        var alvo = null;

        if (resultado.status === "rejected") {
          falhas.push({ erro: resultado.reason && resultado.reason.message });
          return;
        }

        var dadosSerie = resultado.value;
        // Encontra o destino pelo código retornado.
        Object.keys(mapa).forEach(function (cod) {
          if (String(cod) === String(dadosSerie.codigo)) alvo = mapa[cod];
        });

        if (!alvo) {
          falhas.push({ codigo: dadosSerie.codigo, erro: "Série não mapeada no painel." });
          return;
        }

        var anterior = alvo.item.serie || [];
        var nova = dadosSerie.serie;

        // Só substitui quando a consulta trouxe uma série plausível e não
        // retrocedeu a última competência disponível.
        if (pontosDaSerie(nova) < 12 || ultimaData(nova) < ultimaData(anterior)) {
          falhas.push({
            codigo: dadosSerie.codigo,
            erro: "Série retornada menor que o instantâneo local; mantida a versão local."
          });
          return;
        }

        alvo.item.serie = nova;
        alvo.item.url = dadosSerie.url;
        alvo.item.atualizadoAoVivo = true;
        atualizadas += 1;
        pontos += nova.length;
      });

      recalcularDemais();

      var agora = new Date().toISOString();
      dados.meta.atualizadoEm = agora;
      dados.meta.ultimaConsultaBCB = agora;
      dados.meta.origemAtualizacao = "API SGS (BCB) + instantâneo local";

      return {
        ok: falhas.length === 0,
        atualizadas: atualizadas,
        total: tarefas.length,
        falhas: falhas,
        pontos: pontos,
        atualizadoEm: agora
      };
    });
  }

  global.API = {
    ENDPOINT: ENDPOINT,
    SERIES_MACRO: SERIES_MACRO,
    SERIES_MODALIDADES: SERIES_MODALIDADES,
    parseBCBDate: parseBCBDate,
    normalizarSerie: normalizarSerie,
    buscarSerie: buscarSerie,
    recalcularDemais: recalcularDemais,
    atualizarBCB: atualizarBCB
  };
})(window);
