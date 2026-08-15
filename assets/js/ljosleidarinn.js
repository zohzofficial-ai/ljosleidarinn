/* ==========================================================================
   LJÓSLEIÐARINN — forsíðuhugmynd
   Ljósfræðin: einn glerþráður, bleikt ljós inni í honum, ljósbrot þar sem
   þráðurinn fer yfir letur. Engin þung WebGL — bara SVG, CSS og lítill JS.
   ========================================================================== */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var uid = 0;

  function svg(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ----------------------------------------------------------------------
     Lögun þráðarins. Hnit eru hlutfallsleg (0–1) svo hún skalast með svæðinu.
     Farin er óvenjuleg leið yfir myndflötinn — ekki einfalt vinstri → hægri.
     ---------------------------------------------------------------------- */
  var SHAPES = {
    hero:      [[-0.08, 0.94], [0.14, 0.88, 0.24, 0.63, 0.46, 0.51], [0.68, 0.39, 0.80, 0.35, 1.10, 0.08]],
    heroTall:  [[0.86, -0.06], [0.72, 0.16, 0.94, 0.34, 0.76, 0.54], [0.58, 0.74, 0.70, 0.88, 0.52, 1.08]],
    tiugig:    [[-0.06, 0.24], [0.22, 0.36, 0.40, 0.72, 0.62, 0.68], [0.84, 0.64, 0.92, 0.32, 1.08, 0.40]],
    // á mjóum skjá heldur þráðurinn sig ofarlega, bak við glerletrið, svo hann
    // fari ekki þvert yfir lesmálið
    tiugigTall:[[-0.06, 0.08], [0.24, 0.13, 0.40, 0.30, 0.64, 0.26], [0.88, 0.22, 0.96, 0.10, 1.06, 0.13]],
    poss:      [[-0.05, 0.72], [0.22, 0.66, 0.34, 0.28, 0.58, 0.30], [0.82, 0.32, 0.92, 0.58, 1.05, 0.50]],
    final:     [[-0.06, 0.18], [0.20, 0.30, 0.34, 0.74, 0.58, 0.76], [0.82, 0.78, 0.94, 0.44, 1.06, 0.34]],
    lens:      [[-0.06, 0.78], [0.26, 0.70, 0.30, 0.24, 0.56, 0.28], [0.82, 0.32, 0.90, 0.62, 1.06, 0.54]]
  };

  function pathFor(shape, w, h) {
    var s = SHAPES[shape] || SHAPES.hero;
    var d = 'M ' + (s[0][0] * w) + ' ' + (s[0][1] * h);
    for (var i = 1; i < s.length; i++) {
      var c = s[i];
      d += ' C ' + (c[0] * w) + ' ' + (c[1] * h) + ' ' + (c[2] * w) + ' ' + (c[3] * h) +
           ' ' + (c[4] * w) + ' ' + (c[5] * h);
    }
    return d;
  }

  /* ======================================================================
     Fibre — einn glerþráður teiknaður í lögum svo hann lesist sem efni:
     skuggi → hjúpur → glerbolur → speglun → kjarni með bleiku ljósi.
     Dýptarskerpa fæst með þremur afritum sem eru misskörp og maskeruð.
     ====================================================================== */
  function Fibre(el, opts) {
    this.el = el;
    this.opts = opts || {};
    this.shape = this.opts.shape || 'hero';
    this.dark = !!this.opts.dark;
    this.scale = this.opts.scale || 1;
    this.id = 'f' + (++uid);
    this.w = 0; this.h = 0;
    this.build();
  }

  Fibre.prototype.build = function () {
    var s = svg('svg', { 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'none' });
    var defs = svg('defs', {});

    // ------ síur: dýptarskerpa og ljómi
    var blurNear = svg('filter', { id: this.id + '-near', x: '-30%', y: '-60%', width: '160%', height: '260%' });
    blurNear.appendChild(svg('feGaussianBlur', { stdDeviation: 7 * this.scale }));
    var blurFar = svg('filter', { id: this.id + '-far', x: '-30%', y: '-60%', width: '160%', height: '260%' });
    blurFar.appendChild(svg('feGaussianBlur', { stdDeviation: 2.6 * this.scale }));
    var glow = svg('filter', { id: this.id + '-glow', x: '-120%', y: '-400%', width: '340%', height: '900%' });
    glow.appendChild(svg('feGaussianBlur', { stdDeviation: 9 * this.scale }));
    var shadowF = svg('filter', { id: this.id + '-sh', x: '-30%', y: '-200%', width: '160%', height: '500%' });
    shadowF.appendChild(svg('feGaussianBlur', { stdDeviation: 13 * this.scale }));
    defs.appendChild(blurNear); defs.appendChild(blurFar); defs.appendChild(glow); defs.appendChild(shadowF);

    // ------ maskar sem skipta þræðinum í nær / skarpt / fjær
    this.grads = [];
    var self0 = this;
    var mk = function (id, stops) {
      var m = svg('mask', { id: id, maskUnits: 'userSpaceOnUse' });
      var g = svg('linearGradient', { id: id + '-g', gradientUnits: 'objectBoundingBox', x1: 0, y1: 0, x2: 1, y2: 0 });
      stops.forEach(function (st) { g.appendChild(svg('stop', { offset: st[0], 'stop-color': '#fff', 'stop-opacity': st[1] })); });
      m.appendChild(g);
      m.appendChild(svg('rect', { x: '-20%', y: '-100%', width: '140%', height: '400%', fill: 'url(#' + id + '-g)' }));
      self0.grads.push(g);
      return m;
    };
    defs.appendChild(mk(this.id + '-mNear', [[0, 1], [0.16, 1], [0.30, 0]]));
    defs.appendChild(mk(this.id + '-mMid',  [[0.10, 0], [0.26, 1], [0.66, 1], [0.80, 0]]));
    defs.appendChild(mk(this.id + '-mFar',  [[0.70, 0], [0.86, 1], [1, 1]]));

    // ------ glerbolurinn: sammiðja strok mynda sívalning
    var body = svg('g', { id: this.id + '-body' });
    var edge   = this.dark ? 'rgba(247,246,244,0.10)' : 'rgba(11,10,11,0.042)';
    var clad   = this.dark ? 'rgba(247,246,244,0.26)' : 'rgba(11,10,11,0.135)';
    var glassC = this.dark ? 'rgba(247,246,244,0.09)' : 'rgba(253,252,251,0.97)';
    var spec   = this.dark ? 'rgba(247,246,244,0.34)' : 'rgba(255,255,255,1)';

    this.layers = [];
    this.specs = [];   // { el, w, dy } — breiddir eru endurreiknaðar við stærðarbreytingu
    var self = this;
    [
      // ysta brún → hjúpur → glerbolur → speglun. Speglunin er færð örlítið
      // upp fyrir miðju; það er þessi ómiðjaða glansrönd sem gerir strokið
      // að sívalningi frekar en flatri línu.
      { w: 25,  c: edge,   o: 1, dy: 0 },
      { w: 19,  c: clad,   o: 1, dy: 0 },
      { w: 16.5, c: glassC, o: 1, dy: 0 },
      { w: 5.5, c: spec,   o: this.dark ? 0.42 : 1, dy: -3.4 }
    ].forEach(function (L) {
      var a = { fill: 'none', stroke: L.c, 'stroke-opacity': L.o, 'stroke-width': L.w * self.scale, 'stroke-linecap': 'round' };
      if (L.dy) a.transform = 'translate(0,' + (L.dy * self.scale) + ')';
      var p = svg('path', a);
      body.appendChild(p); self.layers.push(p);
      self.specs.push({ el: p, w: L.w, dy: L.dy || 0 });
    });

    // litrof við brúnir glersins — 1px, notað mjög sparlega
    var chroA = svg('path', { fill: 'none', stroke: '#C01082', 'stroke-opacity': 0.22, 'stroke-width': 1.1 * this.scale, transform: 'translate(0.4,' + (-8.4 * this.scale) + ')' });
    var chroB = svg('path', { fill: 'none', stroke: '#9FD8E6', 'stroke-opacity': 0.18, 'stroke-width': 1.1 * this.scale, transform: 'translate(-0.4,' + (8.4 * this.scale) + ')' });
    body.appendChild(chroA); body.appendChild(chroB);
    this.layers.push(chroA, chroB);
    this.specs.push({ el: chroA, w: 1.1, dy: -8.4, dx: 0.4 }, { el: chroB, w: 1.1, dy: 8.4, dx: -0.4 });

    // kjarninn — ljósið sem þráðurinn ber
    var coreGlow = svg('path', { fill: 'none', stroke: '#C01082', 'stroke-opacity': this.dark ? 0.46 : 0.30, 'stroke-width': 8 * this.scale, 'stroke-linecap': 'round', filter: 'url(#' + this.id + '-glow)' });
    var core = svg('path', { fill: 'none', stroke: '#C01082', 'stroke-opacity': this.dark ? 0.94 : 0.86, 'stroke-width': 2.2 * this.scale, 'stroke-linecap': 'round' });
    body.appendChild(coreGlow); body.appendChild(core);
    this.layers.push(coreGlow, core);
    this.specs.push({ el: coreGlow, w: 8, dy: 0 }, { el: core, w: 2.2, dy: 0 });

    defs.appendChild(body);
    s.appendChild(defs);

    // skuggi á fletinum undir (aðeins í ljósu umhverfi)
    if (!this.dark) {
      this.shadow = svg('path', { fill: 'none', stroke: 'rgba(11,10,11,0.11)', 'stroke-width': 20 * this.scale, 'stroke-linecap': 'round', filter: 'url(#' + this.id + '-sh)', transform: 'translate(0,' + (16 * this.scale) + ')' });
      s.appendChild(this.shadow);
    }

    ['mNear|near', 'mMid|', 'mFar|far'].forEach(function (spec2) {
      var parts = spec2.split('|');
      var u = svg('use', { href: '#' + self.id + '-body', mask: 'url(#' + self.id + '-' + parts[0] + ')' });
      u.setAttributeNS('http://www.w3.org/1999/xlink', 'href', '#' + self.id + '-body');
      if (parts[1]) u.setAttribute('filter', 'url(#' + self.id + '-' + parts[1] + ')');
      s.appendChild(u);
    });

    // ------ ljóspúlsinn
    var pulse = svg('g', { opacity: 0 });
    this.pulseGlow = svg('path', { fill: 'none', stroke: '#E2359F', 'stroke-width': 12 * this.scale, 'stroke-linecap': 'round', filter: 'url(#' + this.id + '-glow)' });
    this.pulseCore = svg('path', { fill: 'none', stroke: '#FFF0F8', 'stroke-width': 3 * this.scale, 'stroke-linecap': 'round' });
    pulse.appendChild(this.pulseGlow); pulse.appendChild(this.pulseCore);
    s.appendChild(pulse);
    this.pulseG = pulse;

    // mælibraut fyrir hnitaútreikninga (ljósbrot)
    this.measure = svg('path', { fill: 'none', stroke: 'none' });
    s.appendChild(this.measure);

    this.svg = s;
    this.el.appendChild(s);
  };

  Fibre.prototype.resize = function () {
    var r = this.el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    this.w = r.width; this.h = r.height;
    this.svg.setAttribute('viewBox', '0 0 ' + this.w + ' ' + this.h);
    var shape = this.shape;
    if (this.w < 760 && SHAPES[shape + 'Tall']) shape += 'Tall';
    // liggur þráðurinn lóðrétt? þá snýst dýptarskerpan við líka
    var vertical = shape === 'heroTall';
    this.grads.forEach(function (g) {
      g.setAttribute('x2', vertical ? 0 : 1);
      g.setAttribute('y2', vertical ? 1 : 0);
    });
    // grennri þráður á litlum skjám svo hann yfirgnæfi ekki lesmálið
    var k = this.scale * (this.w < 760 ? 0.6 : 1);
    this.k = k;
    this.specs.forEach(function (s) {
      s.el.setAttribute('stroke-width', s.w * k);
      if (s.dy) s.el.setAttribute('transform', 'translate(' + ((s.dx || 0) * k) + ',' + (s.dy * k) + ')');
    });
    if (this.shadow) {
      this.shadow.setAttribute('stroke-width', 20 * k);
      this.shadow.setAttribute('transform', 'translate(0,' + (16 * k) + ')');
    }
    this.pulseGlow.setAttribute('stroke-width', 12 * k);
    this.pulseCore.setAttribute('stroke-width', 3 * k);

    var d = pathFor(shape, this.w, this.h);
    this.d = d;
    this.layers.forEach(function (p) { p.setAttribute('d', d); });
    if (this.shadow) this.shadow.setAttribute('d', d);
    this.measure.setAttribute('d', d);
    this.len = this.measure.getTotalLength();
    this.pulseGlow.setAttribute('d', d);
    this.pulseCore.setAttribute('d', d);
    return true;
  };

  Fibre.prototype.pointAt = function (t) {
    if (!this.len) return { x: 0, y: 0 };
    return this.measure.getPointAtLength(clamp(t, 0, 1) * this.len);
  };

  /* Bandpólýgon meðfram þræðinum — notað til að klippa ljósbrotsafritið. */
  Fibre.prototype.band = function (width) {
    if (!this.len) return null;
    var n = 26, half = width / 2, top = [], bot = [];
    for (var i = 0; i <= n; i++) {
      var l = (i / n) * this.len;
      var p = this.measure.getPointAtLength(l);
      var q = this.measure.getPointAtLength(Math.min(this.len, l + 1));
      var dx = q.x - p.x, dy = q.y - p.y;
      var m = Math.hypot(dx, dy) || 1;
      var nx = -dy / m, ny = dx / m;
      top.push([p.x + nx * half, p.y + ny * half]);
      bot.push([p.x - nx * half, p.y - ny * half]);
    }
    return top.concat(bot.reverse());
  };

  /* Ljóspúls: eitt hnitmiðað ljós ferðast eftir þræðinum og stöðvast.
     Enginn endalaus lykkja — ljósið kemur, skilar sér og hættir. */
  Fibre.prototype.pulse = function (o) {
    o = o || {};
    if (reduced.matches) { if (o.onArrive) o.onArrive(); return; }
    if (!this.len) { if (o.onArrive) o.onArrive(); return; }

    var self = this;
    var dur = o.duration || 900;
    var seg = (o.segment || 0.12) * this.len;
    var amp = o.strength == null ? 1 : o.strength;
    var t0 = performance.now();
    var arrived = false;

    this.pulseG.setAttribute('opacity', 1);
    [this.pulseGlow, this.pulseCore].forEach(function (p) {
      p.setAttribute('stroke-dasharray', seg + ' ' + (self.len + seg));
    });
    this.pulseGlow.setAttribute('stroke-opacity', 0.55 * amp);
    this.pulseCore.setAttribute('stroke-opacity', 0.95 * amp);

    if (this._raf) cancelAnimationFrame(this._raf);

    function frame(now) {
      var t = clamp((now - t0) / dur, 0, 1);
      // hratt inn, mjúkt út — ljós sem berst eftir gleri
      var e = 1 - Math.pow(1 - t, 2.2);
      var off = seg - e * (self.len + seg);
      self.pulseGlow.setAttribute('stroke-dashoffset', off);
      self.pulseCore.setAttribute('stroke-dashoffset', off);

      var fade = t < 0.86 ? 1 : 1 - (t - 0.86) / 0.14;
      self.pulseG.setAttribute('opacity', fade);

      if (!arrived && t >= 0.82) { arrived = true; if (o.onArrive) o.onArrive(); }
      if (t < 1) self._raf = requestAnimationFrame(frame);
      else { self.pulseG.setAttribute('opacity', 0); if (!arrived && o.onArrive) o.onArrive(); }
    }
    this._raf = requestAnimationFrame(frame);
  };

  /* ======================================================================
     Ljósbrot — afrit af letri klippt við þráðinn og fært um 3–5px.
     Glerið beygir ljósið; það er ekki vatn, svo hreyfingin er engin.
     ====================================================================== */
  function Refractor(host, fibre) {
    this.host = host;
    this.fibre = fibre;
    var src = host.querySelector('.refract-source');
    if (!src) return;
    var copy = document.createElement('span');
    copy.className = 'refract-copy';
    copy.setAttribute('aria-hidden', 'true');
    copy.innerHTML = src.innerHTML;
    host.appendChild(copy);
    this.copy = copy;
    this.shift = parseFloat(host.getAttribute('data-refract-shift') || '4');
    this.width = parseFloat(host.getAttribute('data-refract-strength') || '0') || 0;
  }

  Refractor.prototype.update = function () {
    if (!this.copy || !this.fibre || !this.fibre.len) return;
    var scale = this.fibre.k || this.fibre.scale || 1;
    var band = this.fibre.band((this.width ? this.width * 8 : 46) * scale);
    if (!band) return;
    var fr = this.fibre.el.getBoundingClientRect();
    var hr = this.host.getBoundingClientRect();
    var dx = fr.left - hr.left, dy = fr.top - hr.top;
    var pts = band.map(function (p) {
      return (p[0] + dx).toFixed(1) + 'px ' + (p[1] + dy).toFixed(1) + 'px';
    }).join(',');
    this.copy.style.clipPath = 'polygon(' + pts + ')';
    this.copy.style.transform = 'translate(' + this.shift + 'px,' + (-this.shift * 0.55).toFixed(2) + 'px)';
  };

  /* ====================================================================== */
  document.addEventListener('DOMContentLoaded', function () {

    /* ------------------------------------------------------- þræðirnir -- */
    var fibres = {};
    var refractors = [];

    document.querySelectorAll('[data-fibre]').forEach(function (el) {
      var key = el.getAttribute('data-fibre');
      var conf = {
        hero:    { shape: 'hero',   scale: 1.16 },
        tiugig:  { shape: 'tiugig', scale: 1, dark: true },
        poss:    { shape: 'poss',   scale: 0.62, dark: true },
        final:   { shape: 'final',  scale: 0.86 },
        'ctx-heimili':   { shape: 'lens', scale: 0.55 },
        'ctx-fyrirtaeki': { shape: 'lens', scale: 0.55, dark: true }
      }[key] || { shape: 'hero' };
      fibres[key] = new Fibre(el, conf);
    });

    document.querySelectorAll('[data-refract]').forEach(function (host) {
      var scene = host.closest('[data-fibre-scene]');
      if (!scene) return;
      var fEl = scene.querySelector('[data-fibre]');
      if (!fEl) return;
      var f = fibres[fEl.getAttribute('data-fibre')];
      if (f) refractors.push(new Refractor(host, f));
    });

    function layout() {
      Object.keys(fibres).forEach(function (k) { fibres[k].resize(); });
      refractors.forEach(function (r) { r.update(); });
    }
    layout();

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(layout, 140);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

    /* --------------------------------------- innkoma: ljósið kveikir --- */
    var hero = document.getElementById('hero');
    document.querySelectorAll('.hero [data-reveal]').forEach(function (el) {
      el.style.setProperty('--i', el.getAttribute('data-reveal'));
    });

    function litHero() { if (hero) hero.classList.add('is-lit'); }

    if (reduced.matches) {
      litHero();
    } else {
      var safety = setTimeout(litHero, 1600);
      requestAnimationFrame(function () {
        setTimeout(function () {
          if (fibres.hero) {
            fibres.hero.pulse({
              duration: 980,
              segment: 0.14,
              onArrive: function () { clearTimeout(safety); litHero(); }
            });
          } else { litHero(); }
        }, 140);
      });
    }

    /* ------------------------------------------ Get ég tengst? — svið -- */
    document.querySelectorAll('[data-check]').forEach(function (form) {
      var input = form.querySelector('.check__input');
      var note = form.querySelector('[data-check-note]');
      var scene = form.closest('[data-fibre-scene]');
      var f = scene ? fibres[scene.querySelector('[data-fibre]').getAttribute('data-fibre')] : null;

      input.addEventListener('focus', function () {
        form.classList.add('is-lit');
        if (f) f.pulse({ duration: 1150, segment: 0.07, strength: 0.34 });
      });
      input.addEventListener('blur', function () {
        if (!input.value) form.classList.remove('is-lit');
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = input.value.trim();
        form.classList.add('is-lit');
        if (f) f.pulse({ duration: 820, segment: 0.16, strength: 1 });

        if (!v) {
          note.textContent = 'Sláðu inn götuheiti í nefnifalli og húsnúmer.';
        } else {
          note.innerHTML = 'Þetta er hugmyndaútfærsla — uppflettingin sjálf fer fram á ' +
            '<a href="https://www.ljosleidarinn.is/eg-vil-tengjast/">ljosleidarinn.is</a>.';
        }
        note.classList.add('is-on');
      });
    });

    /* ------------------------------------ TÍU GÍG: viðbragð án tafar --- */
    var instant = document.querySelector('[data-instant]');
    if (instant) {
      var out = document.querySelector('[data-instant-out]');
      var TEXT = {
        a: 'Hágæðasamband fyrir heimili — hraður, öruggur og hnökralaus aðgangur að netinu.',
        b: 'Hraði frá 50 og upp í 10.000 megabita eftir þörfum.',
        c: 'Þjónustusvæðið nær til höfuðborgarsvæðisins og fjölda byggða á Suður- og Vesturlandi.',
        d: 'Öllum fjarskiptafélögum stendur til boða að veita þjónustu sína um Ljósleiðarann.'
      };
      var set = function (btn) {
        instant.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        out.textContent = TEXT[btn.getAttribute('data-instant-key')];
      };
      instant.querySelectorAll('button').forEach(function (btn) {
        // engin töf: skiptin gerast á sama augnabliki og bendillinn snertir
        btn.addEventListener('mouseenter', function () { set(btn); });
        btn.addEventListener('focus', function () { set(btn); });
        btn.addEventListener('click', function () { set(btn); });
      });
    }

    /* ------------------------------------------- Möguleikarnir: glugginn */
    var poss = document.querySelector('[data-poss]');
    if (poss) {
      var win = poss.querySelector('[data-poss-window]');
      var cap = poss.querySelector('[data-poss-caption]');
      var COPY = {
        vinna: 'Nútímalegur hugbúnaður í skýjum, flutningur gagna og stafræn þjónusta.',
        spila: 'Hraði og snerpa bætir afköst í netleikjum, leitarvöfrum og almennri netnotkun.',
        horfa: 'Sjónvarp í skarpari myndgæðum með möguleika á fjölda myndlykla.',
        tengjast: 'Betri fjarfundir og myndsímtöl — og heimasíminn tengdur, bæði fyrir símtöl og öryggiskerfi.'
      };
      var words = poss.querySelectorAll('[data-poss-word]');
      var setWord = function (btn) {
        var k = btn.getAttribute('data-poss-word');
        if (win.getAttribute('data-state') === k) return;
        words.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        win.setAttribute('data-state', k);
        cap.textContent = COPY[k];
        if (fibres.poss) fibres.poss.pulse({ duration: 760, segment: 0.18, strength: 0.7 });
      };
      words.forEach(function (btn) {
        btn.addEventListener('click', function () { setWord(btn); });
        btn.addEventListener('mouseenter', function () { setWord(btn); });
        btn.addEventListener('keydown', function (e) {
          var list = Array.prototype.slice.call(words);
          var i = list.indexOf(btn);
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); list[(i + 1) % list.length].focus(); list[(i + 1) % list.length].click(); }
          if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); list[(i - 1 + list.length) % list.length].click(); }
        });
      });
      win.setAttribute('data-state', 'vinna');
    }

    /* -------------------------- Heimili / Fyrirtæki: skipt um brennipunkt */
    var ctx = document.querySelector('[data-ctx]');
    if (ctx) {
      var tabs = ctx.querySelectorAll('[data-ctx-tab]');
      var panels = ctx.querySelectorAll('[data-ctx-panel]');
      var ind = ctx.querySelector('.ctx__ind');

      var moveInd = function (btn) {
        if (!ind) return;
        ind.style.width = btn.offsetWidth + 'px';
        ind.style.transform = 'translateX(' + btn.offsetLeft + 'px)';
      };

      var show = function (btn) {
        var key = btn.getAttribute('data-ctx-tab');
        tabs.forEach(function (b) { b.setAttribute('aria-selected', String(b === btn)); });
        moveInd(btn);
        panels.forEach(function (p) {
          var on = p.getAttribute('data-ctx-panel') === key;
          if (on) {
            p.hidden = false;
            requestAnimationFrame(function () { p.classList.add('is-on'); });
          } else {
            p.classList.remove('is-on');
            // linsan þarf augnablik til að fara úr fókus áður en hún hverfur
            setTimeout(function () { if (!p.classList.contains('is-on')) p.hidden = true; }, reduced.matches ? 0 : 400);
          }
        });
        var f = fibres['ctx-' + key];
        if (f) setTimeout(function () { f.resize(); f.pulse({ duration: 700, segment: 0.2, strength: 0.6 }); }, 60);
      };

      tabs.forEach(function (btn) {
        btn.addEventListener('click', function () { show(btn); });
        btn.addEventListener('keydown', function (e) {
          var list = Array.prototype.slice.call(tabs);
          var i = list.indexOf(btn);
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            var n = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
            n.focus(); show(n);
          }
        });
      });
      var first = ctx.querySelector('[aria-selected="true"][data-ctx-tab]');
      if (first) { moveInd(first); }
      window.addEventListener('resize', function () {
        var cur = ctx.querySelector('[aria-selected="true"][data-ctx-tab]');
        if (cur) moveInd(cur);
      });
    }

    /* ------------------------------------------------- opið net: mynd -- */
    var on = document.querySelector('[data-opennet]');
    if (on) {
      var W = 640, H = 360;
      var s2 = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false' });
      var defs2 = svg('defs', {});
      var g2 = svg('filter', { id: 'on-glow', x: '-100%', y: '-300%', width: '300%', height: '700%' });
      g2.appendChild(svg('feGaussianBlur', { stdDeviation: 5 }));
      defs2.appendChild(g2);
      s2.appendChild(defs2);

      // einn þráður inn frá vinstri
      var trunk = 'M 0 180 C 130 180 200 180 300 180';
      [[16, 'rgba(11,10,11,0.06)'], [11, 'rgba(11,10,11,0.12)'], [9, '#FCFBFA']].forEach(function (L) {
        s2.appendChild(svg('path', { d: trunk, fill: 'none', stroke: L[1], 'stroke-width': L[0], 'stroke-linecap': 'round' }));
      });
      s2.appendChild(svg('path', { d: trunk, fill: 'none', stroke: '#C01082', 'stroke-opacity': 0.22, 'stroke-width': 6, filter: 'url(#on-glow)' }));
      s2.appendChild(svg('path', { d: trunk, fill: 'none', stroke: '#C01082', 'stroke-width': 2, 'stroke-linecap': 'round' }));

      // margir þjónustuaðilar út frá sömu innviðum
      var ends = [40, 100, 160, 220, 280, 320];
      ends.forEach(function (y, i) {
        var d = 'M 300 180 C 400 180 430 ' + y + ' 560 ' + y;
        s2.appendChild(svg('path', { d: d, fill: 'none', stroke: 'rgba(11,10,11,0.14)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
        s2.appendChild(svg('path', { d: d, fill: 'none', stroke: '#C01082', 'stroke-opacity': 0.55, 'stroke-width': 1, 'stroke-linecap': 'round' }));
        s2.appendChild(svg('circle', { cx: 560, cy: y, r: 4, fill: '#C01082', 'fill-opacity': 0.9 }));
        s2.appendChild(svg('line', { x1: 572, y1: y, x2: 632, y2: y, stroke: 'rgba(11,10,11,0.14)', 'stroke-width': 1 }));
      });
      s2.appendChild(svg('circle', { cx: 300, cy: 180, r: 7, fill: '#C01082' }));
      s2.appendChild(svg('circle', { cx: 300, cy: 180, r: 14, fill: 'none', stroke: '#C01082', 'stroke-opacity': 0.3 }));
      on.appendChild(s2);
    }

    /* ------------------------------------------------ smá dýpt í skrun -- */
    var par = document.querySelectorAll('[data-parallax]');
    if (par.length && !reduced.matches) {
      var tick = false;
      var run = function () {
        var vh = window.innerHeight;
        par.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          var p = (r.top + r.height / 2 - vh / 2) / vh;
          var k = parseFloat(el.getAttribute('data-parallax')) || 0.05;
          el.style.transform = 'translate3d(0,' + (-p * k * 100).toFixed(2) + 'px,0)';
        });
        tick = false;
      };
      window.addEventListener('scroll', function () {
        if (!tick) { tick = true; requestAnimationFrame(run); }
      }, { passive: true });
      run();
    }

    /* ------------------------------------------------------- haus/nav -- */
    var head = document.querySelector('.head');
    if (head) {
      var darkSections = document.querySelectorAll('.tiugig, .foot');
      var onScroll = function () {
        head.classList.toggle('is-stuck', window.scrollY > 8);
        // liggur hausinn yfir dökkum kafla? þá skiptir hann um lit
        var edge = head.getBoundingClientRect().bottom - 12;
        var dark = false;
        darkSections.forEach(function (s) {
          var r = s.getBoundingClientRect();
          if (r.top < edge && r.bottom > edge) dark = true;
        });
        head.classList.toggle('is-dark', dark);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    var burger = document.querySelector('.burger');
    var mobnav = document.getElementById('farsimavalmynd');
    if (burger && mobnav) {
      burger.addEventListener('click', function () {
        var open = burger.getAttribute('aria-expanded') === 'true';
        burger.setAttribute('aria-expanded', String(!open));
        burger.setAttribute('aria-label', open ? 'Opna valmynd' : 'Loka valmynd');
        mobnav.hidden = open;
      });
      mobnav.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          burger.setAttribute('aria-expanded', 'false');
          mobnav.hidden = true;
        });
      });
    }
  });
})();
