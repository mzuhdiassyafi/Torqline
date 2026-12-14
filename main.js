/* Torqline concept landing page — progressive enhancement only. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Nav ---------- */
  const nav = $("[data-nav]");
  const toggle = $("[data-nav-toggle]");
  const menu = $("#mobile-menu");

  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.hidden = !open;
  };
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia("(min-width: 1024px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  /* ---------- Reveal on scroll ---------- */
  const revealTargets = $$(".reveal, .dash, .stat-card, .step, .tile");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        // Stagger siblings that enter together.
        const siblings = el.parentElement ? $$(":scope > .reveal", el.parentElement) : [];
        const idx = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = `${Math.min(idx, 5) * 70}ms`;
        el.classList.add("is-in");
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealTargets.forEach((el) => io.observe(el));
  }

  /* ---------- Repair log: lines appear in sequence ---------- */
  const log = $("[data-log]");
  if (log) {
    const lines = $$("li", log);
    const show = () => lines.forEach((li, i) => setTimeout(() => li.classList.add("is-shown"), reduceMotion ? 0 : i * 320));
    if (reduceMotion || !("IntersectionObserver" in window)) show();
    else {
      const lio = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { show(); lio.disconnect(); }
      }, { threshold: 0.3 });
      lio.observe(log);
    }
  }

  /* ---------- Count-up metrics ---------- */
  const fmt = new Intl.NumberFormat("en-US");
  const counters = $$("[data-count]");
  const runCount = (el) => {
    const end = Number(el.dataset.count);
    const start = performance.now();
    const dur = 1400;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt.format(Math.round(end * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (!reduceMotion && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach((el) => { el.textContent = "0"; cio.observe(el); });
  }

  /* ---------- REC clock in the hero ---------- */
  const clock = $("[data-rec-clock]");
  if (clock && !reduceMotion) {
    let secs = 14 * 60 + 32;
    setInterval(() => {
      secs += 1;
      const h = String(Math.floor(secs / 3600)).padStart(2, "0");
      const m = String(Math.floor((secs % 3600) / 60)).padStart(2, "0");
      const s = String(secs % 60).padStart(2, "0");
      clock.textContent = `${h}:${m}:${s}`;
    }, 1000);
  }

  /* ---------- Hero video (only when a source is supplied) ---------- */
  const video = $(".hero__video");
  if (video && video.dataset.src && !reduceMotion) {
    video.src = video.dataset.src;
    video.play().catch(() => {});
  }

  /* ---------- Video dialog ---------- */
  const dialog = $("[data-video-dialog]");
  const opener = $("[data-video-open]");
  if (dialog && opener) {
    opener.addEventListener("click", () => {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    });
    $("[data-video-close]", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => opener.focus());
  }

  /* ---------- Placeholder links (Privacy, LinkedIn) ---------- */
  const toast = $("[data-toast]");
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
  };
  $$("[data-placeholder]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    showToast(`${a.textContent.trim()} is a placeholder in this concept.`);
  }));

  /* ---------- Demo form ---------- */
  const form = $("[data-demo-form]");
  const success = $("[data-demo-success]");
  if (form) {
    const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
    const validate = (input) => {
      const field = input.closest(".field");
      const ok = input.type === "email" ? emailOk(input.value) : input.value.trim() !== "";
      field.classList.toggle("is-invalid", !ok);
      input.setAttribute("aria-invalid", String(!ok));
      const err = $(".field__error", field);
      if (!ok) input.setAttribute("aria-describedby", err.id);
      else input.removeAttribute("aria-describedby");
      return ok;
    };
    const inputs = $$("input, select", form);
    inputs.forEach((input) => {
      input.addEventListener("blur", () => { if (input.value !== "" || input.dataset.touched) validate(input); input.dataset.touched = "1"; });
      input.addEventListener("input", () => { if (input.closest(".field").classList.contains("is-invalid")) validate(input); });
      input.addEventListener("change", () => { if (input.tagName === "SELECT") validate(input); });
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const results = inputs.map(validate);
      const firstBad = inputs[results.indexOf(false)];
      if (firstBad) { firstBad.focus(); return; }
      const name = form.elements.name.value.trim().split(/\s+/)[0];
      $("[data-success-name]", success).textContent = name || "there";
      form.hidden = true;
      success.hidden = false;
      success.focus();
    });
    $("[data-demo-reset]").addEventListener("click", () => {
      success.hidden = true;
      form.hidden = false;
      form.elements.name.focus();
    });
  }

  /* ---------- WebGL gradient backgrounds ----------
     A small "workshop light" shader: dark steel with a slow, warm safety-orange
     glow drifting through soft fog. Pauses off-screen and when the tab is hidden;
     a static frame is drawn when the visitor prefers reduced motion. CSS
     gradients on the parent stay as the fallback when WebGL is unavailable. */
  const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
  const FRAG = `
    precision mediump float;
    uniform vec2 r; uniform float t; uniform vec2 focus; uniform float warmth;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a*n(p); p *= 2.02; a *= 0.5; } return v; }
    void main(){
      vec2 uv = gl_FragCoord.xy / r; vec2 q = uv; q.x *= r.x / r.y;
      float tt = t * 0.035;
      vec2 w = vec2(fbm(q*1.6 + vec2(tt, -tt)), fbm(q*1.6 + vec2(-tt*0.7, tt*1.3) + 4.0));
      float f = fbm(q*1.2 + w*1.8 + tt);
      vec3 night = vec3(0.063, 0.078, 0.094);
      vec3 steel = vec3(0.133, 0.176, 0.208);
      vec3 orange = vec3(0.961, 0.604, 0.196);
      vec3 col = mix(night, steel, smoothstep(0.25, 0.85, f));
      vec2 fp = focus; fp.x *= r.x / r.y;
      float glow = exp(-2.6 * length(q - fp - (w - 0.5) * 0.35));
      col += orange * glow * warmth * (0.55 + 0.45 * f);
      col += vec3(0.6, 0.7, 0.8) * 0.035 * smoothstep(0.55, 0.9, fbm(q*3.0 - w + tt*2.0));
      col *= 0.82 + 0.18 * smoothstep(1.4, 0.2, length(uv - vec2(0.6, 0.55)));
      col += (h(gl_FragCoord.xy + t) - 0.5) * 0.018;
      gl_FragColor = vec4(col, 1.0);
    }`;

  const startGradient = (canvas, opts) => {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) { canvas.remove(); return; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, "r");
    const uT = gl.getUniformLocation(prog, "t");
    gl.uniform2f(gl.getUniformLocation(prog, "focus"), opts.focus[0], opts.focus[1]);
    gl.uniform1f(gl.getUniformLocation(prog, "warmth"), opts.warmth);

    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6; // soft image, cheap to render
    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(uR, w, h);
    };
    const draw = (time) => { resize(); gl.uniform1f(uT, time); gl.drawArrays(gl.TRIANGLES, 0, 3); };

    if (reduceMotion) { draw(opts.seed); window.addEventListener("resize", () => draw(opts.seed)); return; }

    let visible = true, raf = 0;
    const t0 = performance.now();
    const loop = (now) => { draw(opts.seed + (now - t0) / 1000); raf = requestAnimationFrame(loop); };
    const update = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; update(); }).observe(canvas);
    document.addEventListener("visibilitychange", update);
    update();
  };

  $$("canvas[data-gradient]").forEach((c) => {
    startGradient(c, { focus: [0.05, 0.1], warmth: 0.75, seed: 40 });
  });
})();
