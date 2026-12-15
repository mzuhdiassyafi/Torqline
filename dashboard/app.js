/* Torqline dashboard — concept app. Hash routes:
   #overview · #repairs · #repair/<ID>[/record|timeline|capture|spec] · #technicians · #knowledge */
{
  const { NOW, OPEN, stores, technicians, concerns, repairs } = window.TQ;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const view = $("#view");

  /* ---------- Helpers ---------- */
  const techById = Object.fromEntries(technicians.map((t) => [t.id, t]));
  const concernByKey = Object.fromEntries(concerns.map((c) => [c.key, c]));
  const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;
  const dur = (m) => { m = Math.round(m); const h = Math.floor(m / 60); return h ? `${h}h ${String(m % 60).padStart(2, "0")}m` : `${m}m`; };
  const pct = (n, d) => (d ? (n / d) * 100 : 0);
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const quantile = (arr, q) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

  const ICON = {
    overview: '<path d="M3 3h6v8H3zM11 3h6v5h-6zM11 10h6v7h-6zM3 13h6v4H3z"/>',
    repairs: '<path d="M12.5 3.5a3.5 3.5 0 0 0-4.3 4.3L3 13l4 4 5.2-5.2a3.5 3.5 0 0 0 4.3-4.3l-2 2-3-3z"/>',
    technicians: '<circle cx="8" cy="7" r="3"/><path d="M2.5 17c.7-2.9 2.9-4.5 5.5-4.5s4.8 1.6 5.5 4.5M13.5 4.5a3 3 0 0 1 0 5.5M15.5 12.8c1 .7 1.7 2 2 3.7"/>',
    knowledge: '<path d="M3 4.5C5 3.5 7.5 3.5 10 5c2.5-1.5 5-1.5 7-.5v11c-2-1-4.5-1-7 .5-2.5-1.5-5-1.5-7-.5z"/><path d="M10 5v11"/>',
    sun: '<circle cx="10" cy="10" r="3.5"/><path d="M10 2.5v1.5M10 16v1.5M2.5 10H4M16 10h1.5M4.7 4.7l1 1M14.3 14.3l1 1M4.7 15.3l1-1M14.3 5.7l1-1"/>',
    moon: '<path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5z"/>',
    check: '<path d="m5 10.5 3 3 7-7"/>',
    x: '<path d="m6 6 8 8M14 6l-8 8"/>',
    chevron: '<path d="m8 5 5 5-5 5"/>',
    car: '<path d="M3.5 13.5V10l1.8-4h9.4l1.8 4v3.5"/><path d="M3.5 13.5h13M5 16v-2.5M15 16v-2.5"/><circle cx="6.5" cy="11.5" r=".8"/><circle cx="13.5" cy="11.5" r=".8"/>',
    user: '<circle cx="10" cy="7" r="3"/><path d="M4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5"/>',
    clock: '<circle cx="10" cy="10" r="6.5"/><path d="M10 6.5V10l2.5 1.5"/>',
    bay: '<path d="M3 16V7l7-3.5L17 7v9"/><path d="M6.5 16v-5h7v5"/>',
    search: '<circle cx="9" cy="9" r="5.5"/><path d="m13.5 13.5 3 3"/>',
    empty: '<path d="M4 6h12l-1 10H5z"/><path d="M7.5 6V4.5h5V6M8.5 10h3"/>',
  };
  const icon = (name, cls = "i") => `<svg class="${cls}" viewBox="0 0 20 20" aria-hidden="true">${ICON[name]}</svg>`;

  const STATUS = {
    verified: { label: "Verified", cls: "ok", color: "var(--s-verified)" },
    review: { label: "In review", cls: "warn", color: "var(--s-review)" },
    capturing: { label: "Capturing", cls: "live", color: "var(--s-capturing)" },
    flagged: { label: "Spec mismatch", cls: "bad", color: "var(--s-flagged)" },
  };
  const badge = (status) => { const s = STATUS[status]; return `<span class="badge badge--${s.cls}">${s.cls === "ok" ? icon("check") : ""}${s.label}</span>`; };
  const techCell = (t) => `<span class="cell-tech"><span class="avatar" aria-hidden="true">${esc(t.initials)}</span>${esc(t.name)}</span>`;
  const bayLabel = (n) => `Bay ${String(n).padStart(2, "0")}`;
  const elapsed = (r) => (r.status === "capturing" ? NOW - r.start : r.bayMin);

  /* ---------- Derived numbers ---------- */
  const done = repairs.filter((r) => r.status !== "capturing");
  const reviewQueue = repairs.filter((r) => r.status === "review" || r.status === "flagged")
    .map((r) => ({ ...r, waiting: NOW - (r.start + r.bayMin) }))
    .sort((a, b) => (a.status === "flagged") - (b.status === "flagged") || b.waiting - a.waiting)
    .sort((a, b) => (b.status === "flagged") - (a.status === "flagged"));
  const firstTimeFix = pct(done.filter((r) => r.specMatch).length, done.length);
  const avgDiag = avg(done.map((r) => r.diagMin));

  /* ---------- Tooltip ---------- */
  const tipBox = $("[data-tip-box]");
  const showTip = (el, x, y) => {
    tipBox.textContent = el.getAttribute("data-tip-text");
    tipBox.hidden = false;
    const w = tipBox.offsetWidth, h = tipBox.offsetHeight;
    tipBox.style.left = `${Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2))}px`;
    tipBox.style.top = `${Math.max(8, y - h - 10)}px`;
  };
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest && e.target.closest("[data-tip-text]");
    if (el) showTip(el, e.clientX, e.clientY); else tipBox.hidden = true;
  });
  document.addEventListener("focusin", (e) => {
    const el = e.target.closest && e.target.closest("[data-tip-text]");
    if (el) { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top); } else tipBox.hidden = true;
  });
  document.addEventListener("scroll", () => { tipBox.hidden = true; }, { passive: true, capture: true });

  /* ---------- Shell: rail, store select, theme ---------- */
  const NAV = [
    { id: "overview", label: "Overview" },
    { id: "repairs", label: "Repairs", count: reviewQueue.length },
    { id: "technicians", label: "Technicians" },
    { id: "knowledge", label: "Knowledge" },
  ];
  $("[data-rail]").innerHTML = NAV.map((n) => `<a href="#${n.id}" data-nav="${n.id}" data-tip="${n.label}" aria-label="${n.label}${n.count ? `, ${n.count} need review` : ""}">${icon(n.id)}${n.count ? `<span class="count" aria-hidden="true">${n.count}</span>` : ""}</a>`).join("");
  $("[data-store]").innerHTML = stores.map((s, i) => `<option value="${s.id}" ${i ? "disabled" : ""}>${esc(s.name)} · ${esc(s.sub)}</option>`).join("");

  const themeBtn = $("[data-theme-toggle]");
  const paintTheme = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    themeBtn.innerHTML = icon(dark ? "sun" : "moon");
    themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    themeBtn.setAttribute("data-tip", dark ? "Light mode" : "Dark mode");
  };
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("tq-theme", next); } catch (e) { /* storage unavailable */ }
    paintTheme();
  });
  paintTheme();

  const crumbs = (parts, status) => {
    $("[data-crumbs]").innerHTML = parts.map((p, i) => (i < parts.length - 1
      ? `<a href="${p.href}">${esc(p.label)}</a><svg class="i sep" viewBox="0 0 20 20" aria-hidden="true">${ICON.chevron}</svg>`
      : `<span class="here" aria-current="page">${esc(p.label)}</span>`)).join("") + (status || "");
  };
  const tabs = (items, current) => {
    const el = $("[data-tabs]");
    if (!items) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    el.innerHTML = items.map((t) => `<a href="${t.href}" ${t.id === current ? 'aria-current="page"' : ""}>${esc(t.label)}</a>`).join("");
  };

  /* ---------- Charts ---------- */
  const observers = [];
  const onResize = (el, draw) => { const ro = new ResizeObserver(() => draw()); ro.observe(el); observers.push(ro); };

  // Repairs heatmap: x = time of day the repair started, y = time in bay. Red cells hold a spec mismatch.
  const drawHeatmap = (host) => {
    const W = Math.max(280, host.clientWidth), H = 150, L = 52, B = 22, T = 6;
    const xStep = 10, cols = Math.ceil((NOW - OPEN) / xStep);
    const yMax = 240, rows = 12, yStep = yMax / rows;
    const cw = (W - L) / cols, ch = (H - B - T) / rows;
    const grid = {};
    done.forEach((r) => {
      const cx = Math.floor((r.start - OPEN) / xStep), cy = Math.min(rows - 1, Math.floor(r.bayMin / yStep));
      const k = `${cx}:${cy}`; (grid[k] ||= { n: 0, bad: 0 }); grid[k].n++; if (r.status === "flagged") grid[k].bad++;
    });
    const max = Math.max(...Object.values(grid).map((g) => g.n));
    let cells = "";
    for (const [k, g] of Object.entries(grid)) {
      const [cx, cy] = k.split(":").map(Number);
      const level = g.bad ? null : Math.min(4, Math.ceil((g.n / max) * 4));
      const fill = g.bad ? "var(--s-flagged)" : `var(--cell-${level})`;
      const from = OPEN + cx * xStep;
      const tip = `${clock(from)}–${clock(from + xStep)} · ${dur(cy * yStep)}–${dur((cy + 1) * yStep)} in bay · ${g.n} repair${g.n > 1 ? "s" : ""}${g.bad ? `, ${g.bad} spec mismatch` : ""}`;
      cells += `<rect x="${(L + cx * cw + 0.75).toFixed(1)}" y="${(T + (rows - 1 - cy) * ch + 0.75).toFixed(1)}" width="${Math.max(1, cw - 1.5).toFixed(1)}" height="${(ch - 1.5).toFixed(1)}" rx="1.5" fill="${fill}" data-tip-text="${tip}"></rect>`;
    }
    let axes = "";
    [0, 3, 6, 9, 12].forEach((i) => { const y = T + (rows - i) * ch; axes += `<line class="gridline" x1="${L}" x2="${W}" y1="${y}" y2="${y}"/><text x="${L - 8}" y="${y + 3}" text-anchor="end">${dur(i * yStep)}</text>`; });
    for (let h = 8; h * 60 < NOW; h++) { const x = L + ((h * 60 - OPEN) / xStep) * cw; axes += `<text x="${x}" y="${H - 4}" text-anchor="middle">${clock(h * 60)}</text>`; }
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Heatmap of ${done.length} finished repairs by start time and time in bay. ${done.filter((r) => r.status === "flagged").length} had a spec mismatch.">${axes}${cells}</svg>`;
  };

  // Repairs started per 15 minutes, stacked by current status.
  const drawStacked = (host) => {
    const W = Math.max(280, host.clientWidth), H = 140, L = 32, B = 22, T = 8, step = 15;
    const n = Math.ceil((NOW - OPEN) / step);
    const order = ["verified", "review", "capturing", "flagged"];
    const buckets = Array.from({ length: n }, () => ({ verified: 0, review: 0, capturing: 0, flagged: 0, total: 0 }));
    repairs.forEach((r) => { const b = buckets[Math.min(n - 1, Math.floor((r.start - OPEN) / step))]; b[r.status]++; b.total++; });
    const max = Math.max(4, Math.ceil(Math.max(...buckets.map((b) => b.total)) / 2) * 2);
    const bw = (W - L) / n, gap = Math.min(4, bw * 0.25);
    let bars = "", axes = "";
    [0, max / 2, max].forEach((v) => { const y = T + (H - B - T) * (1 - v / max); axes += `<line class="gridline" x1="${L}" x2="${W}" y1="${y}" y2="${y}"/><text x="${L - 8}" y="${y + 3}" text-anchor="end">${v}</text>`; });
    buckets.forEach((b, i) => {
      let y = H - B;
      const parts = order.filter((s) => b[s]).map((s) => `${b[s]} ${STATUS[s].label.toLowerCase()}`).join(", ");
      const tip = `${clock(OPEN + i * step)} · ${b.total} repair${b.total === 1 ? "" : "s"} started${parts ? ` (${parts})` : ""}`;
      order.forEach((s) => {
        if (!b[s]) return;
        const h = (H - B - T) * (b[s] / max);
        y -= h;
        bars += `<rect x="${(L + i * bw + gap / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw - gap).toFixed(1)}" height="${Math.max(1, h - 1).toFixed(1)}" rx="1.5" fill="${STATUS[s].color}" data-tip-text="${tip}"></rect>`;
      });
    });
    for (let h = 8; h * 60 < NOW; h++) { const x = L + ((h * 60 - OPEN) / step) * bw; axes += `<text x="${x}" y="${H - 4}" text-anchor="middle">${clock(h * 60)}</text>`; }
    axes += `<line class="axis" x1="${L}" x2="${W}" y1="${H - B}" y2="${H - B}"/>`;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Stacked bars of repairs started every 15 minutes from 07:00 to ${clock(NOW)}, split by status.">${axes}${bars}</svg>`;
  };

  /* ---------- Pages ---------- */
  const kpiCard = (label, value, delta, extra = "") => `<div class="card kpi"><p class="kpi__label">${label}${extra}</p><p class="kpi__value">${value}</p><p class="kpi__delta">${delta}</p></div>`;

  const pageOverview = () => {
    crumbs([{ label: "Stores", href: "#overview" }, { label: "Northgate Auto · Store 04" }],
      ` <span class="badge badge--solid-warn" title="Repairs are waiting for review and some failed a spec check">Needs attention</span>`);
    tabs(null);
    const live = repairs.filter((r) => r.status === "capturing");
    const flagged = done.filter((r) => r.status === "flagged").length;
    const oldest = reviewQueue.filter((r) => r.status === "review").reduce((m, r) => Math.max(m, r.waiting), 0);
    const byConcern = concerns.map((c) => ({ c, v: avg(done.filter((r) => r.concern === c.key).map((r) => r.diagMin)), n: done.filter((r) => r.concern === c.key).length }))
      .filter((x) => x.n).sort((a, b) => b.v - a.v);
    const maxC = byConcern[0].v;
    const bays = Array.from({ length: 8 }, (_, i) => live.find((r) => r.bayNo === i + 1));
    const p90 = quantile(done.map((r) => r.bayMin), 0.9), mx = Math.max(...done.map((r) => r.bayMin));

    view.innerHTML = `
      <div class="head">
        <div><h1>Service overview</h1><p>Today, 07:00 to ${clock(NOW)} · 8 bays · sample data</p></div>
        <div class="head__actions"><a class="btn" href="#repairs">View all repairs</a><a class="btn btn--primary" href="#repairs" data-goto-review>Review ${reviewQueue.length} repairs</a></div>
      </div>

      <section class="kpis" aria-label="Key numbers for today">
        ${kpiCard("Repairs captured", repairs.length, `<b class="good">▲ 12</b> vs last Tuesday`)}
        ${kpiCard("First-time fix rate", `${firstTimeFix.toFixed(1)}<small>%</small>`, `<b class="good">▲ 2.1 pts</b> vs 30-day average`)}
        ${kpiCard("Avg. time to diagnose", `${Math.round(avgDiag)}<small>min</small>`, `<b class="good">▼ 4 min</b> vs 30-day average`)}
        ${kpiCard("Awaiting review", reviewQueue.length, `${flagged} spec mismatch · oldest review ${dur(oldest)}`)}
      </section>

      <section class="card" aria-labelledby="bays-h">
        <div class="card__head"><h2 id="bays-h">Bays right now</h2><span class="sub">${live.length} of 8 capturing</span></div>
        <div class="card__body"><ul class="bays">
          ${bays.map((r, i) => r ? `
            <li><a class="bay bay--live" href="#repair/${r.id}">
              <span class="bay__top"><span>${bayLabel(i + 1)}</span><span class="dot dot--live" aria-label="Capturing"></span></span>
              <span class="bay__concern">${esc(concernByKey[r.concern].label)}</span>
              <span class="bay__meta"><span>${esc(techById[r.tech].name.split(" ")[0])}</span><span class="mono">${dur(NOW - r.start)}</span></span>
            </a></li>` : `
            <li><div class="bay bay--idle">
              <span class="bay__top"><span>${bayLabel(i + 1)}</span><span class="dot" aria-label="Idle"></span></span>
              <span class="bay__concern">Idle</span><span class="bay__meta"><span>No capture</span><span></span></span>
            </div></li>`).join("")}
        </ul></div>
      </section>

      <section class="card" aria-labelledby="heat-h">
        <div class="card__head"><h2 id="heat-h">Repairs</h2>
          <div class="legend"><span><i style="background:var(--s-flagged)"></i>Spec mismatch</span><span><i style="background:var(--cell-3)"></i>Verified &amp; in review</span><span># of repairs: 0 <i class="ramp"></i> max</span></div>
        </div>
        <div class="card__body">
          <p class="chart-meta"><span>↓ ${dur(mx)} max</span><span>${dur(p90)} p90</span><span>time in bay, by start time</span></p>
          <div class="chart" data-heat></div>
        </div>
      </section>

      <section class="card" aria-labelledby="stack-h">
        <div class="card__head"><h2 id="stack-h">Repairs started</h2><span class="sub">per 15 minutes</span></div>
        <div class="card__body">
          <div class="chart" data-stack></div>
          <div class="legend" style="margin-top:10px">${["flagged", "review", "verified", "capturing"].map((s) => `<span><i style="background:${STATUS[s].color}"></i>${STATUS[s].label}</span>`).join("")}</div>
        </div>
      </section>

      <div class="grid-2">
        <section class="card" aria-labelledby="queue-h">
          <div class="card__head"><h2 id="queue-h">Review queue</h2><span class="sub">${reviewQueue.length} repairs · spec mismatches first</span></div>
          <div class="table-wrap"><table>
            <thead><tr><th scope="col">Repair</th><th scope="col">Concern</th><th scope="col" class="hide-md">Technician</th><th scope="col" class="r">Waiting</th><th scope="col">Status</th></tr></thead>
            <tbody>${reviewQueue.slice(0, 6).map((r) => `
              <tr class="row-link" data-href="#repair/${r.id}"><td class="mono"><a href="#repair/${r.id}">${r.id}</a></td><td>${esc(concernByKey[r.concern].label)}</td>
              <td class="hide-md">${techCell(techById[r.tech])}</td><td class="r mono ${r.waiting > 40 ? "wait-long" : ""}">${dur(r.waiting)}</td><td>${badge(r.status)}</td></tr>`).join("")}
            </tbody></table></div>
          <div class="card__foot"><a href="#repairs" data-goto-review>Open full queue →</a></div>
        </section>

        <section class="card" aria-labelledby="diag-h">
          <div class="card__head"><h2 id="diag-h">Avg. time to diagnose</h2><span class="sub">by concern, today</span></div>
          <div class="card__body"><ul class="hbars">
            ${byConcern.map((x, i) => `<li class="hbar ${i === 0 ? "hbar--top" : ""}"><span class="hbar__label">${esc(x.c.label)}</span><span class="hbar__track"><span class="hbar__fill" style="width:${pct(x.v, maxC).toFixed(1)}%"></span></span><span class="hbar__val">${Math.round(x.v)} min</span></li>`).join("")}
          </ul></div>
        </section>
      </div>`;
    const heat = $("[data-heat]"), stack = $("[data-stack]");
    onResize(heat, () => drawHeatmap(heat));
    onResize(stack, () => drawStacked(stack));
    $$("[data-goto-review]").forEach((a) => a.addEventListener("click", () => { listState.status = "needs"; listState.page = 0; }));
  };

  /* Repairs list */
  const listState = { q: "", status: "all", concern: "", tech: "", sort: "start", dir: -1, page: 0 };
  const PAGE = 15;
  const STATUS_TABS = [
    { id: "all", label: "All", test: () => true },
    { id: "needs", label: "Needs review", test: (r) => r.status === "review" || r.status === "flagged" },
    { id: "capturing", label: "Capturing", test: (r) => r.status === "capturing" },
    { id: "verified", label: "Verified", test: (r) => r.status === "verified" },
  ];
  const filtered = () => {
    const q = listState.q.trim().toLowerCase();
    const st = STATUS_TABS.find((s) => s.id === listState.status);
    const rows = repairs.filter((r) => st.test(r)
      && (!listState.concern || r.concern === listState.concern)
      && (!listState.tech || r.tech === listState.tech)
      && (!q || [r.id, concernByKey[r.concern].label, techById[r.tech].name, r.vehicle, bayLabel(r.bayNo)].join(" ").toLowerCase().includes(q)));
    const key = { start: (r) => r.start, time: (r) => elapsed(r), id: (r) => r.id }[listState.sort];
    return rows.sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * listState.dir);
  };

  const pageRepairs = () => {
    crumbs([{ label: "Northgate Auto · Store 04", href: "#overview" }, { label: "Repairs" }]);
    tabs(null);
    view.innerHTML = `
      <div class="head"><div><h1>Repairs</h1><p>Every repair captured today, newest first · sample data</p></div></div>
      <section class="card">
        <div class="toolbar">
          <label class="search">${icon("search")}<span class="sr">Search repairs</span><input type="search" placeholder="Search ID, concern, technician, vehicle" value="${esc(listState.q)}" data-f="q" /></label>
          <div class="seg" role="group" aria-label="Status">${STATUS_TABS.map((s) => `<button type="button" data-status="${s.id}" aria-pressed="${listState.status === s.id}">${s.label}<span class="n">${repairs.filter(s.test).length}</span></button>`).join("")}</div>
          <label><span class="sr">Concern</span><select class="select" data-f="concern"><option value="">All concerns</option>${concerns.map((c) => `<option value="${c.key}" ${listState.concern === c.key ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select></label>
          <label><span class="sr">Technician</span><select class="select" data-f="tech"><option value="">All technicians</option>${technicians.map((t) => `<option value="${t.id}" ${listState.tech === t.id ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label>
          <span class="result-count" data-count></span>
        </div>
        <div data-results></div>
      </section>`;
    const renderRows = () => {
      const rows = filtered();
      const pages = Math.max(1, Math.ceil(rows.length / PAGE));
      listState.page = Math.min(listState.page, pages - 1);
      const slice = rows.slice(listState.page * PAGE, (listState.page + 1) * PAGE);
      $("[data-count]").textContent = `${rows.length} repair${rows.length === 1 ? "" : "s"}`;
      const sortTh = (id, label, cls = "") => {
        const on = listState.sort === id;
        return `<th scope="col" class="${cls}" ${on ? `aria-sort="${listState.dir > 0 ? "ascending" : "descending"}"` : ""}><button type="button" data-sort="${id}">${label}${on ? (listState.dir > 0 ? " ↑" : " ↓") : ""}</button></th>`;
      };
      $("[data-results]").innerHTML = rows.length ? `
        <div class="table-wrap rtable"><table>
          <thead><tr>${sortTh("id", "Repair")}${sortTh("start", "Started")}<th scope="col">Vehicle</th><th scope="col">Concern</th><th scope="col">Technician</th><th scope="col">Bay</th>${sortTh("time", "Time in bay", "r")}<th scope="col">Spec</th><th scope="col">Status</th></tr></thead>
          <tbody>${slice.map((r) => `
            <tr class="row-link" data-href="#repair/${r.id}">
              <td class="mono"><a href="#repair/${r.id}">${r.id}</a></td><td class="mono">${clock(r.start)}</td><td>${esc(r.vehicle)}</td>
              <td>${esc(concernByKey[r.concern].label)}</td><td>${techCell(techById[r.tech])}</td><td class="mono">${String(r.bayNo).padStart(2, "0")}</td>
              <td class="r mono">${dur(elapsed(r))}</td>
              <td>${r.status === "capturing" ? '<span class="muted">—</span>' : r.specMatch ? `<span class="spec-ok">${icon("check")}Match</span>` : `<span class="spec-bad">${icon("x")}Mismatch</span>`}</td>
              <td>${badge(r.status)}</td></tr>`).join("")}
          </tbody></table></div>
        <div class="rlist">${slice.map((r) => `<a href="#repair/${r.id}"><span class="t">${esc(concernByKey[r.concern].label)}</span><span class="b">${badge(r.status)}</span><span class="m"><span class="mono">${r.id}</span> · ${esc(techById[r.tech].name)} · ${dur(elapsed(r))}</span></a>`).join("")}</div>
        <div class="pager"><span>Showing ${listState.page * PAGE + 1}–${listState.page * PAGE + slice.length} of ${rows.length}</span>
          <div><button class="btn" type="button" data-page="-1" ${listState.page === 0 ? "disabled" : ""}>Previous</button><button class="btn" type="button" data-page="1" ${listState.page >= pages - 1 ? "disabled" : ""}>Next</button></div></div>`
        : `<div class="empty">${icon("empty")}<b>No repairs match these filters</b><span>Try a different search or clear the filters.</span><button class="btn" type="button" data-clear>Clear filters</button></div>`;
    };
    renderRows();
    const results = $("[data-results]");
    results.addEventListener("click", (e) => {
      const s = e.target.closest("[data-sort]");
      if (s) { const id = s.dataset.sort; listState.dir = listState.sort === id ? -listState.dir : id === "id" ? 1 : -1; listState.sort = id; renderRows(); $(`[data-sort="${id}"]`).focus(); return; }
      const p = e.target.closest("[data-page]");
      if (p) { listState.page += Number(p.dataset.page); renderRows(); return; }
      if (e.target.closest("[data-clear]")) { Object.assign(listState, { q: "", status: "all", concern: "", tech: "", page: 0 }); pageRepairs(); return; }
      const row = e.target.closest("tr[data-href]");
      if (row && !e.target.closest("a")) location.hash = row.dataset.href;
    });
    $(".toolbar").addEventListener("input", (e) => { const f = e.target.dataset.f; if (f) { listState[f] = e.target.value; listState.page = 0; renderRows(); } });
    $$("[data-status]").forEach((b) => b.addEventListener("click", () => {
      listState.status = b.dataset.status; listState.page = 0;
      $$("[data-status]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      renderRows();
    }));
  };

  /* Repair detail */
  const timelineFor = (r, c) => {
    const s = r.start, d = r.diagMin, b = elapsed(r);
    const lines = [
      [s, "capture", `Session started · smart glasses paired to ${bayLabel(r.bayNo)}`],
      [s + 2, "capture", `Voice note: “${c.symptom}.”`],
      [s + Math.round(d * 0.5), "structure", `Symptom tagged · ${c.symptom.toLowerCase()}`],
      [s + d, "structure", `Diagnosis · ${c.diagnosis.toLowerCase()}`],
    ];
    if (r.status === "capturing") return lines.filter((l) => l[0] <= NOW).concat([[NOW, "capture", "Capture in progress"]]);
    lines.push([s + Math.round(b * 0.8), "standardize", `${c.fix} · checked against OEM procedure`]);
    if (!r.specMatch) lines.push([s + b, "flag", `Spec check failed · ${c.spec[0][0].toLowerCase()} outside spec`]);
    else lines.push([s + b, "verified", `${c.outcome} · record added to knowledge base`]);
    return lines;
  };

  const pageRepair = (id, tab) => {
    const r = repairs.find((x) => x.id === id);
    if (!r) { location.hash = "#repairs"; return; }
    const c = concernByKey[r.concern], t = techById[r.tech];
    tab = ["record", "timeline", "capture", "spec"].includes(tab) ? tab : "record";
    crumbs([{ label: "Repairs", href: "#repairs" }, { label: r.id }], ` ${badge(r.status)}`);
    tabs([{ id: "record", label: "Record" }, { id: "timeline", label: "Timeline" }, { id: "capture", label: "Capture" }, { id: "spec", label: "Spec check" }].map((x) => ({ ...x, href: `#repair/${r.id}/${x.id}` })), tab);
    const pending = r.status === "capturing";
    const checks = c.spec.map(([item, spec, measured], i) => ({ item, spec, measured: !r.specMatch && i === 0 ? "Not recorded" : measured, ok: r.specMatch || i !== 0 }));
    const head = `
      <section class="card detail-head">
        <div><h1>${esc(c.label)}</h1>
          <p class="meta"><span>${icon("car")}${esc(r.vehicle)}</span><span>${icon("user")}${esc(t.name)} · ${esc(t.level)}</span><span>${icon("bay")}${bayLabel(r.bayNo)}</span><span>${icon("clock")}Started ${clock(r.start)} · ${dur(elapsed(r))}${pending ? " so far" : " in bay"}</span></p>
        </div>
        <div class="head__actions">${r.status === "review" || r.status === "flagged" ? `<button class="btn" type="button" data-act="return">Send back to tech</button><button class="btn btn--primary" type="button" data-act="approve">Approve record</button>` : `<span class="badge badge--sample">Sample data</span>`}</div>
      </section>`;
    let body = "";
    if (tab === "record") {
      const f = (label, value, cls = "") => `<div class="field ${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
      body = `<div class="grid-2">
        <section class="card"><div class="card__head"><h2>Repair record</h2><span class="sub">Structured from voice and video</span></div>
          <div class="card__body"><dl class="fields">
            ${f("Symptom", esc(c.symptom))}
            ${f("Diagnosis", pending && NOW - r.start < r.diagMin ? '<span class="muted">Diagnosing now</span>' : esc(c.diagnosis))}
            ${f("Fix", pending ? '<span class="muted">Waiting for capture</span>' : esc(c.fix))}
            ${f("Outcome", pending ? '<span class="muted">Waiting for capture</span>' : r.specMatch ? esc(c.outcome) : "Spec check failed, needs review", pending ? "" : r.specMatch ? "field--ok" : "field--bad")}
          </dl></div></section>
        <section class="card"><div class="card__head"><h2>Details</h2></div>
          <div class="card__body"><dl class="facts">
            <div><dt>Repair ID</dt><dd class="mono">${r.id}</dd></div>
            <div><dt>Time to diagnose</dt><dd>${pending && NOW - r.start < r.diagMin ? "In progress" : dur(r.diagMin)}</dd></div>
            <div><dt>Time in bay</dt><dd>${dur(elapsed(r))}</dd></div>
            <div><dt>Steps captured</dt><dd>${r.steps}</dd></div>
            <div><dt>Video</dt><dd>${dur(r.videoMin)}</dd></div>
            <div><dt>Voice notes</dt><dd>${r.notes}</dd></div>
            <div><dt>Similar repairs in group</dt><dd>${r.similar}</dd></div>
          </dl></div></section></div>`;
    } else if (tab === "timeline") {
      body = `<section class="card"><div class="card__head"><h2>Timeline</h2><span class="sub">${r.id} · ${bayLabel(r.bayNo)}</span></div>
        <ol class="log">${timelineFor(r, c).map(([m, lv, text]) => `<li><time>${clock(m)}:${String((m * 7) % 60).padStart(2, "0")}</time><b class="lv lv--${lv}">${lv === "flag" ? "flagged" : lv}</b><span>${esc(text)}</span></li>`).join("")}</ol></section>`;
    } else if (tab === "capture") {
      const quotes = [[r.start + 2, c.symptom + "."], [r.start + Math.round(r.diagMin * 0.6), "Checking the obvious first, then pulling data."], [r.start + r.diagMin, c.diagnosis + "."]];
      if (!pending) quotes.push([r.start + Math.round(r.bayMin * 0.8), c.fix + ", torquing to spec now."]);
      body = `<div class="grid-2">
        <section class="card"><div class="card__head"><h2>Smart-glasses view</h2><span class="sub">Illustrative frame</span></div>
          <div class="card__body"><div class="pov"><img src="../assets/pov-coil.jpg" alt="Technician's view of gloved hands holding a replacement ignition coil over the engine" loading="lazy" /><span class="pov__rec">REC ${clock(r.start + Math.round(r.diagMin))}</span>${r.concern === "idle" ? '<span class="pov__hud"><span>Ignition coil · Cyl 3</span></span>' : ""}</div></div></section>
        <section class="card"><div class="card__head"><h2>Voice transcript</h2><span class="sub">${r.notes} notes · showing key moments</span></div>
          <div class="card__body"><ul class="transcript">${quotes.map(([m, q]) => `<li><time>${clock(m)}</time><span>“${esc(q)}”</span></li>`).join("")}</ul></div></section></div>`;
    } else {
      body = `<section class="card"><div class="card__head"><h2>Spec check</h2><span class="sub">Compared with the OEM procedure</span></div>
        ${pending ? `<div class="empty">${icon("clock")}<b>Spec check runs when the capture ends</b><span>${esc(t.name.split(" ")[0])} is still working in ${bayLabel(r.bayNo)}.</span></div>` : `
        <div class="table-wrap"><table><thead><tr><th scope="col">Check</th><th scope="col">Spec</th><th scope="col">Recorded</th><th scope="col">Result</th></tr></thead>
        <tbody>${checks.map((k) => `<tr><td>${esc(k.item)}</td><td class="mono">${esc(k.spec)}</td><td class="mono">${esc(k.measured)}</td><td>${k.ok ? `<span class="spec-ok">${icon("check")}Match</span>` : `<span class="spec-bad">${icon("x")}Missing</span>`}</td></tr>`).join("")}</tbody></table></div>`}</section>`;
    }
    view.innerHTML = head + body;
    $$("[data-act]").forEach((b) => b.addEventListener("click", () => {
      const note = b.dataset.act === "approve" ? "Approve" : "Send back";
      b.closest(".head__actions").innerHTML = `<span class="badge badge--info">${note} recorded · concept only, nothing saved</span>`;
    }));
  };

  /* Technicians */
  const techState = { sort: "ftf", dir: -1 };
  const pageTechnicians = () => {
    crumbs([{ label: "Northgate Auto · Store 04", href: "#overview" }, { label: "Technicians" }]);
    tabs(null);
    const rows = technicians.map((t) => {
      const mine = repairs.filter((r) => r.tech === t.id), fin = mine.filter((r) => r.status !== "capturing");
      return { t, today: mine.length, ftf: pct(fin.filter((r) => r.specMatch).length, fin.length), diag: avg(fin.map((r) => r.diagMin)), live: mine.find((r) => r.status === "capturing") };
    });
    const render = () => {
      const k = { name: (x) => x.t.name, today: (x) => x.today, ftf: (x) => x.ftf, diag: (x) => x.diag, cb: (x) => x.t.comebacks30 }[techState.sort];
      rows.sort((a, b) => (k(a) > k(b) ? 1 : k(a) < k(b) ? -1 : 0) * techState.dir);
      const th = (id, label, cls = "") => { const on = techState.sort === id; return `<th scope="col" class="${cls}" ${on ? `aria-sort="${techState.dir > 0 ? "ascending" : "descending"}"` : ""}><button type="button" data-tsort="${id}">${label}${on ? (techState.dir > 0 ? " ↑" : " ↓") : ""}</button></th>`; };
      $("[data-tech]").innerHTML = `<table><thead><tr>${th("name", "Technician")}<th scope="col">Now</th>${th("today", "Repairs today", "r")}${th("ftf", "First-time fix", "r")}${th("diag", "Avg. diagnose", "r")}${th("cb", "Comebacks, 30d", "r")}<th scope="col" class="r">Last 7 days</th></tr></thead>
        <tbody>${rows.map((x) => { const mx = Math.max(...x.t.week); return `<tr>
          <td><span class="cell-tech"><span class="avatar avatar--lg" aria-hidden="true">${esc(x.t.initials)}</span><span>${esc(x.t.name)}<span class="sub">${esc(x.t.level)} · ${x.t.years} yrs</span></span></span></td>
          <td>${x.live ? `<a href="#repair/${x.live.id}" class="badge badge--live">${bayLabel(x.live.bayNo)}</a>` : '<span class="muted">Available</span>'}</td>
          <td class="r mono">${x.today}</td><td class="r mono">${x.ftf ? x.ftf.toFixed(0) + "%" : "—"}</td><td class="r mono">${x.diag ? Math.round(x.diag) + " min" : "—"}</td>
          <td class="r mono ${x.t.comebacks30 >= 3 ? "wait-long" : ""}">${x.t.comebacks30}</td>
          <td class="r"><span class="spark" role="img" aria-label="Repairs per day over the last 7 days: ${x.t.week.join(", ")}">${x.t.week.map((v) => `<i style="height:${Math.max(12, pct(v, mx)).toFixed(0)}%"></i>`).join("")}</span></td></tr>`; }).join("")}</tbody></table>`;
    };
    view.innerHTML = `<div class="head"><div><h1>Technicians</h1><p>8 technicians at this store · first-time fix uses today's finished repairs · sample data</p></div></div>
      <section class="card"><div class="table-wrap" data-tech></div></section>`;
    render();
    $("[data-tech]").addEventListener("click", (e) => {
      const b = e.target.closest("[data-tsort]"); if (!b) return;
      const id = b.dataset.tsort; techState.dir = techState.sort === id ? -techState.dir : id === "name" ? 1 : -1; techState.sort = id; render();
      $(`[data-tsort="${id}"]`).focus();
    });
  };

  /* Knowledge */
  const pageKnowledge = () => {
    crumbs([{ label: "Northgate Auto Group", href: "#overview" }, { label: "Knowledge" }]);
    tabs(null);
    const items = concerns.map((c, i) => {
      const fin = done.filter((r) => r.concern === c.key);
      const best = technicians.slice().sort((a, b) => b.years - a.years)[i % 3];
      return { c, count: 120 + ((i * 97) % 380), rate: 88 + ((i * 7) % 11), time: Math.round(avg(fin.map((r) => r.bayMin)) || avg(c.bay)), best };
    });
    view.innerHTML = `<div class="head"><div><h1>Proven fixes</h1><p>Repairs captured across the group, grouped by concern · sample data</p></div></div>
      <label class="search" style="max-width:420px">${icon("search")}<span class="sr">Search proven fixes</span><input type="search" placeholder="Search a symptom, part or fix" data-kq /></label>
      <div class="kgrid" data-kgrid></div>`;
    const render = (q = "") => {
      const list = items.filter((x) => !q || [x.c.label, x.c.symptom, x.c.diagnosis, x.c.fix].join(" ").toLowerCase().includes(q.toLowerCase()));
      $("[data-kgrid]").innerHTML = list.length ? list.map((x) => `<article class="card kcard">
          <span class="badge badge--info" style="width:fit-content">${esc(x.c.label)}</span>
          <h3>${esc(x.c.fix)}</h3><p>${esc(x.c.symptom)}. ${esc(x.c.diagnosis)}.</p>
          <dl><div><dt>Repairs</dt><dd>${x.count}</dd></div><div><dt>Fixed first time</dt><dd>${x.rate}%</dd></div><div><dt>Avg. time</dt><dd>${dur(x.time)}</dd></div></dl>
          <p class="by"><span class="avatar" aria-hidden="true">${esc(x.best.initials)}</span>Most captured by ${esc(x.best.name)}</p></article>`).join("")
        : `<div class="card empty" style="grid-column:1/-1">${icon("search")}<b>No proven fixes for “${esc(q)}”</b><span>Try a part name like “coil” or a symptom like “noise”.</span></div>`;
    };
    render();
    $("[data-kq]").addEventListener("input", (e) => render(e.target.value.trim()));
  };

  /* ---------- Router ---------- */
  const route = () => {
    observers.splice(0).forEach((o) => o.disconnect());
    tipBox.hidden = true;
    const [page = "overview", a, b] = location.hash.replace(/^#/, "").split("/");
    const nav = page === "repair" ? "repairs" : page;
    $$("[data-nav]").forEach((n) => (n.dataset.nav === nav ? n.setAttribute("aria-current", "page") : n.removeAttribute("aria-current")));
    if (page === "repairs") pageRepairs();
    else if (page === "repair") pageRepair(a, b);
    else if (page === "technicians") pageTechnicians();
    else if (page === "knowledge") pageKnowledge();
    else pageOverview();
    document.title = `${$("[data-crumbs] .here")?.textContent || "Overview"} · Torqline (concept)`;
  };
  window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); view.focus({ preventScroll: true }); });
  view.addEventListener("click", (e) => { const row = e.target.closest("tr[data-href]"); if (row && !e.target.closest("a, button") && !row.closest("[data-results]")) location.hash = row.dataset.href; });
  route();

  /* ---------- Command palette ---------- */
  const dlg = $("[data-cmdk]"), input = $("[data-cmdk-input]"), list = $("[data-cmdk-list]");
  let items = [], sel = 0;
  const pages = NAV.map((n) => ({ label: n.label, kind: "Page", href: `#${n.id}` }));
  const search = () => {
    const q = input.value.trim().toLowerCase();
    const hits = repairs.filter((r) => !q || [r.id, concernByKey[r.concern].label, techById[r.tech].name].join(" ").toLowerCase().includes(q)).slice(-8).reverse()
      .map((r) => ({ label: `${r.id} · ${concernByKey[r.concern].label}`, kind: STATUS[r.status].label, href: `#repair/${r.id}` }));
    items = pages.filter((p) => !q || p.label.toLowerCase().includes(q)).concat(hits);
    sel = 0;
    paint();
  };
  const paint = () => {
    list.innerHTML = items.length ? items.map((it, i) => `<li role="option" id="cmdk-${i}" aria-selected="${i === sel}" data-i="${i}"><span>${esc(it.label)}</span><span class="k">${esc(it.kind)}</span></li>`).join("")
      : '<li class="none" role="option" aria-disabled="true">No matches</li>';
    input.setAttribute("aria-activedescendant", items.length ? `cmdk-${sel}` : "");
    $(`#cmdk-${sel}`)?.scrollIntoView({ block: "nearest" });
  };
  const openCmdk = () => { input.value = ""; search(); dlg.showModal(); input.focus(); };
  const go = (i) => { const it = items[i]; if (!it) return; dlg.close(); location.hash = it.href; };
  $("[data-cmdk-open]").addEventListener("click", openCmdk);
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dlg.open ? dlg.close() : openCmdk(); }
  });
  input.addEventListener("input", search);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paint(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); paint(); }
    else if (e.key === "Enter") { e.preventDefault(); go(sel); }
  });
  list.addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) go(Number(li.dataset.i)); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
}
