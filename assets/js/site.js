/* ============================================================
   SwizzZ Portfolio — site.js
   Lightweight, scroll-friendly interactions. Only transform/opacity
   are animated; no scroll hijacking, no per-frame layout reads.
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HEADER_OFFSET = -88;

  /* ─── Smooth scroll (Lenis, falls back to native) ─────────── */
  let lenis = null;
  function initSmoothScroll() {
    if (reduceMotion || typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({
      lerp: 0.11,
      wheelMultiplier: 1,
      smoothWheel: true,
      syncTouch: false,
    });
    window.lenis = lenis;
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  function lockScroll(lock) {
    if (lenis) lock ? lenis.stop() : lenis.start();
    document.documentElement.style.overflow = lock ? 'hidden' : '';
  }

  function scrollToTarget(target) {
    if (lenis) lenis.scrollTo(target, { offset: HEADER_OFFSET, duration: 1.2 });
    else {
      const y = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET;
      window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  /* ─── Anchor links ────────────────────────────────────────── */
  function initAnchors() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (id === '#' || id.length < 2) return;
      const target = id === '#top' ? 0 : document.querySelector(id);
      if (target === null) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(target);
      history.replaceState(null, '', id);
    });
  }

  /* ─── Header (scrolled state, mobile drawer, active link) ── */
  const header = $('#site-header');
  const menuBtn = $('#menu-btn');

  function closeMenu() {
    if (!header) return;
    header.classList.remove('is-open');
    menuBtn && menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn && menuBtn.setAttribute('aria-label', 'Open menu');
  }

  function initHeader() {
    if (!header) return;

    // Scrolled state via a sentinel: no scroll listener needed
    const sentinel = document.createElement('div');
    sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none;';
    document.body.prepend(sentinel);
    new IntersectionObserver(([entry]) => {
      header.classList.toggle('is-scrolled', !entry.isIntersecting);
    }).observe(sentinel);

    menuBtn && menuBtn.addEventListener('click', () => {
      const open = !header.classList.contains('is-open');
      header.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });

    document.addEventListener('click', (e) => {
      if (header.classList.contains('is-open') && !header.contains(e.target)) closeMenu();
    });

    // Highlight the nav link of the section in view
    const links = $$('.nav-links a[href^="#"]');
    const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
    if (!sections.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  /* ─── Scroll reveal + counters + skill bars ──────────────── */
  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach((el) => el.classList.add('is-in'));
      $$('[data-count]').forEach((el) => setCount(el, +el.dataset.count));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-in');
        $$('[data-count]', el).forEach(countUp);
        // Once revealed, drop the reveal classes so hover transforms work normally
        const done = (ev) => {
          if (ev.target !== el || ev.propertyName !== 'transform') return;
          el.removeEventListener('transitionend', done);
          el.classList.remove('reveal');
        };
        el.addEventListener('transitionend', done);
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  }

  function setCount(el, value) {
    const suffix = el.querySelector('em');
    el.firstChild.nodeValue = String(value);
    if (suffix && !el.contains(suffix)) el.appendChild(suffix);
  }

  function countUp(el) {
    const end = +el.dataset.count;
    const dur = 1400;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      setCount(el, Math.round(end * eased));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ─── Scroll-linked text band ────────────────────────────── */
  function initBand() {
    const track = $('#band-track');
    if (!track || reduceMotion) return;
    const section = track.parentElement;
    let visible = false;
    let ticking = false;
    let overflow = 0;

    const measure = () => { overflow = Math.max(0, track.scrollWidth - section.clientWidth); };
    const update = () => {
      ticking = false;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      const travel = Math.min(overflow, (vh + rect.height) * 0.6);
      const x = -travel + progress * travel;
      track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    };
    const onScroll = () => {
      if (visible && !ticking) { ticking = true; requestAnimationFrame(update); }
    };

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { measure(); onScroll(); }
    }, { rootMargin: '120px 0px' }).observe(section);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { measure(); onScroll(); }, { passive: true });
    document.fonts && document.fonts.ready.then(() => { measure(); update(); });
    measure();
    update();
  }

  /* ─── Clothesline gallery ────────────────────────────────── */
  function initClothesline() {
    const stage = $('#line-stage');
    const canvas = $('#line-canvas');
    if (!stage || !canvas) return;

    const CANVAS_W = 1288;
    const LINE_SAG = 170;
    const CARD_W = 177;
    const CARD_H = 181;
    const PEG_DROP = 16;
    const CANVAS_H = LINE_SAG + PEG_DROP + CARD_H + 40;
    const MOBILE_MIN_SCALE = 0.52;
    const MOBILE_CROP_TOP = 85;
    const LINE_W = 1326;
    const LINE_LEFT = CANVAS_W * 0.51 - LINE_W / 2;
    const SAG_CTRL = 167.618 / 303.5;

    const cubic = (p0, p1, p2, p3, t) => {
      const u = 1 - t;
      return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    };
    const lineYAt = (cx) => {
      const x = cx - LINE_LEFT;
      const xr = x >= LINE_W / 2 ? x : LINE_W - x;
      let lo = 0, hi = 1;
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (cubic(1326, 1326, 1029.165, 663, mid) > xr) lo = mid; else hi = mid;
      }
      return cubic(0, LINE_SAG * SAG_CTRL, LINE_SAG, LINE_SAG, (lo + hi) / 2);
    };

    canvas.style.width = CANVAS_W + 'px';
    canvas.style.height = CANVAS_H + 'px';

    const svg = $('#line-svg');
    svg.setAttribute('viewBox', `0 0 ${LINE_W} ${LINE_SAG}`);
    svg.style.cssText = `left:51%;width:${LINE_W}px;height:${LINE_SAG}px;transform:translateX(-50%)`;
    $('#line-path').setAttribute('d', `M 1326 0 C 1326 ${LINE_SAG * SAG_CTRL} 1029.165 ${LINE_SAG} 663 ${LINE_SAG} C 296.835 ${LINE_SAG} 0 ${LINE_SAG * SAG_CTRL} 0 0`);

    $$('.hanger', canvas).forEach((h) => {
      const cx = +h.dataset.cx;
      const [hr, hx, hy] = h.dataset.hover.split(',').map(Number);
      h.style.width = CARD_W + 'px';
      h.style.height = CARD_H + 'px';
      h.style.left = cx - CARD_W / 2 + 'px';
      h.style.top = lineYAt(cx) + PEG_DROP + 'px';
      h.style.setProperty('--rest', h.dataset.rest + 'deg');
      h.style.setProperty('--hr', hr + 'deg');
      h.style.setProperty('--hx', hx + 'px');
      h.style.setProperty('--hy', hy + 'px');
    });

    const fit = () => {
      const fitScale = stage.clientWidth / CANVAS_W;
      const scale = Math.min(1, Math.max(MOBILE_MIN_SCALE, fitScale));
      const crop = fitScale < MOBILE_MIN_SCALE ? MOBILE_CROP_TOP : 0;
      stage.style.height = (CANVAS_H - crop) * scale + 'px';
      stage.style.overflow = crop ? 'hidden' : '';
      canvas.style.transform = `translateX(-50%) scale(${scale}) translateY(${-crop}px)`;
    };
    fit();
    new ResizeObserver(fit).observe(stage);
  }

  /* ─── Modals ──────────────────────────────────────────────── */
  let openModalEl = null;
  let lastFocus = null;

  function openModal(modal) {
    if (!modal) return;
    if (openModalEl && openModalEl !== modal) closeModal(openModalEl, true);
    lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    openModalEl = modal;
    lockScroll(true);
    const focusable = modal.querySelector('input, select, textarea, .modal-close');
    focusable && setTimeout(() => focusable.focus({ preventScroll: true }), 60);
  }

  function closeModal(modal, keepLock) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (openModalEl === modal) openModalEl = null;
    if (!keepLock) {
      lockScroll(false);
      lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
    }
  }

  function initModals() {
    $$('.modal').forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('[data-close]')) closeModal(modal);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (openModalEl) closeModal(openModalEl);
        else closeMenu();
      }
      if (openModalEl && openModalEl.id === 'lightbox') {
        if (e.key === 'ArrowRight') lbStep(1);
        if (e.key === 'ArrowLeft') lbStep(-1);
      }
    });
  }

  /* Hire modal + WhatsApp */
  function initHire() {
    const modal = $('#hire-modal');
    if (!modal) return;
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-hire]');
      if (!btn) return;
      e.preventDefault();
      closeMenu();
      openModal(modal);
    });

    const form = $('#hire-form');
    form && form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (id) => ($(id).value || '').trim();
      const message = [
        'Hello Suganesh,',
        '',
        `Name: ${v('#hire-name')}`,
        `Phone: ${v('#hire-phone')}`,
        `Email: ${v('#hire-email') || 'Not provided'}`,
        `Design Type: ${v('#hire-type')}`,
        '',
        'Project Details:',
        v('#hire-details'),
        '',
        'I would like to discuss this project.',
      ].join('\n');
      window.open(`https://wa.me/917305290305?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
      form.reset();
      closeModal(modal);
    });
  }

  /* Project modal */
  const PROJECTS = {
    packaging: {
      kicker: 'Packaging',
      title: 'Packaging Design',
      img: 'THumbnail/thumb_packaging.jpg',
      year: '2024', client: 'Product Brands', role: 'Packaging Designer',
      desc: 'Custom product labels, box wraps and packaging systems that command shelf presence — clear hierarchy, premium finishes and a memorable unboxing experience.',
    },
    flyer: {
      kicker: 'Print Design',
      title: 'Flyer Design',
      img: 'THumbnail/thumb_flyer.jpg',
      year: '2024', client: 'Events & Businesses', role: 'Graphic Designer',
      desc: 'Print and digital flyers for events, promotions and business announcements. Bold hierarchy and confident composition that grabs attention in a single glance.',
    },
    uiux: {
      kicker: 'UI / UX',
      title: 'UI / UX Design',
      img: 'THumbnail/thumb_uiux.jpg',
      year: '2024', client: 'Tech Start-ups', role: 'UI/UX Designer',
      desc: 'User-centred, responsive web and app interfaces with clean layouts, intuitive navigation and a consistent visual language — designed to look great and convert.',
    },
  };

  function initProjects() {
    const modal = $('#project-modal');
    if (!modal) return;
    $$('[data-project]').forEach((card) => {
      card.addEventListener('click', () => {
        const p = PROJECTS[card.dataset.project];
        if (!p) return;
        const img = $('.pm-img img', modal);
        img.src = p.img;
        img.alt = p.title;
        $('.pm-kicker', modal).textContent = p.kicker;
        $('#pm-title', modal).textContent = p.title;
        $('.pm-year', modal).textContent = p.year;
        $('.pm-client', modal).textContent = p.client;
        $('.pm-role', modal).textContent = p.role;
        $('.pm-desc', modal).textContent = p.desc;
        openModal(modal);
      });
    });
  }

  /* Lightbox for any [data-gallery] group */
  let lbItems = [];
  let lbIndex = 0;
  const lightbox = $('#lightbox');

  function lbShow(i) {
    if (!lightbox || !lbItems.length) return;
    lbIndex = (i + lbItems.length) % lbItems.length;
    const src = lbItems[lbIndex];
    const img = $('img', lightbox);
    img.src = src.src;
    img.alt = src.alt;
    $('.lb-count', lightbox).textContent = `${lbIndex + 1} / ${lbItems.length}`;
    const multi = lbItems.length > 1;
    $$('.lb-nav', lightbox).forEach((b) => (b.style.display = multi ? '' : 'none'));
  }
  function lbStep(d) { lbShow(lbIndex + d); }

  function initLightbox() {
    if (!lightbox) return;
    $('.lb-prev', lightbox).addEventListener('click', () => lbStep(-1));
    $('.lb-next', lightbox).addEventListener('click', () => lbStep(1));

    document.addEventListener('click', (e) => {
      const group = e.target.closest('[data-gallery]');
      if (!group) return;
      const trigger = e.target.closest('button, a');
      if (!trigger || !group.contains(trigger)) return;
      const img = trigger.querySelector('img');
      if (!img) return;
      e.preventDefault();
      const imgs = $$('img', group);
      lbItems = imgs.map((im) => ({ src: im.currentSrc || im.src, alt: im.alt }));
      openModal(lightbox);
      lbShow(imgs.indexOf(img));
    });

    // Swipe on touch devices
    let sx = null;
    lightbox.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1);
      sx = null;
    }, { passive: true });
  }


  /* ─── Profile colour spotlight ───────────────────────────── */
  function initSpotlight() {
    const arch = $('#arch');
    if (!arch) return;
    let rect = null;
    let frame = 0;
    let px = 0, py = 0;
    const apply = () => {
      frame = 0;
      arch.style.setProperty('--mx', px + 'px');
      arch.style.setProperty('--my', py + 'px');
    };
    const move = (x, y) => {
      if (!rect) rect = arch.getBoundingClientRect();
      px = x - rect.left;
      py = y - rect.top;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const enter = (x, y) => { rect = arch.getBoundingClientRect(); move(x, y); arch.classList.add('is-spot'); };
    const leave = () => { arch.classList.remove('is-spot'); rect = null; };

    arch.addEventListener('pointerenter', (e) => enter(e.clientX, e.clientY));
    arch.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
    arch.addEventListener('pointerleave', leave);
    arch.addEventListener('pointercancel', leave);
    window.addEventListener('scroll', () => { rect = null; }, { passive: true });
  }


  /* ─── Hero grid glow around the cursor ───────────────────── */
  function initGridGlow() {
    const hero = $('.hero');
    if (!hero || !window.matchMedia('(hover: hover)').matches) return;
    let frame = 0, x = 0, y = 0;
    const apply = () => {
      frame = 0;
      hero.style.setProperty('--gx', x + 'px');
      hero.style.setProperty('--gy', y + 'px');
    };
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      hero.classList.add('is-glow');
      if (!frame) frame = requestAnimationFrame(apply);
    });
    hero.addEventListener('pointerleave', () => hero.classList.remove('is-glow'));
  }

  /* ─── Draggable hero pills ───────────────────────────────── */
  function initPills() {
    let z = 21;
    $$('.pile .pill').forEach((pill) => {
      let sx = 0, sy = 0, bx = 0, by = 0, id = null;
      pill.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        id = e.pointerId;
        try { pill.setPointerCapture(id); } catch (_) {}
        pill.style.animation = 'none';
        sx = e.clientX; sy = e.clientY;
        bx = parseFloat(pill.style.getPropertyValue('--dx')) || 0;
        by = parseFloat(pill.style.getPropertyValue('--dy')) || 0;
        pill.style.zIndex = ++z;
        pill.classList.add('is-dragging');
      });
      pill.addEventListener('pointermove', (e) => {
        if (e.pointerId !== id) return;
        pill.style.setProperty('--dx', bx + e.clientX - sx + 'px');
        pill.style.setProperty('--dy', by + e.clientY - sy + 'px');
      });
      const end = (e) => {
        if (e.pointerId !== id) return;
        id = null;
        pill.classList.remove('is-dragging');
      };
      pill.addEventListener('pointerup', end);
      pill.addEventListener('pointercancel', end);
    });
  }

  /* ─── Misc ────────────────────────────────────────────────── */
  function initYear() {
    $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
  }

  function init() {
    initSmoothScroll();
    initAnchors();
    initHeader();
    initReveal();
    initBand();
    initClothesline();
    initSpotlight();
    initPills();
    initGridGlow();
    initModals();
    initHire();
    initProjects();
    initLightbox();
    initYear();

    // Arriving with a hash (e.g. index.html#work from a gallery page)
    if (location.hash.length > 1) {
      const t = document.querySelector(location.hash);
      if (t) setTimeout(() => scrollToTarget(t), 120);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
