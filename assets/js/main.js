/* La Barbera Perú · interacciones de la vidriera */
(() => {
  'use strict';

  const WA_NUMBER = '51978743281';
  const WA_DEFAULT = 'Hola La Barbera, quiero agendar una cita.';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const waURL = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

  /* ---------- enlaces de WhatsApp con mensaje listo ---------- */
  document.querySelectorAll('[data-wa]').forEach((a) => {
    a.href = waURL(a.dataset.wa || WA_DEFAULT);
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* ---------- fotos: carga diferida y, con el navegador libre, precarga del resto ---------- */
  window.addEventListener('load', () => {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    setTimeout(() => idle(() => {
      document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
    }), 800);
  });

  /* ---------- navegación ---------- */
  const nav = document.querySelector('[data-nav]');
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? 'Cerrar menú' : 'Abrir menú';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });

  const onScrollNav = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
  onScrollNav();
  window.addEventListener('scroll', onScrollNav, { passive: true });

  // enlace activo según la sección visible
  const links = [...menu.querySelectorAll('a[href^="#"]')];
  const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((l) => {
          if (l.getAttribute('href') === `#${en.target.id}`) l.setAttribute('aria-current', 'true');
          else l.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  /* ---------- la luz sobre el vidrio ----------
     Un solo brillo plateado recorre el logo pintado y los reflejos del vidrio.
     Se mueve con el scroll y con el puntero, siempre con easing suave. */
  const sheenEls = document.querySelectorAll('[data-sheen]');
  const hero = document.querySelector('.hero');
  if (sheenEls.length && hero) {
    let target = 0.32;
    let current = reduceMotion ? target : -0.25; // al cargar, la luz entra desde la izquierda
    let pointer = 0.5;
    let raf = 0;

    const apply = () => {
      const pos = `${(1 - current) * 100}%`;
      sheenEls.forEach((el) => el.style.setProperty('--sheen', pos));
      hero.style.setProperty('--light', String(current));
    };
    const tick = () => {
      current += (target - current) * 0.06;
      apply();
      if (Math.abs(target - current) > 0.0008) raf = requestAnimationFrame(tick);
      else { current = target; apply(); raf = 0; }
    };
    const kick = () => { if (!raf && !reduceMotion) raf = requestAnimationFrame(tick); };
    const compute = () => {
      const scroll = Math.min(1, window.scrollY / (hero.offsetHeight * 0.9));
      target = 0.18 + scroll * 0.55 + (pointer - 0.5) * 0.22;
      kick();
    };

    apply();
    if (!reduceMotion) {
      setTimeout(kick, 250);
      window.addEventListener('scroll', compute, { passive: true });
      hero.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = hero.getBoundingClientRect();
        pointer = (e.clientX - r.left) / r.width;
        compute();
      });
      hero.addEventListener('pointerleave', () => { pointer = 0.5; compute(); });
    }
  }

  /* ---------- lookbook: filtros ---------- */
  const filterBtns = [...document.querySelectorAll('[data-filter]')];
  const looks = [...document.querySelectorAll('.look')];
  const status = document.querySelector('[data-filter-status]');
  const SIZES_SMALL = '(max-width: 859px) 50vw, 25vw';
  const SIZES_BIG = '(max-width: 859px) 100vw, 50vw';
  const markFeatured = () => {
    const visible = looks.filter((l) => !l.hidden && !l.classList.contains('look--ask'));
    const lead = visible.length >= 3 && !visible[0].classList.contains('look--wide') ? visible[0] : null;
    looks.forEach((l) => {
      l.classList.toggle('is-featured', l === lead);
      const img = l.querySelector('img');
      // la pieza destacada pide una foto más grande
      if (img && !l.classList.contains('look--wide')) img.sizes = l === lead ? SIZES_BIG : SIZES_SMALL;
    });
    return visible.length;
  };
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const update = () => {
        looks.forEach((l) => { l.hidden = !(f === 'todo' || l.dataset.cat.split(' ').includes(f)); });
        const n = markFeatured();
        if (status) status.textContent = `Mostrando ${n} ${n === 1 ? 'trabajo' : 'trabajos'}: ${btn.textContent.trim()}.`;
      };
      if (document.startViewTransition && !reduceMotion && document.visibilityState === 'visible') {
        const vt = document.startViewTransition(update);
        // un clic rápido salta la transición anterior; eso no es un error
        [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p && p.catch(() => {}));
      } else update();
    });
  });

  /* ---------- abierto / cerrado, en hora de Lima ---------- */
  const limaNow = () => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Lima', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
  };
  const openStatus = () => {
    const { day, minutes } = limaNow();
    const OPEN = 10 * 60;
    const CLOSE = 21 * 60;
    const workday = day >= 1 && day <= 6;
    if (workday && minutes >= OPEN && minutes < CLOSE) return { open: true, short: 'Abierto ahora · hasta las 21:00', long: 'Abierto ahora, hasta las 21:00' };
    if (workday && minutes < OPEN) return { open: false, short: 'Cerrado · abre hoy a las 10:00', long: 'Cerrado, abrimos hoy a las 10:00' };
    if (day === 6 || day === 0) return { open: false, short: 'Cerrado · abre el lunes 10:00', long: 'Cerrado, abrimos el lunes a las 10:00' };
    return { open: false, short: 'Cerrado · abre mañana 10:00', long: 'Cerrado, abrimos mañana a las 10:00' };
  };
  const paintStatus = () => {
    const s = openStatus();
    document.querySelectorAll('[data-open-status]').forEach((el) => { el.textContent = s.short; });
    document.querySelectorAll('[data-open-status-long]').forEach((el) => { el.textContent = s.long; });
  };
  try { paintStatus(); setInterval(paintStatus, 60 * 1000); } catch (_) { /* el horario fijo queda visible */ }

  /* ---------- botón flotante: aparece al dejar la vidriera ---------- */
  const float = document.querySelector('[data-wa-float]');
  const heroActions = document.querySelector('[data-hero-actions]');
  const closing = document.querySelector('.closing');
  if (float && heroActions && 'IntersectionObserver' in window) {
    let heroVisible = true;
    let closingVisible = false;
    const sync = () => float.classList.toggle('is-visible', !heroVisible && !closingVisible);
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; sync(); }).observe(heroActions);
    if (closing) new IntersectionObserver(([en]) => { closingVisible = en.isIntersecting; sync(); }, { threshold: 0.4 }).observe(closing);
  } else if (float) {
    float.classList.add('is-visible');
  }

  /* ---------- La Barbera al Rescate ---------- */
  const form = document.querySelector('[data-rescue-form]');
  if (form) {
    const done = form.querySelector('[data-rescue-done]');
    const fields = {
      name: form.elements.name,
      what: form.elements.what,
    };
    const setError = (field, on) => {
      const err = document.getElementById(field.getAttribute('aria-describedby'));
      field.setAttribute('aria-invalid', on ? 'true' : 'false');
      if (err) err.hidden = !on;
    };
    Object.values(fields).forEach((f) => f.addEventListener('input', () => { if (f.value.trim()) setError(f, false); }));
    Object.values(fields).forEach((f) => f.addEventListener('change', () => { if (f.value.trim()) setError(f, false); }));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let firstBad = null;
      Object.values(fields).forEach((f) => {
        const bad = !f.value.trim();
        setError(f, bad);
        if (bad && !firstBad) firstBad = f;
      });
      if (firstBad) { firstBad.focus(); return; }

      const name = fields.name.value.trim();
      const what = fields.what.value.trim();
      const story = form.elements.story.value.trim();
      const lines = [
        'Hola La Barbera, quiero postular a La Barbera al Rescate.',
        `Me llamo ${name}.`,
        `Qué pasó: ${what}.`,
      ];
      if (story) lines.push(`Mi historia: ${story}`);
      lines.push('Les envío la foto de mi corte por aquí.');

      window.open(waURL(lines.join('\n')), '_blank', 'noopener');
      done.hidden = false;
    });
  }
})();
