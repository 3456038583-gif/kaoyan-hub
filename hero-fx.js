/* 考研资料总库 · 首页互动墨韵星轨画布 (Hallmark Ink 6-theme adaptive) */
(function () {
  'use strict';

  var hero = document.querySelector('.hero');
  var canvas = document.getElementById('heroFxCanvas');
  if (!hero || !canvas) return;
  var ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  var PREF_MODE_KEY = 'kaoyan.herofx.mode.v1';
  var PREF_PAUSE_KEY = 'kaoyan.herofx.pause.v1';

  var MODES = ['orbit', 'ink', 'lantern'];
  var SYMBOLS = [
    '∫', '∑', 'lim', '∂', '∇', 'λ', '∞', 'π', 'Δ', 'θ',
    'eⁱπ', 'σ²', 'det', 'α', 'β', 'Ω', '∀', '∃', '≈', '∈'
  ];
  var BLESSINGS = [
    '一战成硕', '金榜题名', '积分秒解', '单词全会',
    '肖四必中', '笔下生花', '稳稳上岸', '所向披靡',
    '题题命中', '心想事成'
  ];
  var FORTUNES = [
    { rank: '上上签', text: '今日手感在线，宜拿下一套 2027 预测模拟卷', href: '/math/?view=mock', cta: '去刷模拟卷' },
    { rank: '大吉签', text: '思路清澈，宜清扫 3 道数学错题本遗留难题', href: '/math/?view=wrong', cta: '去清错题' },
    { rank: '文昌签', text: '语感极佳，宜精翻一篇历年英语阅读真题', href: '/exam/', cta: '刷英语真题' },
    { rank: '妙笔签', text: '文思泉涌，宜默写自测一篇英一大小作文模板', href: '/exam/writing.html', cta: '练英一作文' },
    { rank: '记忆签', text: '记忆黄金期，宜按艾宾浩斯速刷 25 个红宝书高频词', href: '/vocab/', cta: '背红宝书' },
    { rank: '冲刺签', text: '稳扎稳打，宜刷一套肖四选择题并背熟一道分析题', href: '/politics/xiao4-1', cta: '刷肖四模拟' },
    { rank: '顿悟签', text: '查漏补缺，宜翻一翻高数中值定理与政治一页纸', href: '/library/', cta: '逛知识库' },
    { rank: '定心签', text: '节奏为王，开启 45 分钟专注番茄钟进入心流', href: '#focus', cta: '开番茄钟' }
  ];

  // Resolve ANY CSS color (including oklch) to exact [r, g, b] via 1x1 probe canvas
  var probeCanvas = document.createElement('canvas');
  probeCanvas.width = 1;
  probeCanvas.height = 1;
  var probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

  function parseColorRGB(cssVal, fallback) {
    if (!cssVal || !probeCtx) return fallback;
    try {
      probeCtx.clearRect(0, 0, 1, 1);
      probeCtx.fillStyle = '#000000';
      probeCtx.fillStyle = cssVal.trim();
      probeCtx.fillRect(0, 0, 1, 1);
      var d = probeCtx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2]];
    } catch (e) {
      return fallback;
    }
  }

  function rgba(rgb, a) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a.toFixed(3) + ')';
  }

  var palette = {
    ink: [26, 26, 26],
    accent: [28, 118, 118],
    red: [184, 52, 42],
    gold: [176, 126, 48],
    paper: [252, 251, 248],
    isDark: false,
    isEink: false
  };

  function syncPalette() {
    var root = document.documentElement;
    var cs = getComputedStyle(root);
    var style = root.getAttribute('data-style') || 'classic';
    var theme = root.getAttribute('data-theme') || '';
    var prefDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    palette.ink = parseColorRGB(cs.getPropertyValue('--ink'), [26, 26, 26]);
    palette.accent = parseColorRGB(cs.getPropertyValue('--accent'), [28, 118, 118]);
    palette.red = parseColorRGB(cs.getPropertyValue('--red'), [184, 52, 42]);
    palette.gold = parseColorRGB(cs.getPropertyValue('--gold'), [176, 126, 48]);
    palette.paper = parseColorRGB(cs.getPropertyValue('--paper'), [252, 251, 248]);
    palette.isEink = style === 'eink';
    palette.isDark = (style === 'dark' || style === 'glass-dark' || theme === 'dark' || (!style && !theme && prefDark));
  }

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var savedMode = '';
  var savedPause = '';
  try {
    savedMode = localStorage.getItem(PREF_MODE_KEY) || '';
    savedPause = localStorage.getItem(PREF_PAUSE_KEY) || '';
  } catch (e) {}

  var mode = MODES.indexOf(savedMode) >= 0 ? savedMode : 'orbit';
  var paused = savedPause === '1' || (savedPause === '' && reducedMotion);
  var visible = true;
  var interactCount = 0;

  var W = 0, H = 0, DPR = 1;
  var nodes = [];
  var fireflies = [];
  var inkWaves = [];
  var ripples = [];
  var sparks = [];
  var floaters = [];
  var trail = [];

  var pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
    down: false,
    lastInkT: 0
  };

  function rand(a, b) { return a + Math.random() * (b - a); }

  function initEntities() {
    var area = Math.max(1, W * H);
    var count = Math.max(22, Math.min(54, Math.round(area / 21000)));
    nodes = [];
    for (var i = 0; i < count; i++) {
      var isSym = i % 2 === 0;
      nodes.push({
        x: rand(24, Math.max(40, W - 24)),
        y: rand(24, Math.max(40, H - 24)),
        vx: rand(-0.26, 0.26),
        vy: rand(-0.22, 0.22),
        r: isSym ? rand(1.9, 3.0) : rand(1.4, 2.5),
        sym: isSym ? SYMBOLS[i % SYMBOLS.length] : '',
        symSize: Math.round(rand(12, 17)),
        phase: rand(0, Math.PI * 2),
        hue: i % 5 === 0 ? 'red' : (i % 3 === 0 ? 'accent' : 'ink'),
        energy: 0
      });
    }

    var fCount = Math.max(28, Math.min(64, Math.round(area / 16000)));
    fireflies = [];
    for (var j = 0; j < fCount; j++) {
      fireflies.push({
        x: rand(0, W),
        y: rand(0, H),
        vx: rand(-0.25, 0.25),
        vy: rand(-0.55, -0.15),
        r: rand(1.8, 4.4),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.015, 0.04),
        kind: j % 3 === 0 ? 'accent' : (j % 5 === 0 ? 'red' : 'gold')
      });
    }

    inkWaves = [];
    for (var k = 0; k < 4; k++) {
      inkWaves.push({
        yBase: H * (0.22 + k * 0.21),
        amp: rand(16, 32),
        freq: rand(0.0022, 0.0042),
        speed: rand(0.004, 0.009) * (k % 2 ? -1 : 1),
        phase: rand(0, Math.PI * 2),
        alpha: 0.055 + k * 0.012
      });
    }
  }

  function resize() {
    var rect = hero.getBoundingClientRect();
    W = Math.max(300, Math.round(rect.width));
    H = Math.max(260, Math.round(rect.height));
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    initEntities();
    if (paused) renderStaticFrame();
  }

  function spawnRipple(x, y, opts) {
    opts = opts || {};
    var tone = opts.tone || (mode === 'ink' ? 'ink' : (opts.seal ? 'red' : 'accent'));
    ripples.push({
      x: x,
      y: y,
      r: opts.r0 || 6,
      maxR: opts.maxR || (opts.seal ? 210 : 145),
      alpha: opts.alpha || 0.55,
      tone: tone,
      doubleRing: !!opts.seal || mode === 'ink'
    });

    var nSparks = opts.sparks || (opts.seal ? 18 : 10);
    for (var i = 0; i < nSparks; i++) {
      var ang = (Math.PI * 2 * i) / nSparks + rand(-0.22, 0.22);
      var spd = rand(1.4, opts.seal ? 4.4 : 3.2);
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (mode === 'lantern' ? 0.6 : 0),
        r: rand(1.6, opts.seal ? 3.8 : 2.8),
        life: 1,
        decay: rand(0.016, 0.028),
        tone: i % 3 === 0 ? 'red' : (i % 2 === 0 ? 'accent' : 'gold'),
        sym: (opts.seal && i % 4 === 0) ? SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)] : ''
      });
    }

    if (opts.text) {
      floaters.push({
        x: x,
        y: y - 10,
        vy: -0.75,
        text: opts.text,
        life: 1,
        tone: opts.seal ? 'red' : 'accent'
      });
    }

    // Wake nearby nodes
    for (var ni = 0; ni < nodes.length; ni++) {
      var nd = nodes[ni];
      var dx = nd.x - x;
      var dy = nd.y - y;
      var dist = Math.hypot(dx, dy);
      if (dist < 180 && dist > 1) {
        var push = (1 - dist / 180) * (opts.seal ? 2.8 : 1.9);
        nd.vx += (dx / dist) * push;
        nd.vy += (dy / dist) * push;
        nd.energy = Math.min(1, nd.energy + 0.9);
      }
    }

    interactCount += 1;
    updateCounter();
  }

  function updateCounter() {
    var el = document.getElementById('heroFxCount');
    if (el) {
      el.textContent = interactCount > 0 ? ('已点亮 ' + interactCount + ' 次涟漪') : '移动指针或点击空白画布互动';
    }
  }

  var tick = 0;

  function drawOrbitMode(isStatic) {
    var linkDist = Math.min(165, Math.max(115, W * 0.13));
    var ptrDist = 205;
    var baseAlpha = palette.isDark ? 0.28 : 0.17;

    // Update positions
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!isStatic) {
        n.phase += 0.016;
        n.vx += Math.cos(n.phase + i) * 0.004;
        n.vy += Math.sin(n.phase * 0.8 + i) * 0.004;

        if (pointer.active) {
          var dx = pointer.x - n.x;
          var dy = pointer.y - n.y;
          var d = Math.hypot(dx, dy);
          if (d < ptrDist && d > 28) {
            var pull = (1 - d / ptrDist) * 0.045;
            n.vx += (dx / d) * pull;
            n.vy += (dy / d) * pull;
            n.energy = Math.min(1, n.energy + 0.06);
          } else if (d <= 28 && d > 1) {
            n.vx -= (dx / d) * 0.12;
            n.vy -= (dy / d) * 0.12;
          }
        }

        // Gentle velocity damping
        n.vx *= 0.985;
        n.vy *= 0.985;
        var sp = Math.hypot(n.vx, n.vy);
        if (sp > 2.4) { n.vx = (n.vx / sp) * 2.4; n.vy = (n.vy / sp) * 2.4; }
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 12) { n.x = 12; n.vx = Math.abs(n.vx); }
        if (n.x > W - 12) { n.x = W - 12; n.vx = -Math.abs(n.vx); }
        if (n.y < 12) { n.y = 12; n.vy = Math.abs(n.vy); }
        if (n.y > H - 12) { n.y = H - 12; n.vy = -Math.abs(n.vy); }
        n.energy = Math.max(0, n.energy - 0.014);
      }
    }

    // Constellation hairline connections
    ctx.lineWidth = 1;
    for (var a = 0; a < nodes.length; a++) {
      var na = nodes[a];
      for (var b = a + 1; b < nodes.length; b++) {
        var nb = nodes[b];
        var ddx = na.x - nb.x;
        var ddy = na.y - nb.y;
        var dist = Math.hypot(ddx, ddy);
        if (dist < linkDist) {
          var ratio = 1 - dist / linkDist;
          var boost = (na.energy + nb.energy) * 0.25;
          var col = (boost > 0.08 && !palette.isEink) ? palette.accent : palette.ink;
          ctx.strokeStyle = rgba(col, ratio * (baseAlpha * 0.72 + boost));
          ctx.beginPath();
          ctx.moveTo(na.x, na.y);
          ctx.lineTo(nb.x, nb.y);
          ctx.stroke();
        }
      }

      // Pointer magnetic web
      if (pointer.active && !isStatic) {
        var pd = Math.hypot(na.x - pointer.x, na.y - pointer.y);
        if (pd < ptrDist) {
          var pr = 1 - pd / ptrDist;
          var pCol = palette.isEink ? palette.ink : palette.accent;
          ctx.strokeStyle = rgba(pCol, pr * (palette.isDark ? 0.55 : 0.36));
          ctx.lineWidth = 1 + pr * 0.7;
          ctx.beginPath();
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(na.x, na.y);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      }
    }

    // Draw nodes & math symbols
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var k = 0; k < nodes.length; k++) {
      var nd = nodes[k];
      var colRgb = palette.isEink ? palette.ink : (nd.hue === 'red' ? palette.red : (nd.hue === 'accent' ? palette.accent : palette.ink));
      var alpha = (palette.isDark ? 0.34 : 0.22) + nd.energy * 0.45;
      if (nd.sym) {
        ctx.font = '600 ' + nd.symSize + 'px "IBM Plex Mono", "Noto Serif SC", Georgia, serif';
        ctx.fillStyle = rgba(colRgb, alpha);
        ctx.fillText(nd.sym, nd.x, nd.y);
      } else {
        ctx.fillStyle = rgba(colRgb, alpha + 0.08);
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, nd.r + nd.energy * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Soft ambient cursor halo
    if (pointer.active && !isStatic && !palette.isEink) {
      var grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 130);
      grad.addColorStop(0, rgba(palette.accent, palette.isDark ? 0.16 : 0.09));
      grad.addColorStop(1, rgba(palette.accent, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 130, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawInkMode(isStatic) {
    // Flowing Xuan-paper calligraphy silk ribbons
    for (var w = 0; w < inkWaves.length; w++) {
      var wave = inkWaves[w];
      if (!isStatic) wave.phase += wave.speed;
      var col = (w === 1 && !palette.isEink) ? palette.accent : (w === 3 && !palette.isEink ? palette.red : palette.ink);
      ctx.strokeStyle = rgba(col, palette.isDark ? wave.alpha * 1.7 : wave.alpha * 1.15);
      ctx.lineWidth = 1.4 + w * 0.4;
      ctx.beginPath();
      for (var x = 0; x <= W; x += 18) {
        var y = wave.yBase + Math.sin(x * wave.freq + wave.phase) * wave.amp + Math.cos(x * wave.freq * 0.5 - wave.phase * 1.3) * (wave.amp * 0.45);
        if (pointer.active && !isStatic) {
          var dist = Math.hypot(x - pointer.x, y - pointer.y);
          if (dist < 190) {
            y += ((y > pointer.y ? 1 : -1) * (1 - dist / 190) * 26);
          }
        }
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Subtle floating ink dots
    for (var i = 0; i < Math.min(20, nodes.length); i++) {
      var n = nodes[i];
      if (!isStatic) {
        n.phase += 0.012;
        n.x += Math.sin(n.phase) * 0.25;
        n.y += Math.cos(n.phase * 0.8) * 0.18;
      }
      ctx.fillStyle = rgba(palette.ink, palette.isDark ? 0.18 : 0.11);
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLanternMode(isStatic) {
    for (var i = 0; i < fireflies.length; i++) {
      var f = fireflies[i];
      if (!isStatic) {
        f.phase += f.speed;
        f.x += f.vx + Math.sin(f.phase) * 0.28;
        f.y += f.vy;

        if (pointer.active) {
          var dx = pointer.x - f.x;
          var dy = pointer.y - f.y;
          var d = Math.hypot(dx, dy);
          if (d < 210 && d > 18) {
            // Gentle orbital swirl around cursor
            var pull = (1 - d / 210) * 0.055;
            f.vx += (dx / d) * pull - (dy / d) * pull * 0.55;
            f.vy += (dy / d) * pull + (dx / d) * pull * 0.55;
          }
        }
        f.vx *= 0.975;
        f.vy = f.vy * 0.975 - 0.008;

        if (f.y < -20) { f.y = H + 16; f.x = rand(0, W); f.vy = rand(-0.55, -0.18); }
        if (f.x < -20) f.x = W + 16;
        if (f.x > W + 20) f.x = -16;
      }

      var pulse = 0.55 + 0.45 * Math.sin(f.phase * 2.1);
      var col = palette.isEink ? palette.ink : (f.kind === 'accent' ? palette.accent : (f.kind === 'red' ? palette.red : palette.gold));
      var haloR = f.r * (palette.isDark ? 6.2 : 4.8);
      var g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, haloR);
      g.addColorStop(0, rgba(col, (palette.isDark ? 0.58 : 0.36) * pulse));
      g.addColorStop(0.45, rgba(col, (palette.isDark ? 0.18 : 0.11) * pulse));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rgba(col, (palette.isDark ? 0.9 : 0.65) * pulse);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawOverlays() {
    // Silky calligraphy / starlight pointer trail
    if (trail.length > 1) {
      for (var t = trail.length - 1; t >= 0; t--) {
        trail[t].life -= trail[t].down ? 0.022 : 0.045;
        if (trail[t].life <= 0) trail.splice(t, 1);
      }
      if (trail.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (var i = 1; i < trail.length; i++) {
          var p0 = trail[i - 1];
          var p1 = trail[i];
          var col = palette.isEink ? palette.ink : (p1.down ? palette.red : palette.accent);
          ctx.strokeStyle = rgba(col, p1.life * (p1.down ? 0.55 : 0.24));
          ctx.lineWidth = (p1.down ? 3.2 : 1.6) * p1.life;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
    }

    // Concentric ink / seal ripples
    for (var ri = ripples.length - 1; ri >= 0; ri--) {
      var rp = ripples[ri];
      rp.r += (rp.maxR - rp.r) * 0.07 + 0.9;
      rp.alpha *= 0.952;
      if (rp.alpha < 0.012 || rp.r >= rp.maxR) {
        ripples.splice(ri, 1);
        continue;
      }
      var rCol = palette.isEink ? palette.ink : (rp.tone === 'red' ? palette.red : (rp.tone === 'ink' ? palette.ink : palette.accent));
      ctx.strokeStyle = rgba(rCol, rp.alpha);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.doubleRing && rp.r > 18) {
        ctx.strokeStyle = rgba(rCol, rp.alpha * 0.48);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r * 0.68, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Sparks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var si = sparks.length - 1; si >= 0; si--) {
      var s = sparks[si];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.96;
      s.vy *= 0.96;
      s.life -= s.decay;
      if (s.life <= 0) { sparks.splice(si, 1); continue; }
      var sCol = palette.isEink ? palette.ink : (s.tone === 'red' ? palette.red : (s.tone === 'gold' ? palette.gold : palette.accent));
      if (s.sym) {
        ctx.font = '700 14px "IBM Plex Mono", Georgia, serif';
        ctx.fillStyle = rgba(sCol, s.life * 0.85);
        ctx.fillText(s.sym, s.x, s.y);
      } else {
        ctx.fillStyle = rgba(sCol, s.life * 0.82);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating serif study blessings
    for (var fi = floaters.length - 1; fi >= 0; fi--) {
      var fl = floaters[fi];
      fl.y += fl.vy;
      fl.life -= 0.015;
      if (fl.life <= 0) { floaters.splice(fi, 1); continue; }
      var fCol = palette.isEink ? palette.ink : (fl.tone === 'red' ? palette.red : palette.accent);
      ctx.font = '700 15px "Noto Serif SC", "Songti SC", serif';
      ctx.fillStyle = rgba(fCol, Math.min(1, fl.life * 1.4) * 0.88);
      ctx.fillText('「' + fl.text + '」', fl.x, fl.y);
    }
  }

  function renderStaticFrame() {
    ctx.clearRect(0, 0, W, H);
    if (mode === 'orbit') drawOrbitMode(true);
    else if (mode === 'ink') drawInkMode(true);
    else drawLanternMode(true);
  }

  var rafId = 0;
  function loop() {
    rafId = 0;
    if (paused || !visible) return;
    tick++;
    ctx.clearRect(0, 0, W, H);
    if (mode === 'orbit') drawOrbitMode(false);
    else if (mode === 'ink') drawInkMode(false);
    else drawLanternMode(false);
    drawOverlays();
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (!rafId && !paused && visible) rafId = requestAnimationFrame(loop);
  }

  // Pointer interaction on Hero
  function heroRelPos(ev) {
    var r = hero.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  hero.addEventListener('pointermove', function (ev) {
    var p = heroRelPos(ev);
    pointer.vx = p.x - pointer.x;
    pointer.vy = p.y - pointer.y;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    if (!paused) {
      if (trail.length === 0 || Math.hypot(p.x - trail[trail.length - 1].x, p.y - trail[trail.length - 1].y) > 4) {
        trail.push({ x: p.x, y: p.y, life: 1, down: pointer.down });
        if (trail.length > 36) trail.shift();
      }
      if (mode === 'ink') {
        var now = performance.now();
        if (now - pointer.lastInkT > 160 && Math.hypot(pointer.vx, pointer.vy) > 4) {
          pointer.lastInkT = now;
          ripples.push({ x: p.x, y: p.y, r: 4, maxR: 72, alpha: 0.24, tone: 'accent', doubleRing: false });
        }
      }
    }
  }, { passive: true });

  hero.addEventListener('pointerleave', function () {
    pointer.active = false;
    pointer.down = false;
  });

  hero.addEventListener('pointerdown', function (ev) {
    var p = heroRelPos(ev);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    pointer.down = true;
    // Ignore direct clicks on interactive links/buttons so we don't duplicate actions
    if (ev.target.closest('a, button, input, .hm-cell')) return;
    if (paused) {
      setPaused(false);
    }
    var bless = mode === 'ink' ? BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)] : '';
    spawnRipple(p.x, p.y, { text: bless });
  });

  window.addEventListener('pointerup', function () {
    pointer.down = false;
  });

  // Mode switcher & pause controls
  var modeSeg = document.getElementById('heroFxModes');
  function applyModeUI() {
    if (!modeSeg) return;
    modeSeg.querySelectorAll('button[data-fx]').forEach(function (b) {
      var on = b.getAttribute('data-fx') === mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setMode(nextMode) {
    if (MODES.indexOf(nextMode) < 0) return;
    mode = nextMode;
    try { localStorage.setItem(PREF_MODE_KEY, mode); } catch (e) {}
    applyModeUI();
    if (paused) setPaused(false);
    spawnRipple(W * 0.28, H * 0.42, { maxR: 170, sparks: 14 });
  }

  var toggleBtn = document.getElementById('heroFxToggle');
  function applyPauseUI() {
    if (!toggleBtn) return;
    toggleBtn.textContent = paused ? '开启动效' : '暂停动效';
    toggleBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
  }

  function setPaused(nextPaused) {
    paused = !!nextPaused;
    try { localStorage.setItem(PREF_PAUSE_KEY, paused ? '1' : '0'); } catch (e) {}
    applyPauseUI();
    if (paused) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      renderStaticFrame();
    } else {
      startLoop();
    }
  }

  if (modeSeg) {
    modeSeg.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-fx]');
      if (!btn) return;
      setMode(btn.getAttribute('data-fx'));
    });
  }
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      setPaused(!paused);
    });
  }

  // Interactive 「研」 Seal & 「今日上岸签」 Fortune Drawer
  var sealBtn = document.getElementById('heroSeal');
  var fortuneBtn = document.getElementById('heroFortuneBtn');
  var fortuneBar = document.getElementById('heroFortuneBar');
  var lastFortuneIdx = -1;

  function drawFortune(originEl) {
    var idx = Math.floor(Math.random() * FORTUNES.length);
    if (idx === lastFortuneIdx) idx = (idx + 1) % FORTUNES.length;
    lastFortuneIdx = idx;
    var f = FORTUNES[idx];

    if (paused) setPaused(false);
    var hr = hero.getBoundingClientRect();
    var ox = W * 0.16, oy = H * 0.34;
    if (originEl) {
      var er = originEl.getBoundingClientRect();
      ox = er.left - hr.left + er.width / 2;
      oy = er.top - hr.top + er.height / 2;
    }
    var bless = BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)];
    spawnRipple(ox, oy, { seal: true, tone: 'red', sparks: 20, maxR: 220, text: bless });

    if (sealBtn) {
      sealBtn.classList.remove('stamped');
      void sealBtn.offsetWidth;
      sealBtn.classList.add('stamped');
    }

    if (fortuneBar) {
      var actionHtml = f.href === '#focus'
        ? '<button type="button" class="hf-go" data-open-focus="1">' + f.cta + ' →</button>'
        : '<a class="hf-go" href="' + f.href + '">' + f.cta + ' →</a>';
      fortuneBar.innerHTML =
        '<span class="hf-rank">' + f.rank + '</span>' +
        '<span class="hf-text">' + f.text + '</span>' +
        actionHtml;
      fortuneBar.hidden = false;
      fortuneBar.classList.remove('pop');
      void fortuneBar.offsetWidth;
      fortuneBar.classList.add('pop');
    }
  }

  if (sealBtn) {
    sealBtn.addEventListener('click', function () { drawFortune(sealBtn); });
  }
  if (fortuneBtn) {
    fortuneBtn.addEventListener('click', function () { drawFortune(fortuneBtn); });
  }
  if (fortuneBar) {
    fortuneBar.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-open-focus]')) {
        var fbtn = document.getElementById('ky-fbtn');
        if (fbtn) fbtn.click();
      }
    });
  }

  // Magnetic subtle spotlight sheen on the 6 workbench cards
  var cards = document.querySelectorAll('.cards .card');
  cards.forEach(function (card) {
    card.addEventListener('pointermove', function (ev) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
      card.style.setProperty('--my', (ev.clientY - r.top) + 'px');
    }, { passive: true });
  });

  // Pause automatically when hero scrolls out of viewport or tab is hidden
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      visible = entries[0] && entries[0].isIntersecting;
      if (visible) startLoop();
      else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }, { threshold: 0.02 });
    io.observe(hero);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    } else {
      startLoop();
    }
  });

  // Adapt immediately whenever user switches any of the 6 themes
  var mo = new MutationObserver(function () {
    syncPalette();
    if (paused) renderStaticFrame();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-style', 'data-theme'] });

  if (window.matchMedia) {
    var dm = window.matchMedia('(prefers-color-scheme: dark)');
    if (dm.addEventListener) dm.addEventListener('change', function () { syncPalette(); if (paused) renderStaticFrame(); });
  }

  window.addEventListener('resize', resize, { passive: true });

  syncPalette();
  applyModeUI();
  applyPauseUI();
  resize();
  startLoop();
})();
