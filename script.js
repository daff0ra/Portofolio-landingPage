(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';

  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------
     Experience rows: open and close
     --------------------------------------------------------- */
  document.querySelectorAll('.row__head').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      document.getElementById(btn.getAttribute('aria-controls')).classList.toggle('is-open', !open);
    });
  });

  /* ---------------------------------------------------------
     Copy email address
     --------------------------------------------------------- */
  var copyBtn = document.querySelector('[data-copy]');
  var statusEl = document.querySelector('.contact__status');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var address = copyBtn.getAttribute('data-copy');
      var done = function () { statusEl.textContent = 'Email address copied.'; };
      var fail = function () { statusEl.textContent = 'Couldn’t copy. The address is ' + address + '.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(address).then(done, fail);
      } else {
        fail();
      }
    });
  }

  if (!hasGsap) return;
  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger, window.SplitText);
  var ScrollTrigger = window.ScrollTrigger;

  /* ---------------------------------------------------------
     Smooth scrolling
     --------------------------------------------------------- */
  if (!reduceMotion && typeof window.Lenis !== 'undefined') {
    var lenis = new window.Lenis({ anchors: { offset: -90 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------------------------------------------------------
     Variable-width type: split into characters
     --------------------------------------------------------- */
  var WIDE = 112, NARROW = 62;
  var heroChars = [];
  var contactChars = [];

  function splitFlex(selector) {
    var out = [];
    document.querySelectorAll(selector + ' [data-flex]').forEach(function (line) {
      var split = new window.SplitText(line, { type: 'chars', charsClass: 'char' });
      out = out.concat(split.chars);
    });
    return out;
  }

  document.fonts.ready.then(function () {
    heroChars = splitFlex('.hero__name');
    contactChars = splitFlex('.contact__title');
    gsap.set(heroChars.concat(contactChars), { '--wdth': WIDE });

    if (reduceMotion) return;

    // Hero entrance: each letter unfolds from narrow to wide.
    gsap.fromTo(heroChars, { '--wdth': NARROW, yPercent: 40, opacity: 0 }, {
      '--wdth': WIDE,
      yPercent: 0,
      opacity: 1,
      duration: 1.1,
      ease: 'expo.out',
      stagger: 0.035,
      delay: 0.15
    });
    gsap.from('.hero__intro, .hero__actions', {
      y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.6
    });
    gsap.from('.hero__card', {
      y: 60, rotation: 12, opacity: 0, duration: 1.1, ease: 'back.out(1.6)', delay: 0.35
    });

    // The name reacts to the cursor: letters near it draw in narrow.
    if (finePointer) {
      var setters = heroChars.map(function (c) {
        return gsap.quickTo(c, '--wdth', { duration: 0.6, ease: 'power3.out' });
      });
      var hero = document.querySelector('.hero');
      hero.addEventListener('pointermove', function (e) {
        heroChars.forEach(function (c, i) {
          var r = c.getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2);
          var dy = e.clientY - (r.top + r.height / 2);
          var d = Math.sqrt(dx * dx + dy * dy);
          var f = Math.max(0, 1 - d / 320);
          setters[i](WIDE - (WIDE - NARROW) * f * f);
        });
      });
      hero.addEventListener('pointerleave', function () {
        setters.forEach(function (s) { s(WIDE); });
      });
    }

    // Contact headline: widens as it scrolls into view.
    gsap.fromTo(contactChars, { '--wdth': NARROW }, {
      '--wdth': WIDE,
      ease: 'none',
      stagger: 0.02,
      scrollTrigger: { trigger: '.contact', start: 'top 85%', end: 'top 25%', scrub: 1 }
    });

    ScrollTrigger.refresh();
  });

  /* ---------------------------------------------------------
     Portrait card tilts toward the cursor
     --------------------------------------------------------- */
  var card = document.querySelector('[data-tilt]');
  if (card && finePointer && !reduceMotion) {
    gsap.set(card, { rotation: 3, transformPerspective: 900 });
    var rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    var ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    document.querySelector('.hero').addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      var py = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      ry(px * 22);
      rx(-py * 22);
    });
  }

  /* ---------------------------------------------------------
     Marquee: loops, and speeds up with scroll velocity
     --------------------------------------------------------- */
  var track = document.querySelector('.marquee__track');
  if (track && !reduceMotion) {
    var loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
    var direction = 1;
    ScrollTrigger.create({
      trigger: '.marquee',
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: function (self) {
        direction = self.direction;
        var boost = Math.min(6, 1 + Math.abs(self.getVelocity()) / 350);
        gsap.to(loop, { timeScale: boost * direction, duration: 0.2, overwrite: true });
        gsap.to(loop, { timeScale: direction, duration: 1.2, delay: 0.2, ease: 'power2.out' });
      }
    });
  }

  /* ---------------------------------------------------------
     Thesis: a simulated self-training loop
     --------------------------------------------------------- */
  var svg = document.querySelector('.viz__svg');
  if (svg) {
    var NS = 'http://www.w3.org/2000/svg';
    var AMBER = '#ffb300', SKY = '#a9dcff', PAPER = '#fff4e6';

    // Seeded random numbers, so the picture is the same for everyone.
    var seed = 7;
    function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

    var COLS = 14, ROWS = 14, GAP = 400 / (COLS + 1);
    var points = [];
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var pos = rand() > 0.45;
        var conf = Math.pow(rand(), 0.7);            // model confidence after round 1
        var seedLabel = rand() < 0.08;               // hand-labeled
        var el = document.createElementNS(NS, 'circle');
        el.setAttribute('cx', (GAP * (x + 1) + (rand() - 0.5) * GAP * 0.5).toFixed(1));
        el.setAttribute('cy', (GAP * (y + 1) + (rand() - 0.5) * GAP * 0.5).toFixed(1));
        el.setAttribute('r', 4);
        el.setAttribute('fill', pos ? AMBER : SKY);
        el.setAttribute('fill-opacity', 0);
        el.setAttribute('stroke', PAPER);
        el.setAttribute('stroke-opacity', 0.35);
        el.setAttribute('stroke-width', 1.5);
        svg.appendChild(el);
        points.push({ el: el, conf: conf, conf2: Math.min(1, conf + 0.14), seed: seedLabel });
      }
    }

    var countEl = document.querySelector('[data-count]');
    var thrEl = document.querySelector('[data-thr]');
    document.querySelector('[data-total]').textContent = points.length;
    var counter = { n: 0 };

    var states = {
      seed:    { thr: null, labeled: function (p) { return p.seed; }, guess: false },
      predict: { thr: null, labeled: function (p) { return p.seed; }, guess: true, c: 'conf' },
      round1:  { thr: 0.9,  labeled: function (p) { return p.seed || p.conf > 0.9; }, guess: true, c: 'conf' },
      round2:  { thr: 0.78, labeled: function (p) { return p.seed || p.conf2 > 0.78; }, guess: true, c: 'conf2' },
      explain: { thr: 0.78, labeled: function (p) { return p.seed || p.conf2 > 0.78; }, guess: false, c: 'conf2', dim: true }
    };

    function show(name) {
      var s = states[name];
      var n = 0;
      var d = reduceMotion ? 0 : 0.6;
      points.forEach(function (p, i) {
        var on = s.labeled(p);
        if (on) n++;
        var attrs;
        if (on) {
          attrs = { r: 5.5, 'fill-opacity': 1, 'stroke-opacity': 0 };
        } else if (s.guess) {
          attrs = { r: 4, 'fill-opacity': 0.12 + 0.4 * p[s.c], 'stroke-opacity': 0 };
        } else {
          attrs = { r: 4, 'fill-opacity': 0, 'stroke-opacity': s.dim ? 0.15 : 0.35 };
        }
        gsap.to(p.el, { attr: attrs, duration: d, delay: reduceMotion ? 0 : (i % COLS) * 0.012, ease: 'power2.out', overwrite: true });
      });
      gsap.to(counter, {
        n: n, duration: d, ease: 'power2.out', overwrite: true,
        onUpdate: function () { countEl.textContent = Math.round(counter.n); }
      });
      thrEl.textContent = s.thr === null ? 'none' : s.thr.toFixed(2);
    }

    var steps = Array.prototype.slice.call(document.querySelectorAll('.step'));
    var current = -1;
    function activate(i) {
      i = Math.max(0, i);
      if (i === current) return;
      current = i;
      steps.forEach(function (st, j) { st.classList.toggle('is-active', j === i); });
      show(steps[i].getAttribute('data-step'));
    }

    activate(0);
    steps.forEach(function (st, i) {
      ScrollTrigger.create({
        trigger: st.querySelector('h3'),
        start: 'top 78%',
        onEnter: function () { activate(i); },
        onLeaveBack: function () { activate(i - 1); }
      });
    });
  }

  /* ---------------------------------------------------------
     Work: cards travel sideways while the section is pinned
     --------------------------------------------------------- */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', function () {
    var workTrack = document.querySelector('.work__track');
    workTrack.classList.add('is-pinned');
    var distance = function () { return Math.max(0, workTrack.scrollWidth - window.innerWidth); };
    gsap.to(workTrack, {
      x: function () { return -distance(); },
      ease: 'none',
      scrollTrigger: {
        trigger: '.work',
        start: 'top top',
        end: function () { return '+=' + distance(); },
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true
      }
    });
    return function () { workTrack.classList.remove('is-pinned'); };
  });

  // Gentle rise-in for section titles; content is visible without it.
  if (!reduceMotion) {
    gsap.utils.toArray('.section-title').forEach(function (t) {
      gsap.from(t, {
        y: 40, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: t, start: 'top 85%', once: true }
      });
    });
  }
})();
