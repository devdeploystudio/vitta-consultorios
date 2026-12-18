// Home de Vitta: pulso del hero, contadores, "turno en 3 pasos" (sección fija) y especialidades.
// Todo revisa que exista el elemento antes de engancharse, así no rompe otras páginas.

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- hero: la línea de pulso se dibuja y un punto la recorre ----------
function initPulse() {
  const path = document.getElementById('vhPulsePath');
  const dot = document.getElementById('vhPulseDot');
  if (!path || !dot || reduce()) return;
  const len = path.getTotalLength();
  path.style.strokeDasharray = len;
  path.style.strokeDashoffset = len;
  path.style.transition = 'stroke-dashoffset 2.4s cubic-bezier(.2,.7,.2,1) .3s';
  requestAnimationFrame(() => { path.style.strokeDashoffset = 0; });
  let t0 = 0;
  const loop = (now) => {
    if (!t0) t0 = now;
    const p = ((now - t0) / 7000) % 1;
    const pt = path.getPointAtLength(p * len);
    dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
    requestAnimationFrame(loop);
  };
  setTimeout(() => requestAnimationFrame(loop), 1400);
}

// ---------- contadores: el HTML ya trae el número final ----------
function initCounters() {
  const wrap = document.getElementById('vhFacts');
  if (!wrap || reduce()) return;
  const els = [...wrap.querySelectorAll('[data-count]')];
  const fmt = (n, sep) => (sep ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(n));
  const run = () => {
    const t0 = performance.now();
    const step = (now) => {
      const k = clamp((now - t0) / 1500, 0, 1), e = 1 - Math.pow(1 - k, 3);
      els.forEach((el) => {
        const target = +el.dataset.count, sep = el.dataset.sep || '', suf = el.dataset.suffix || '';
        el.textContent = fmt(Math.round(target * e), sep) + (k >= 1 ? suf : '');
      });
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { run(); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(wrap);
  } else run();
}

// ---------- turno en 3 pasos (sección fija) ----------
function initSteps() {
  const sec = document.getElementById('turno');
  if (!sec) return;
  const lis = [...document.querySelectorAll('#stepsList li')];
  const scrs = [...document.querySelectorAll('#vhPhone .vh-scr')];
  const num = document.getElementById('stepNum');
  let idx = -1;
  const update = () => {
    const r = sec.getBoundingClientRect(), H = window.innerHeight;
    if (r.bottom < -100 || r.top > H + 100) return;
    const p = reduce() ? 0 : clamp(-r.top / Math.max(1, r.height - H), 0, 0.999);
    const i = Math.min(2, Math.floor(p * 3));
    if (i === idx) return;
    idx = i;
    lis.forEach((li, k) => li.classList.toggle('is-on', k === i));
    scrs.forEach((s, k) => s.classList.toggle('is-on', k === i));
    if (num) num.textContent = '0' + (i + 1);
  };
  window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  window.addEventListener('resize', update);
  update();
}

// ---------- especialidades: lista + tarjeta que cambia sola (se frena al interactuar) ----------
function initSpecialties() {
  const list = document.getElementById('specList');
  const card = document.getElementById('specCard');
  const tpl = document.getElementById('specData');
  if (!list || !card || !tpl) return;
  const rows = [...list.querySelectorAll('li')];
  const data = [...tpl.content.querySelectorAll('i')];
  const iconEl = document.getElementById('specIcon');
  const nameEl = document.getElementById('specName');
  const descEl = document.getElementById('specDesc');
  const idealEl = document.getElementById('specIdeal');
  const prog = document.getElementById('specProg');
  const PERIOD = 5200;
  let cur = -1, started = 0, hold = 0, inView = false, raf = 0;

  const show = (i, instant) => {
    if (i === cur) return;
    cur = i;
    rows.forEach((r, k) => r.classList.toggle('is-on', k === i));
    const apply = () => {
      const d = data[i];
      iconEl.innerHTML = d.innerHTML;
      nameEl.textContent = d.dataset.name;
      descEl.textContent = d.dataset.desc;
      idealEl.textContent = rows[i].dataset.ideal;
      card.classList.remove('is-swap');
    };
    if (instant || reduce()) apply();
    else { card.classList.add('is-swap'); setTimeout(apply, 220); }
  };
  rows.forEach((r, i) => {
    const btn = r.querySelector('button');
    btn.addEventListener('mouseenter', () => { hold = performance.now() + 8000; show(i); });
    btn.addEventListener('focus', () => { hold = performance.now() + 8000; show(i); });
    btn.addEventListener('click', () => { hold = performance.now() + 12000; show(i); });
  });
  show(0, true);

  const frame = (now) => {
    raf = 0;
    if (!inView || reduce()) return;
    if (now < hold) { started = now; prog.style.transform = 'scaleX(0)'; }
    else {
      const p = (now - (started || (started = now))) / PERIOD;
      prog.style.transform = 'scaleX(' + clamp(p, 0, 1).toFixed(3) + ')';
      if (p >= 1) { show((cur + 1) % rows.length); started = now; }
    }
    raf = requestAnimationFrame(frame);
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => {
      inView = en[0].isIntersecting;
      if (inView && !raf) { started = 0; raf = requestAnimationFrame(frame); }
    }, { threshold: 0.4 }).observe(document.getElementById('servicios'));
  }
}

export function initHome() {
  try { initPulse(); } catch (e) { /* sin pulso */ }
  try { initCounters(); } catch (e) { /* los números ya están en el HTML */ }
  try { initSteps(); } catch (e) { /* sin sección fija */ }
  try { initSpecialties(); } catch (e) { /* lista simple */ }
}
