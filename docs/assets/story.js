/* ============================================================
   Coffee-shop data-story — scrollytelling controller
   - fetches five static JSON views
   - builds five ECharts, driven by scroll steps
   - theme toggle (light/dark), progress bar, reduced-motion aware
   Brand: emphasis pattern (mute all, lift one to amber).
   ============================================================ */
(function () {
  "use strict";

  var REDUCE = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- token access ---------- */
  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function palette() {
    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      isDark: isDark,
      accent: isDark ? (cssVar("--accent-on-dark") || "#e09a50") : (cssVar("--accent") || "#c27c35"),
      steel: cssVar("--data-5") || "#6b7a8d",
      slate: cssVar("--data-1") || "#4a7fa5",
      // emphasis-neutral: strong (endpoints) recedes to background contrast; quiet recedes further
      strong: isDark ? "#e7e5e0" : (cssVar("--ink-900") || "#111827"),
      quiet: isDark ? "#3a4557" : (cssVar("--canvas-400") || "#b5b1a8"),
      success: cssVar("--success") || "#28a45a",
      error: cssVar("--error") || "#c03b3b",
      text: cssVar("--text-primary") || "#111827",
      textSec: cssVar("--text-secondary") || "#6e6a62",
      surface: cssVar("--surface-card") || "#f5f4f1",
      border: cssVar("--border-default") || "#d2cfc8"
    };
  }
  // Sequential ramp for the Q2 heatmap: light = parchment→ink; dark = ink→amber (intensity reads as warmth).
  var SEQ_LIGHT = ["#e7e5e0", "#c9c4ba", "#a08c72", "#6e5a3a", "#3a2e1c", "#111827"];
  var SEQ_DARK = ["#243044", "#3a4a3f", "#6b6236", "#9c7638", "#c4863c", "#e09a50"];
  function seqRamp(p) { return p.isDark ? SEQ_DARK : SEQ_LIGHT; }

  var TOOLTIP_BG = "#111827", TOOLTIP_FG = "#e7e5e0"; // tooltip always dark

  function money(n) {
    return "$" + Math.round(n).toLocaleString("en-US");
  }
  function baseGrid() { return { left: 8, right: 16, top: 24, bottom: 8, containLabel: true }; }
  function axisLabelStyle(p) {
    return { color: p.textSec, fontFamily: "'Barlow', sans-serif", fontSize: 11 };
  }
  function tooltipBase() {
    return {
      backgroundColor: TOOLTIP_BG, borderWidth: 0,
      textStyle: { color: TOOLTIP_FG, fontFamily: "'Barlow', sans-serif", fontSize: 12 },
      extraCssText: "border-radius:6px;padding:8px 12px;box-shadow:0 4px 16px rgba(0,0,0,.24);"
    };
  }
  // Entrance flag: when a chart first scrolls into view it "builds" (longer, staggered
   // per-element); ordinary step swaps are quicker. Reduced motion disables both.
  var _entrance = false;
  function anim() {
    if (REDUCE) return { animation: false };
    if (_entrance) return {
      animation: true, animationDuration: 850, animationEasing: "cubicOut",
      animationDelay: function (i) { return Math.min(i * 14, 600); },
      animationDurationUpdate: 500, animationEasingUpdate: "cubicOut"
    };
    return { animation: true, animationDuration: 500, animationEasing: "cubicOut" };
  }

  /* ---------- chart registry ---------- */
  var charts = {};   // id -> echarts instance
  var builders = {}; // id -> function(step) -> option
  var stepIdx = {};  // id -> current step
  var appeared = {}; // id -> has the chart built at least once

  function ensure(id) {
    if (!charts[id]) {
      var el = document.getElementById("chart-" + id);
      if (!el) return null;
      charts[id] = echarts.init(el, null, { renderer: "canvas" });
    }
    return charts[id];
  }
  function renderBeat(id, step, entrance) {
    if (!builders[id]) return;
    stepIdx[id] = step;
    var c = ensure(id);
    if (!c) return;
    _entrance = !!entrance;
    c.setOption(builders[id](step), { notMerge: true, lazyUpdate: true });
    _entrance = false;
  }
  // First activation of a beat builds with the entrance animation; later ones just swap.
  function activate(id, step) {
    var entrance = !appeared[id];
    appeared[id] = true;
    renderBeat(id, step, entrance);
  }
  function rerenderAll() {
    Object.keys(builders).forEach(function (id) { renderBeat(id, stepIdx[id] || 0, false); });
  }

  /* ============================================================
     Q1 — Revenue bridge (waterfall)
     ============================================================ */
  function buildQ1(rows) {
    var by = {};
    rows.forEach(function (r) {
      var m = by[r.month] || (by[r.month] = { t: 0, u: 0, rev: 0 });
      m.t += r.transactions; m.u += r.units_sold; m.rev += r.revenue;
    });
    var jan = by[1], jun = by[6];
    var tRatio = jun.t / jan.t;
    var qRatio = (jun.u / jun.t) / (jan.u / jan.t);
    var pRatio = (jun.rev / jun.u) / (jan.rev / jan.u);
    var afterT = jan.rev * tRatio;
    var afterQ = afterT * qRatio;
    var afterP = afterQ * pRatio; // ≈ jun.rev
    var dT = afterT - jan.rev, dQ = afterQ - afterT, dP = afterP - afterQ;

    var cats = ["January", "Transactions", "Basket size", "Avg price", "June"];
    // floating bar base (transparent) and visible value per category
    var base = [0, jan.rev, afterT, afterQ + dP, 0]; // price bar drops from afterQ to afterP(=base+val)
    var val = [jan.rev, dT, dQ, Math.abs(dP), afterP];
    var signs = ["end", "up", "up", "down", "end"];

    builders["q1"] = function (step) {
      var p = palette();
      function colorFor(i) {
        if (signs[i] === "end") return p.strong;
        if (i === 1) return step >= 1 ? p.accent : p.quiet;         // transactions
        if (i === 2) return step >= 2 ? p.success : p.quiet;        // basket
        if (i === 3) return step >= 2 ? p.error : p.quiet;          // price
        return p.quiet;
      }
      var valData = val.map(function (v, i) {
        return { value: v, itemStyle: { color: colorFor(i), borderRadius: 3 } };
      });
      return Object.assign({
        grid: { left: 8, right: 18, top: 28, bottom: 8, containLabel: true },
        tooltip: Object.assign({
          trigger: "axis", axisPointer: { type: "none" },
          formatter: function (a) {
            var i = a[0].dataIndex;
            if (signs[i] === "end") return cats[i] + "<br/><b>" + money(val[i]) + "</b>";
            var d = [dT, dQ, dP][i - 1];
            return cats[i] + " effect<br/><b>" + (d >= 0 ? "+" : "−") + money(Math.abs(d)) + "</b>";
          }
        }, tooltipBase()),
        xAxis: {
          type: "category", data: cats,
          axisLabel: Object.assign({ interval: 0, hideOverlap: true }, axisLabelStyle(p)),
          axisLine: { lineStyle: { color: p.border } }, axisTick: { show: false }
        },
        yAxis: {
          type: "value", axisLabel: Object.assign({ formatter: function (v) { return "$" + (v / 1000) + "K"; } }, axisLabelStyle(p)),
          splitLine: { lineStyle: { color: p.border, opacity: 0.5 } }
        },
        series: [
          { name: "base", type: "bar", stack: "t", itemStyle: { color: "transparent" }, emphasis: { disabled: true }, data: base, silent: true, barWidth: "58%" },
          {
            name: "value", type: "bar", stack: "t", data: valData, barWidth: "58%",
            label: {
              show: true, position: "top", color: p.textSec, fontSize: 11, fontFamily: "'Barlow', sans-serif",
              formatter: function (o) {
                var i = o.dataIndex;
                if (signs[i] === "end") return money(val[i]);
                var d = [dT, dQ, dP][i - 1];
                return (d >= 0 ? "+" : "−") + "$" + Math.round(Math.abs(d) / 1000) + "K";
              }
            }
          }
        ]
      }, anim());
    };  }

  /* ============================================================
     Q2 — Hour × weekday heatmap
     ============================================================ */
  function buildQ2(rows) {
    var days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    var hours = [];
    for (var h = 6; h <= 20; h++) hours.push(h);
    var maxRev = 0;
    var cells = rows.map(function (r) {
      if (r.revenue > maxRev) maxRev = r.revenue;
      return { x: r.hour - 6, y: r.weekday_iso - 1, hour: r.hour, rev: r.revenue };
    });

    builders["q2"] = function (step) {
      var p = palette();
      var data = cells.map(function (c) {
        var inMorning = c.hour >= 7 && c.hour <= 10;
        var item = [c.x, c.y, +c.rev.toFixed(0)];
        if (step >= 1) {
          item = {
            value: [c.x, c.y, +c.rev.toFixed(0)],
            itemStyle: {
              opacity: inMorning ? 1 : 0.28,
              borderColor: inMorning ? p.accent : "transparent",
              borderWidth: inMorning ? 1.2 : 0
            }
          };
        }
        return item;
      });
      return Object.assign({
        grid: { left: 8, right: 10, top: 10, bottom: 56, containLabel: true },
        tooltip: Object.assign({
          position: "top",
          formatter: function (o) {
            var v = o.value; var hr = hours[v[0]];
            return days[v[1]] + " · " + hr + ":00<br/><b>" + money(v[2]) + "</b>";
          }
        }, tooltipBase()),
        xAxis: {
          type: "category", data: hours.map(function (x) { return x; }),
          axisLabel: Object.assign({ interval: 1, formatter: function (v) { return v; } }, axisLabelStyle(p)),
          axisLine: { show: false }, axisTick: { show: false }, splitArea: { show: false },
          name: "Hour", nameLocation: "middle", nameGap: 28, nameTextStyle: axisLabelStyle(p)
        },
        yAxis: {
          type: "category", data: days, inverse: true,
          axisLabel: Object.assign({ formatter: function (v) { return v.slice(0, 3); } }, axisLabelStyle(p)),
          axisLine: { show: false }, axisTick: { show: false }, splitArea: { show: false }
        },
        visualMap: {
          min: 0, max: maxRev, calculable: false, show: false,
          inRange: { color: seqRamp(p) }
        },
        series: [{
          type: "heatmap", data: data, progressive: 0,
          itemStyle: { borderColor: p.surface, borderWidth: 1 },
          emphasis: { itemStyle: { borderColor: p.accent, borderWidth: 1.5 } }
        }]
      }, anim());
    };  }

  /* ============================================================
     Q3 — Store mix comparison → beans divergence
     ============================================================ */
  function buildQ3(rows) {
    var mix = rows.filter(function (r) { return r.metric_group === "category_mix"; });
    var stores = ["Astoria", "Lower Manhattan", "Hell's Kitchen"];
    // category order by total revenue share (desc)
    var totby = {};
    mix.forEach(function (r) { totby[r.dimension_key] = (totby[r.dimension_key] || 0) + r.revenue; });
    var cats = Object.keys(totby).sort(function (a, b) { return totby[b] - totby[a]; });
    function share(store, cat) {
      var r = mix.find(function (x) { return x.store_location === store && x.dimension_key === cat; });
      return r ? +r.revenue_share_pct.toFixed(1) : 0;
    }

    builders["q3"] = function (step) {
      var p = palette();
      var label = document.getElementById("q3-cardlabel");

      if (step >= 1) {
        // zoom: Coffee beans share by store, Hell's Kitchen amber
        if (label) label.textContent = "Take-home coffee beans · % of store revenue";
        var beans = stores.map(function (s) { return share(s, "Coffee beans"); });
        return Object.assign({
          grid: { left: 8, right: 40, top: 16, bottom: 24, containLabel: true },
          tooltip: Object.assign({ trigger: "axis", axisPointer: { type: "shadow" }, formatter: function (a) { return a[0].name + "<br/><b>" + a[0].value + "%</b> of revenue"; } }, tooltipBase()),
          xAxis: { type: "value", max: 9, axisLabel: Object.assign({ formatter: "{value}%" }, axisLabelStyle(p)), splitLine: { lineStyle: { color: p.border, opacity: 0.5 } } },
          yAxis: { type: "category", data: stores, inverse: true, axisLabel: axisLabelStyle(p), axisLine: { lineStyle: { color: p.border } }, axisTick: { show: false } },
          series: [{
            type: "bar", data: stores.map(function (s, i) {
              return { value: beans[i], itemStyle: { color: s === "Hell's Kitchen" ? p.accent : p.steel, borderRadius: [0, 4, 4, 0] } };
            }),
            barWidth: "52%",
            label: { show: true, position: "right", color: p.textSec, fontSize: 12, fontFamily: "'Barlow', sans-serif", formatter: "{@[0]}%" }
          }]
        }, anim());
      }

      // full mix, three stores muted (near-identical)
      if (label) label.textContent = "Revenue mix by category (% of store)";
      var tones = p.isDark ? ["#3a4557", "#525d70", "#6b7a8d"] : ["#b5b1a8", "#96928a", "#6b7a8d"];
      return Object.assign({
        legend: { data: stores, bottom: 0, textStyle: axisLabelStyle(p), itemWidth: 12, itemHeight: 12 },
        grid: { left: 8, right: 16, top: 12, bottom: 40, containLabel: true },
        tooltip: Object.assign({ trigger: "axis", axisPointer: { type: "shadow" } }, tooltipBase()),
        xAxis: { type: "value", axisLabel: Object.assign({ formatter: "{value}%" }, axisLabelStyle(p)), splitLine: { lineStyle: { color: p.border, opacity: 0.5 } } },
        yAxis: { type: "category", data: cats, inverse: true, axisLabel: axisLabelStyle(p), axisLine: { lineStyle: { color: p.border } }, axisTick: { show: false } },
        series: stores.map(function (s, i) {
          return { name: s, type: "bar", data: cats.map(function (c) { return share(s, c); }), itemStyle: { color: tones[i], borderRadius: [0, 2, 2, 0] }, barMaxWidth: 14 };
        })
      }, anim());
    };  }

  /* ============================================================
     Q4 — Pareto → volume × price quadrant
     ============================================================ */
  function buildQ4(rows) {
    var sorted = rows.slice().sort(function (a, b) { return a.revenue_rank - b.revenue_rank; });
    var ranks = sorted.map(function (r) { return r.revenue_rank; });
    var revs = sorted.map(function (r) { return +r.revenue.toFixed(0); });
    var cum = sorted.map(function (r) { return +r.cumulative_revenue_pct.toFixed(1); });
    // first rank crossing 80%
    var cross = 43;
    for (var i = 0; i < sorted.length; i++) { if (sorted[i].cumulative_revenue_pct >= 80) { cross = sorted[i].revenue_rank; break; } }

    builders["q4"] = function (step) {
      var p = palette();
      var label = document.getElementById("q4-cardlabel");

      if (step >= 1) {
        // quadrant scatter: units (log x) vs avg price (y)
        if (label) label.textContent = "Volume × price · each dot is a product";
        var pts = rows.map(function (r) {
          var hi = r.volume_quadrant === "High volume" && r.price_quadrant === "High price";
          var margin = r.price_quadrant === "High price";
          return {
            value: [r.units_sold, +r.avg_price.toFixed(2), r.revenue],
            name: r.product_type,
            itemStyle: { color: hi ? p.accent : (margin ? p.slate : p.steel), opacity: 0.72 }
          };
        });
        return Object.assign({
          grid: { left: 8, right: 18, top: 18, bottom: 44, containLabel: true },
          tooltip: Object.assign({
            formatter: function (o) { return o.data.name + "<br/>" + o.value[0].toLocaleString() + " units · $" + o.value[1] + " avg<br/><b>" + money(o.value[2]) + "</b>"; }
          }, tooltipBase()),
          xAxis: {
            type: "log", name: "Units sold (log)", nameLocation: "middle", nameGap: 30, nameTextStyle: axisLabelStyle(p),
            axisLabel: Object.assign({ formatter: function (v) { return v >= 1000 ? (v / 1000) + "k" : v; } }, axisLabelStyle(p)),
            splitLine: { lineStyle: { color: p.border, opacity: 0.4 } }, axisLine: { lineStyle: { color: p.border } }
          },
          yAxis: {
            type: "value",
            axisLabel: Object.assign({ formatter: "${value}" }, axisLabelStyle(p)),
            splitLine: { lineStyle: { color: p.border, opacity: 0.4 } }
          },
          series: [{
            type: "scatter", data: pts,
            symbolSize: function (v) { return Math.max(7, Math.min(30, Math.sqrt(v[2]) / 12)); }
          }]
        }, anim());
      }

      // Pareto
      if (label) label.textContent = "Cumulative revenue by product rank";
      var barData = revs.map(function (v, idx) {
        return { value: v, itemStyle: { color: ranks[idx] <= cross ? p.steel : p.quiet } };
      });
      return Object.assign({
        grid: { left: 8, right: 48, top: 24, bottom: 40, containLabel: true },
        tooltip: Object.assign({
          trigger: "axis", axisPointer: { type: "cross", label: { show: false } },
          formatter: function (a) {
            var idx = a[0].dataIndex;
            return "Rank " + ranks[idx] + " · " + sorted[idx].product_type + "<br/>" + money(revs[idx]) + " · cum " + cum[idx] + "%";
          }
        }, tooltipBase()),
        xAxis: {
          type: "category", data: ranks, name: "Product rank (by revenue)", nameLocation: "middle", nameGap: 28, nameTextStyle: axisLabelStyle(p),
          axisLabel: Object.assign({ interval: 9 }, axisLabelStyle(p)), axisTick: { show: false }, axisLine: { lineStyle: { color: p.border } }
        },
        yAxis: [
          { type: "value", axisLabel: Object.assign({ formatter: function (v) { return "$" + (v / 1000) + "K"; } }, axisLabelStyle(p)), splitLine: { lineStyle: { color: p.border, opacity: 0.4 } } },
          { type: "value", max: 100, position: "right", axisLabel: Object.assign({ formatter: "{value}%" }, axisLabelStyle(p)), splitLine: { show: false } }
        ],
        series: [
          { name: "Revenue", type: "bar", data: barData, barWidth: "62%" },
          {
            name: "Cumulative", type: "line", yAxisIndex: 1, data: cum, smooth: true, symbol: "none",
            lineStyle: { color: p.accent, width: 2.5 },
            markLine: {
              silent: true, symbol: "none",
              lineStyle: { color: p.accent, type: "dashed", width: 1.2 },
              label: { position: "middle", color: p.accent, fontSize: 11, fontFamily: "'Barlow', sans-serif", backgroundColor: p.surface, padding: [2, 4], formatter: "80% of revenue · rank " + cross },
              data: [{ yAxis: 80 }]
            }
          }
        ]
      }, anim());
    };  }

  /* ============================================================
     Q5 — Bakery attach: baseline vs morning coffee
     ============================================================ */
  function buildQ5(rows) {
    var base = rows.find(function (r) { return r.segment === "baseline_other"; });
    var morn = rows.find(function (r) { return r.segment === "morning_coffee"; });
    var baseRate = +base.attach_rate_pct.toFixed(1);
    var mornRate = +morn.attach_rate_pct.toFixed(1);

    builders["q5"] = function (step) {
      var p = palette();
      var data = [
        { value: baseRate, itemStyle: { color: p.steel, borderRadius: [4, 4, 0, 0] } },
        { value: mornRate, itemStyle: { color: step >= 1 ? p.accent : p.quiet, borderRadius: [4, 4, 0, 0] } }
      ];
      return Object.assign({
        grid: { left: 8, right: 16, top: 28, bottom: 24, containLabel: true },
        tooltip: Object.assign({ trigger: "axis", axisPointer: { type: "shadow" }, formatter: function (a) { return a[0].name + "<br/><b>" + a[0].value + "%</b> include bakery"; } }, tooltipBase()),
        xAxis: {
          type: "category", data: ["Baseline tickets", "Morning coffee"],
          axisLabel: axisLabelStyle(p), axisTick: { show: false }, axisLine: { lineStyle: { color: p.border } }
        },
        yAxis: {
          type: "value", max: 100, axisLabel: Object.assign({ formatter: "{value}%" }, axisLabelStyle(p)),
          splitLine: { lineStyle: { color: p.border, opacity: 0.5 } }
        },
        series: [{
          type: "bar", data: data, barWidth: "46%",
          label: { show: true, position: "top", color: p.text, fontSize: 15, fontWeight: 200, fontFamily: "'Barlow', sans-serif", formatter: "{@[0]}%" },
          markLine: step >= 1 ? {
            silent: true, symbol: "none",
            lineStyle: { color: p.textSec, type: "dashed", width: 1 },
            label: { color: p.textSec, fontSize: 11, fontFamily: "'Barlow', sans-serif", formatter: "baseline " + baseRate + "%", position: "insideEndTop" },
            data: [{ yAxis: baseRate }]
          } : { data: [] }
        }]
      }, anim());
    };  }

  /* ============================================================
     Data load + wiring
     ============================================================ */
  var SPECS = [
    { file: "growth_decomposition.json", fn: buildQ1 },
    { file: "hourly_heatmap.json", fn: buildQ2 },
    { file: "store_profile.json", fn: buildQ3 },
    { file: "product_portfolio.json", fn: buildQ4 },
    { file: "basket_proxy.json", fn: buildQ5 }
  ];

  function load() {
    Promise.all(SPECS.map(function (s) {
      return fetch("./data/" + s.file).then(function (r) {
        if (!r.ok) throw new Error(s.file + " " + r.status);
        return r.json();
      });
    })).then(function (all) {
      all.forEach(function (data, i) {
        try { SPECS[i].fn(data); } catch (e) { console.error("build failed:", SPECS[i].file, e); }
      });
      document.body.classList.add("data-ready");
      // charts initialised while hidden report 0 size — size them now
      Object.keys(charts).forEach(function (id) { charts[id].resize(); });
      wireSteps();
    }).catch(function (err) {
      console.error("Data load failed — showing accessible fallbacks.", err);
      // leave .fallback tables visible (no data-ready class)
    });
  }

  function wireSteps() {
    var beats = ["q1", "q2", "q3", "q4", "q5"];
    var supportsIO = "IntersectionObserver" in window;

    // Reduced motion or no IntersectionObserver: build every chart now (instant, no
    // scroll choreography) so nothing is ever gated behind a transition that won't fire.
    if (REDUCE || !supportsIO) {
      beats.forEach(function (id) { activate(id, 0); });
    }

    // First-appearance build: each chart constructs itself (staggered) as it scrolls in.
    if (supportsIO) {
      var appearIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var id = e.target.id.replace("chart-", "");
          if (!appeared[id]) activate(id, stepIdx[id] || 0);
          appearIO.unobserve(e.target);
        });
      }, { threshold: 0.28 });
      beats.forEach(function (id) {
        var el = document.getElementById("chart-" + id);
        if (el) appearIO.observe(el);
      });
    }

    // Step advance: swap to the active step's state as each step reaches viewport center.
    var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));
    var stepIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        steps.forEach(function (s) { if (s.dataset.beat === el.dataset.beat) s.classList.remove("is-active"); });
        el.classList.add("is-active");
        activate(el.dataset.beat, +el.dataset.step);
      });
    }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
    steps.forEach(function (s) { stepIO.observe(s); });
  }

  /* ---------- hero count-up ---------- */
  function runCounters() {
    var els = Array.prototype.slice.call(document.querySelectorAll(".count"));
    els.forEach(function (el, i) {
      var to = parseFloat(el.getAttribute("data-to")) || 0;
      var prefix = el.getAttribute("data-prefix") || "";
      var group = el.getAttribute("data-group") === "true";
      function fmt(v) { v = Math.round(v); return prefix + (group ? v.toLocaleString("en-US") : String(v)); }
      if (REDUCE) { el.textContent = fmt(to); return; }
      var dur = 1500, delay = i * 120, startTs = null;
      el.textContent = fmt(0);
      function tick(ts) {
        if (startTs === null) startTs = ts;
        var t = ts - startTs - delay;
        if (t < 0) { requestAnimationFrame(tick); return; }
        var prog = Math.min(t / dur, 1);
        var eased = 1 - Math.pow(1 - prog, 4); // ease-out-quart
        el.textContent = fmt(to * eased);
        if (prog < 1) requestAnimationFrame(tick);
        else el.textContent = fmt(to);
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- theme toggle ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var isDark = theme === "dark";
    var btn = document.getElementById("themeToggle");
    var label = document.getElementById("toggleLabel");
    var icon = document.getElementById("toggleIcon");
    if (btn) btn.setAttribute("aria-pressed", String(isDark));
    if (label) label.textContent = isDark ? "Light" : "Dark";
    if (icon) {
      icon.innerHTML = isDark
        ? '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path>'
        : '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path>';
    }
    // re-theme charts with the new token values
    rerenderAll();
  }
  function initTheme() {
    var stored = null;
    try { stored = localStorage.getItem("cs-theme"); } catch (e) {}
    var initial = stored || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    applyTheme(initial);
    var btn = document.getElementById("themeToggle");
    if (btn) btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem("cs-theme", next); } catch (e) {}
      applyTheme(next);
    });
  }

  /* ---------- progress bar + nav stuck ---------- */
  function initScrollUI() {
    var bar = document.getElementById("progress");
    var nav = document.getElementById("nav");
    var ticking = false;
    function update() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      if (bar) bar.style.width = pct.toFixed(2) + "%";
      if (nav) nav.classList.toggle("is-stuck", h.scrollTop > 8);
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- resize ---------- */
  var rz;
  window.addEventListener("resize", function () {
    clearTimeout(rz);
    rz = setTimeout(function () { Object.keys(charts).forEach(function (id) { charts[id].resize(); }); }, 150);
  });

  function start() {
    initTheme();
    initScrollUI();
    runCounters();
    if (typeof echarts === "undefined") { console.error("ECharts failed to load."); return; }
    load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
