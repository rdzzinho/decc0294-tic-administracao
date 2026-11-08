/* =====================================================================
   formatadores.js — funções puras de formatação e exportação
   Depende de: nada.
   Expõe: window.Fmt
   ===================================================================== */
(function (global) {
  "use strict";

  var MESES_CURTOS = [
    "jan", "fev", "mar", "abr", "mai", "jun",
    "jul", "ago", "set", "out", "nov", "dez"
  ];

  var MESES_LONGOS = [
    "janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"
  ];

  function toNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    var n = typeof value === "number" ? value : Number(String(value).replace(",", "."));
    return isFinite(n) ? n : null;
  }

  function num(value, decimals) {
    var n = toNumber(value);
    if (n === null) return "—";
    var d = decimals === undefined ? 0 : decimals;
    return n.toLocaleString("pt-BR", {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function pct(value, decimals) {
    var n = toNumber(value);
    if (n === null) return "—";
    var d = decimals === undefined ? 1 : decimals;
    return n.toLocaleString("pt-BR", {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function pctSign(value, decimals) {
    var n = toNumber(value);
    if (n === null) return "—";
    var d = decimals === undefined ? 1 : decimals;
    var sign = n > 0 ? "+" : "";
    return sign + pct(n, d);
  }

  function pp(value, decimals) {
    var n = toNumber(value);
    if (n === null) return "—";
    var d = decimals === undefined ? 1 : decimals;
    return (n > 0 ? "+" : "") + pct(n, d) + " p.p.";
  }

  function brl(value, decimals) {
    var n = toNumber(value);
    if (n === null) return "—";
    var d = decimals === undefined ? 2 : decimals;
    return n.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function brlCompact(value) {
    var n = toNumber(value);
    if (n === null) return "—";
    var abs = Math.abs(n);
    if (abs >= 1e12) return "R$ " + pct(n / 1e12, 2) + " tri";
    if (abs >= 1e9) return "R$ " + pct(n / 1e9, 1) + " bi";
    if (abs >= 1e6) return "R$ " + pct(n / 1e6, 1) + " mi";
    if (abs >= 1e3) return "R$ " + pct(n / 1e3, 1) + " mil";
    return brl(n, 0);
  }

  function millionsToBillions(value, decimals) {
    var n = toNumber(value);
    if (n === null) return "—";
    return pct(n / 1000, decimals === undefined ? 1 : decimals);
  }

  function monthShort(monthIndex) {
    return MESES_CURTOS[monthIndex] || "";
  }

  function monthLong(monthIndex) {
    return MESES_LONGOS[monthIndex] || "";
  }

  function ymToLabel(ym) {
    if (!ym) return "—";
    var parts = String(ym).split("-");
    var year = Number(parts[0]);
    var month = Number(parts[1]) - 1;
    if (!isFinite(year) || !isFinite(month)) return String(ym);
    return monthShort(month) + "/" + year;
  }

  function ymToLongLabel(ym) {
    if (!ym) return "—";
    var parts = String(ym).split("-");
    var year = Number(parts[0]);
    var month = Number(parts[1]) - 1;
    if (!isFinite(year) || !isFinite(month)) return String(ym);
    return monthLong(month) + " de " + year;
  }

  function isoToLabel(iso) {
    if (!iso) return "—";
    return ymToLabel(String(iso).slice(0, 7));
  }

  function isoToYear(iso) {
    return iso ? Number(String(iso).slice(0, 4)) : null;
  }

  function isoToYearMonth(iso) {
    return iso ? String(iso).slice(0, 7) : "";
  }

  function dateTimeLabel(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function dateOnlyLabel(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("pt-BR");
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  /**
   * Calcula a variação entre dois valores.
   * @returns {{absolute:number|null, relative:number|null, direction:string, className:string}}
   */
  function variation(current, previous) {
    var c = toNumber(current);
    var p = toNumber(previous);
    if (c === null || p === null) {
      return { absolute: null, relative: null, direction: "neutral", className: "badge--neutral" };
    }
    var absolute = c - p;
    var relative = p === 0 ? null : (c / p - 1) * 100;
    var direction = absolute > 0 ? "up" : absolute < 0 ? "down" : "neutral";
    return {
      absolute: absolute,
      relative: relative,
      direction: direction,
      className: direction === "up" ? "badge--up" : direction === "down" ? "badge--down" : "badge--neutral"
    };
  }

  /** Último ponto de uma série no formato {data,valor}. */
  function lastPoint(series) {
    if (!Array.isArray(series) || !series.length) return null;
    return series[series.length - 1];
  }

  /** Ponto de uma série mensal deslocado em N meses. */
  function pointMonthsAgo(series, months) {
    if (!Array.isArray(series) || series.length <= months) return null;
    return series[series.length - 1 - months];
  }

  /** Filtra série mensal {data,valor} por ano inicial e final. */
  function filterByYear(series, startYear, endYear) {
    if (!Array.isArray(series)) return [];
    return series.filter(function (p) {
      var y = isoToYear(p.data);
      return (startYear === null || y >= startYear) && (endYear === null || y <= endYear);
    });
  }

  function minMax(values) {
    var nums = values.map(toNumber).filter(function (v) { return v !== null; });
    if (!nums.length) return { min: null, max: null };
    return { min: Math.min.apply(null, nums), max: Math.max.apply(null, nums) };
  }

  function escapeHTML(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase();
  }

  function debounce(fn, delay) {
    var timer = null;
    return function () {
      var args = arguments;
      var ctx = this;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, delay || 200);
    };
  }

  function csvCell(value) {
    if (value === null || value === undefined) return "";
    if (typeof value === "number") {
      // Excel em português espera vírgula decimal.
      return String(value).replace(".", ",");
    }
    var text = String(value);
    if (/[;"\n\r]/.test(text)) {
      return '"' + text.replace(/"/g, '""') + '"';
    }
    return text;
  }

  /**
   * Gera CSV compatível com Excel pt-BR (separador ";" e BOM UTF-8).
   * @param {string[]} headers
   * @param {Array<Array<string|number>>} rows
   */
  function toCSV(headers, rows) {
    var lines = [];
    if (headers && headers.length) {
      lines.push(headers.map(csvCell).join(";"));
    }
    (rows || []).forEach(function (row) {
      lines.push(row.map(csvCell).join(";"));
    });
    return "\uFEFF" + lines.join("\r\n");
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function downloadCSV(filename, headers, rows) {
    download(filename, toCSV(headers, rows), "text/csv;charset=utf-8");
  }

  function downloadJSON(filename, data) {
    download(filename, JSON.stringify(data, null, 2), "application/json;charset=utf-8");
  }

  function seriesToRows(series, labelHeader) {
    return (series || []).map(function (p) {
      return [isoToLabel(p.data), p.valor];
    });
  }

  global.Fmt = {
    MESES_CURTOS: MESES_CURTOS,
    MESES_LONGOS: MESES_LONGOS,
    toNumber: toNumber,
    num: num,
    pct: pct,
    pctSign: pctSign,
    pp: pp,
    brl: brl,
    brlCompact: brlCompact,
    millionsToBillions: millionsToBillions,
    monthShort: monthShort,
    monthLong: monthLong,
    ymToLabel: ymToLabel,
    ymToLongLabel: ymToLongLabel,
    isoToLabel: isoToLabel,
    isoToYear: isoToYear,
    isoToYearMonth: isoToYearMonth,
    dateTimeLabel: dateTimeLabel,
    dateOnlyLabel: dateOnlyLabel,
    clamp: clamp,
    variation: variation,
    lastPoint: lastPoint,
    pointMonthsAgo: pointMonthsAgo,
    filterByYear: filterByYear,
    minMax: minMax,
    escapeHTML: escapeHTML,
    slugify: slugify,
    debounce: debounce,
    toCSV: toCSV,
    download: download,
    downloadCSV: downloadCSV,
    downloadJSON: downloadJSON,
    seriesToRows: seriesToRows
  };
})(window);
