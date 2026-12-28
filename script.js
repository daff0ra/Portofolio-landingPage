(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- Footer year ---------- */
  var year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Mobile menu ---------- */
  var toggle = $('.menu-toggle');
  var nav = $('#site-nav');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    // Close after choosing a link, on Escape, or when the layout goes back to desktop.
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  /* ---------- Active nav link while scrolling ---------- */
  var links = $$('.site-nav__list a');
  var sections = links.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        links.forEach(function (a) {
          if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = $$('.reveal');
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    // Stagger siblings slightly so grids ripple in.
    reveals.forEach(function (el) {
      var siblings = $$('.reveal', el.parentElement);
      el.style.transitionDelay = Math.min(siblings.indexOf(el), 4) * 70 + 'ms';
    });
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-visible');
        revealer.unobserve(el);
        // Hand transitions back to the element's own hover styles once it has arrived.
        setTimeout(function () {
          el.classList.remove('reveal', 'is-visible');
          el.style.transitionDelay = '';
        }, 900);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { revealer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.remove('reveal'); });
  }

  /* ---------- Eyes that follow the pointer ---------- */
  var eyeBox = $('.eye-box');
  var pupils = $$('.eye-pupil');

  if (eyeBox && pupils.length && !reduceMotion.matches) {
    var eyesVisible = false;
    var frame = null;
    var pointer = { x: 0, y: 0 };

    function lookAt() {
      frame = null;
      pupils.forEach(function (pupil) {
        var r = pupil.getBoundingClientRect();
        var dx = (pointer.x - (r.left + r.width / 2)) / 95;
        var dy = (pointer.y - (r.top + r.height / 2)) / 95;
        var x = Math.max(-1, Math.min(1, dx)) * 25;
        var y = Math.max(-1, Math.min(1, dy)) * 21;
        pupil.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
      });
    }

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || !eyesVisible) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!frame) frame = requestAnimationFrame(lookAt);
    }, { passive: true });

    window.addEventListener('blur', function () {
      pupils.forEach(function (p) { p.style.transform = ''; });
    });

    // Blink and change expression only while the eyes are on screen.
    var expressions = ['is-curious', 'is-surprised', ''];
    var exprIndex = 0;
    var exprTimer = null;
    var blinkTimer = null;

    function blink() {
      blinkTimer = setTimeout(function () {
        eyeBox.classList.add('is-blinking');
        setTimeout(function () {
          eyeBox.classList.remove('is-blinking');
          if (eyesVisible) blink();
        }, 150);
      }, 1800 + Math.random() * 1800);
    }

    function start() {
      if (exprTimer) return;
      exprTimer = setInterval(function () {
        eyeBox.classList.remove('is-curious', 'is-surprised');
        if (expressions[exprIndex]) eyeBox.classList.add(expressions[exprIndex]);
        exprIndex = (exprIndex + 1) % expressions.length;
      }, 2200);
      blink();
    }

    function stop() {
      clearInterval(exprTimer);
      clearTimeout(blinkTimer);
      exprTimer = null;
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        eyesVisible = entries[0].isIntersecting;
        if (eyesVisible) start(); else stop();
      }).observe(eyeBox);
    } else {
      eyesVisible = true;
      start();
    }
  }

  /* ---------- Contact form ---------- */
  var form = $('#contact-form');
  if (!form) return;

  var submit = $('.form__submit', form);
  var status = $('.form__status', form);
  var submitLabel = submit.innerHTML;

  var rules = {
    'f-email': function (v) { return /^\S+@\S+\.\S+$/.test(v); },
    'f-msg': function (v) { return v.length > 0; }
  };

  function validate() {
    var firstInvalid = null;
    Object.keys(rules).forEach(function (id) {
      var input = document.getElementById(id);
      var ok = rules[id](input.value.trim());
      input.closest('.field').classList.toggle('is-invalid', !ok);
      input.setAttribute('aria-invalid', String(!ok));
      if (!ok && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  function setStatus(text, isError) {
    status.textContent = text;
    status.classList.toggle('is-error', !!isError);
  }

  form.addEventListener('input', function (e) {
    var field = e.target.closest('.field');
    if (field && field.classList.contains('is-invalid')) {
      field.classList.remove('is-invalid');
      e.target.removeAttribute('aria-invalid');
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) {
      setStatus('Please fix the highlighted fields.', true);
      return;
    }

    var data = new FormData(form);
    var topic = data.get('topic');
    var name = (data.get('name') || '').trim();
    var email = data.get('email').trim();
    var message = data.get('message').trim();
    var endpoint = form.dataset.endpoint;

    // Option A: a form service (e.g. Formspree) when data-endpoint is set.
    if (endpoint) {
      submit.disabled = true;
      submit.textContent = 'Sending…';
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: data
      }).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        form.reset();
        setStatus('Thanks! Your message is on its way — I’ll get back to you soon.');
      }).catch(function () {
        setStatus('Something went wrong. Please email me directly at ' + form.dataset.email + '.', true);
      }).then(function () {
        submit.disabled = false;
        submit.innerHTML = submitLabel;
      });
      return;
    }

    // Option B (default): open the visitor's email app with everything filled in.
    var subject = '[' + topic + '] ' + (name ? 'from ' + name : 'via karsa.space');
    var body = message + '\n\n— ' + (name || 'Someone') + ' (' + email + ')';
    window.location.href = 'mailto:' + form.dataset.email +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
    setStatus('Your email app should open with the message ready to send. If nothing happens, write to ' + form.dataset.email + '.');
  });
})();
