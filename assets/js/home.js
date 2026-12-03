/* Homepage only: the 3D work carousel and the sticky websites wheel.
   Loaded before site.js so the carousel's cloned cards get the normal click handlers. */
(function () {
  'use strict';

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Run a frame callback only while an element is on screen */
  function whileVisible(el, frame) {
    let id = 0;
    let last = 0;
    const tick = (t) => {
      frame(Math.min(0.05, (t - last) / 1000 || 0));
      last = t;
      id = requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id);
      if (e.isIntersecting) { last = performance.now(); id = requestAnimationFrame(tick); }
    }, { rootMargin: '100px' }).observe(el);
  }

  /* ─── Work carousel ──────────────────────────────────────── */
  function initRing() {
    const ring = document.querySelector('#work .work-grid');
    if (!ring) return;

    // Pose of a card 0…6 places from the centre, in card widths (measured from the reference video)
    const X = [0, 1.104, 1.866, 2.638, 3.412, 4.184, 4.91];
    const Z = [0, -1.318, -2.181, -2.944, -3.858, -4.866, -5.638];
    const R = [0, 50, 82, 91, 92, 91, 90];
    const O = [1, 1, 1, 1, 0.8, 0.5, 0];
    const VIEW = 2.08; // viewing distance

    // Smooth curve through the poses; `odd` values change sign on the other side of the centre
    const along = (a, d, odd) => {
      const i = Math.min(a.length - 2, Math.floor(d));
      const t = d - i;
      const p0 = i ? a[i - 1] : (odd ? -a[1] : a[1]);
      const p1 = a[i];
      const p2 = a[i + 1];
      const p3 = i + 2 < a.length ? a[i + 2] : 2 * p2 - p1;
      return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
    };

    const originals = [...ring.querySelectorAll('.work-card')];
    const n = originals.length;
    originals.forEach((c) => c.classList.remove('reveal'));
    // A second set fills the far ends of the loop
    originals.forEach((c) => {
      const copy = c.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.tabIndex = -1;
      ring.appendChild(copy);
    });
    const cards = [...ring.querySelectorAll('.work-card')];
    const total = cards.length;
    ring.classList.add('ring');

    const caption = document.createElement('button');
    caption.type = 'button';
    caption.className = 'ring-caption';
    caption.tabIndex = -1;
    caption.setAttribute('aria-hidden', 'true');
    ring.after(caption);

    let pos = 0;          // which card is in the centre (fractional while moving)
    let target = null;    // card to settle on after a drag, click or key press
    let shown = -1;
    let width = 0;
    let drag = null;
    let moved = false;
    let held = false;     // keyboard user is on a card
    let rest = 0;

    const offset = (i) => {
      const d = (((i - pos) % total) + total) % total;
      return d > total / 2 ? d - total : d;
    };
    const measure = () => { width = cards[0].offsetWidth; };
    measure();
    window.addEventListener('resize', () => { measure(); draw(); });

    function draw() {
      cards.forEach((card, i) => {
        const o = offset(i);
        const d = Math.min(6, Math.abs(o));
        const side = o < 0 ? -1 : 1;
        const x = along(X, d, true);
        const z = along(Z, d);
        const r = along(R, d, true);
        const a = (r * Math.PI) / 180;
        // Past edge-on we would see the back of the card: flip it so its text stays readable
        const back = -x * Math.sin(a) + (VIEW - z) * Math.cos(a) < 0;
        card.style.transform = `perspective(${VIEW * width}px) translate3d(${side * x * width}px,0,${z * width}px) rotateY(${side * r}deg)${back ? ' scaleX(-1)' : ''}`;
        card.style.zIndex = 100 - Math.round(d * 10);
        card.style.opacity = clamp(along(O, d), 0, 1);
        card.style.pointerEvents = d < 2.6 ? '' : 'none';
      });
      const c = ((Math.round(pos) % total) + total) % total;
      if (c % n !== shown) {
        shown = c % n;
        const body = originals[shown].querySelector('.work-card-body').cloneNode(true);
        caption.replaceChildren(...body.children);
      }
    }

    const goTo = (i) => { target = pos + offset(i); };

    whileVisible(ring, (dt) => {
      if (drag) return;
      if (target !== null) {
        pos += (target - pos) * (1 - Math.exp(-dt * 6));
        if (Math.abs(target - pos) < 0.002) { pos = target; target = null; rest = 1.2; }
      } else if (rest > 0) {
        rest -= dt;
        return;
      } else if (!calm && !held) {
        // Slow loop that lingers while a card faces the front
        pos += dt * 0.42 * (1 - 0.85 * Math.cos(pos * 2 * Math.PI));
      } else return;
      draw();
    });
    draw();

    ring.addEventListener('dragstart', (e) => e.preventDefault());
    ring.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      moved = held = false;
      drag = { id: e.pointerId, x: e.clientX, pos, v: 0, lx: e.clientX, lt: e.timeStamp };
    });
    ring.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 6) {
        moved = true;
        target = null;
        ring.setPointerCapture(e.pointerId);
      }
      if (!moved) return;
      const dt = Math.max(1, e.timeStamp - drag.lt);
      drag.v = 0.6 * drag.v + 0.4 * ((e.clientX - drag.lx) / dt);
      drag.lx = e.clientX;
      drag.lt = e.timeStamp;
      pos = drag.pos - dx / (width * 0.8);
      draw();
    });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const flick = e.timeStamp - drag.lt < 80 ? (drag.v * 220) / width : 0;
      if (moved) target = Math.round(pos - clamp(flick, -2, 2));
      drag = null;
    };
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);

    // A drag never opens a card; clicking a side card brings it to the front first
    ring.addEventListener('click', (e) => {
      const i = cards.indexOf(e.target.closest('.work-card'));
      const side = i >= 0 && Math.abs(offset(i)) > 0.5;
      if (moved || side) {
        e.preventDefault();
        e.stopPropagation();
        if (side && !moved) goTo(i);
      }
      moved = false;
    }, true);

    ring.addEventListener('focusin', (e) => {
      const i = cards.indexOf(e.target);
      if (i < 0 || !e.target.matches(':focus-visible')) return;
      held = true;
      goTo(i);
    });
    ring.addEventListener('focusout', () => { held = false; });
    caption.addEventListener('click', () => {
      const i = ((Math.round(pos) % total) + total) % total;
      target = Math.round(pos);
      pos = target;
      draw();
      cards[i].click();
    });
  }

  /* ─── Websites wheel ─────────────────────────────────────── */
  function initWheel() {
    const track = document.querySelector('.web-track');
    if (!track) return;
    const wheel = track.querySelector('.web-wheel');
    const links = [...wheel.querySelectorAll('a')];
    const laptop = track.querySelector('.site-laptop');
    const screens = [...track.querySelectorAll('.site-screen img')];
    const n = links.length;
    const STEP = 14; // degrees between names
    const REACH = 5; // names visible above and below

    // Repeat the names so the arc is full at the first and last site
    const items = links.map((el, i) => ({ el, i }));
    for (let k = 1; k <= REACH; k++) {
      [-k, n - 1 + k].forEach((i) => {
        const el = document.createElement('span');
        el.setAttribute('aria-hidden', 'true');
        el.textContent = links[((i % n) + n) % n].querySelector('b').textContent;
        wheel.appendChild(el);
        items.push({ el, i });
      });
    }

    let cur = -1;
    let active = -1;
    const length = () => track.offsetHeight - window.innerHeight;
    const wanted = () => {
      const p = clamp(-track.getBoundingClientRect().top / length(), 0, 1) * (n - 1);
      const i = Math.floor(p);
      const t = clamp((p - i - 0.2) / 0.6, 0, 1); // each site holds still for a moment
      return i + t * t * (3 - 2 * t);
    };

    function draw() {
      items.forEach(({ el, i }) => {
        const d = i - cur;
        const off = Math.abs(d);
        el.style.transform = `translateY(-50%) rotate(${d * STEP}deg) translateX(var(--radius))`;
        el.style.opacity = off < 1 ? 1 - 0.55 * off : clamp(0.45 - (off - 1) * 0.11, 0, 1);
        el.style.visibility = off > REACH ? 'hidden' : '';
      });
      const a = clamp(Math.round(cur), 0, n - 1);
      if (a === active) return;
      active = a;
      links.forEach((l, i) => l.classList.toggle('is-active', i === a));
      screens.forEach((s, i) => s.classList.toggle('is-active', i === a));
      laptop.href = links[a].getAttribute('href');
      laptop.setAttribute('aria-label', 'See ' + links[a].querySelector('b').textContent);
    }

    whileVisible(track, (dt) => {
      const w = wanted();
      if (cur < 0 || calm) cur = w;
      else if (Math.abs(w - cur) < 0.0005) { if (cur === w) return; cur = w; }
      else cur += (w - cur) * (1 - Math.exp(-dt * 12));
      draw();
    });
    cur = wanted();
    draw();

    const scrollToSite = (i) => {
      const y = track.getBoundingClientRect().top + window.scrollY + (i / (n - 1)) * length();
      if (window.lenis) window.lenis.scrollTo(y, { duration: 0.9 });
      else window.scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
    };
    links.forEach((l, i) => {
      l.addEventListener('click', (e) => {
        if (i === active) return; // the name at the front opens its page
        e.preventDefault();
        scrollToSite(i);
      });
      l.addEventListener('focus', () => { if (l.matches(':focus-visible')) scrollToSite(i); });
    });
  }

  initRing();
  initWheel();
})();
