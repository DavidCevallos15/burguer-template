/* =========================================================
   BurgerFX — motor de animación del template (sin dependencias)
   - [data-reveal]        → añade [data-in] al entrar al viewport
   - [data-py|px|pr|ps]   → parallax (translate / rotate / scale) según
                            la posición de su [data-scene] o padre
   - [data-progress]      → expone --prog (0..1) y --pin (smoothstep) en CSS
   - [data-follow="id"]   → recorre un <path id> según --prog del contenedor
   - [data-pupil]         → pupilas que siguen al cursor
   - [data-trail-dot]     → estela de ingredientes detrás del cursor
   - [data-header]        → [data-scrolled] al salir del hero
   ========================================================= */
(function () {
  'use strict';
  var S = null;

  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function num(el, k) { var v = parseFloat(el.getAttribute(k)); return isNaN(v) ? 0 : v; }

  function scan() {
    if (!S) return;
    all('[data-reveal]').forEach(function (el) {
      if (el.__fx) return;
      el.__fx = 1;
      if (S.io) S.io.observe(el); else el.setAttribute('data-in', '');
    });
    S.par = all('[data-py],[data-px],[data-pr],[data-ps]').map(function (el) {
      return { el: el, anchor: el.closest('[data-scene]') || el.parentElement,
        py: num(el, 'data-py'), px: num(el, 'data-px'), pr: num(el, 'data-pr'), ps: num(el, 'data-ps') };
    });
    S.prog = all('[data-progress]');
    S.fol = all('[data-follow]').map(function (el) {
      return { el: el, path: document.getElementById(el.getAttribute('data-follow')), host: el.closest('[data-progress]'),
        spin: el.hasAttribute('data-spin') };
    });
    S.pupils = all('[data-pupil]');
    S.header = document.querySelector('[data-header]');
    S.first = document.querySelector('[data-scene]');
    S.dots = all('[data-trail-dot]');
    S.line = document.querySelector('[data-trail-line]');
    if (S.pts.length !== S.dots.length) {
      S.pts = S.dots.map(function () { return { x: S.mouse.x, y: S.mouse.y }; });
    }
  }

  function frame() {
    var H = window.innerHeight || document.documentElement.clientHeight || 800;

    // progreso por sección
    S.prog.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var v = S.reduce ? 0.6 : clamp((H - r.top) / (H + r.height), 0, 1);
      if (el.__p !== v) {
        el.__p = v;
        el.style.setProperty('--prog', v.toFixed(4));
        el.style.setProperty('--pin', smooth(0.12, 0.5, v).toFixed(4));
      }
    });

    if (!S.reduce) {
      // parallax
      S.par.forEach(function (p) {
        var r = p.anchor.getBoundingClientRect();
        if (r.bottom < -300 || r.top > H + 300) return;
        var c = clamp((r.top + r.height / 2 - H / 2) / (H / 2 + r.height / 2), -1, 1);
        if (p.px || p.py) p.el.style.translate = (c * p.px).toFixed(1) + 'px ' + (c * p.py).toFixed(1) + 'px';
        if (p.pr) p.el.style.rotate = (c * p.pr).toFixed(2) + 'deg';
        if (p.ps) p.el.style.scale = (1 + p.ps * (c + 1) / 2).toFixed(4);
      });

      // seguidores de ruta (avión, tomate...)
      S.fol.forEach(function (f) {
        if (!f.path || !f.path.getTotalLength) return;
        var svg = f.path.ownerSVGElement;
        var vb = svg.viewBox && svg.viewBox.baseVal;
        if (!vb || !vb.width) return;
        var sr = svg.getBoundingClientRect();
        var host = f.el.offsetParent || svg.parentElement;
        var hr = host.getBoundingClientRect();
        var v = f.host && typeof f.host.__p === 'number' ? f.host.__p : 0.5;
        var t = clamp((v - 0.12) / 0.76, 0, 1);
        var L = f.path.getTotalLength();
        var d = t * L;
        var a = f.path.getPointAtLength(d);
        var b = f.path.getPointAtLength(Math.min(L, d + 3));
        if (d + 3 > L) { b = a; a = f.path.getPointAtLength(Math.max(0, d - 3)); }
        var sx = sr.width / vb.width, sy = sr.height / vb.height;
        var x = sr.left - hr.left + (d + 3 > L ? b.x : a.x) * sx;
        var y = sr.top - hr.top + (d + 3 > L ? b.y : a.y) * sy;
        var ang = f.spin ? t * 720 : Math.atan2((b.y - a.y) * sy, (b.x - a.x) * sx) * 180 / Math.PI;
        f.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) rotate(' + ang.toFixed(1) + 'deg)';
      });
    }

    // header
    if (S.header && S.first) {
      var sc = S.first.getBoundingClientRect().top < -60;
      if (sc !== S.hs) { S.hs = sc; if (sc) S.header.setAttribute('data-scrolled', ''); else S.header.removeAttribute('data-scrolled'); }
    }

    if (!S.mouse.seen || S.reduce) return;

    // ojos
    S.pupils.forEach(function (p) {
      var e = p.parentElement.getBoundingClientRect();
      var dx = S.mouse.x - (e.left + e.width / 2), dy = S.mouse.y - (e.top + e.height / 2);
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var m = num(p, 'data-pupil') || 6, k = Math.min(1, dist / 260);
      p.style.translate = (dx / dist * m * k).toFixed(1) + 'px ' + (dy / dist * m * k).toFixed(1) + 'px';
    });

    // estela del cursor
    if (S.dots.length && S.fine) {
      var prev = S.mouse, pts = [S.mouse.x.toFixed(1) + ',' + S.mouse.y.toFixed(1)];
      for (var i = 0; i < S.pts.length; i++) {
        var q = S.pts[i], k2 = i === 0 ? 0.38 : 0.32;
        q.x += (prev.x - q.x) * k2; q.y += (prev.y - q.y) * k2;
        S.dots[i].style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px)';
        pts.push(q.x.toFixed(1) + ',' + q.y.toFixed(1));
        prev = q;
      }
      if (S.line) S.line.setAttribute('points', pts.join(' '));
    }
  }

  function loop() {
    if (!S) return;
    S.raf = requestAnimationFrame(loop);
    try { frame(); } catch (e) { /* no-op */ }
  }

  function mount() {
    if (S) { scan(); return; }
    var mm = window.matchMedia ? window.matchMedia.bind(window) : function () { return { matches: false }; };
    S = { reduce: mm('(prefers-reduced-motion: reduce)').matches, fine: mm('(pointer: fine)').matches,
      raf: 0, io: null, par: [], prog: [], fol: [], pupils: [], dots: [], pts: [], line: null,
      header: null, first: null, hs: null, mouse: { x: -300, y: -300, seen: false } };
    if ('IntersectionObserver' in window && !S.reduce) {
      S.io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.setAttribute('data-in', ''); S.io.unobserve(en.target); }
        });
      }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
    }
    S.onMove = function (e) {
      S.mouse.x = e.clientX; S.mouse.y = e.clientY;
      if (!S.mouse.seen) {
        S.mouse.seen = true;
        S.pts.forEach(function (p) { p.x = e.clientX; p.y = e.clientY; });
        document.documentElement.setAttribute('data-cursor', '');
      }
    };
    window.addEventListener('pointermove', S.onMove, { passive: true });
    scan();
    loop();
  }

  function unmount() {
    if (!S) return;
    cancelAnimationFrame(S.raf);
    if (S.io) S.io.disconnect();
    window.removeEventListener('pointermove', S.onMove);
    S = null;
  }

  window.BurgerFX = { mount: mount, scan: scan, unmount: unmount };
})();
