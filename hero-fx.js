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
  var FORTUNE_STORE_KEY = 'kaoyan.fortune.v1';
  var FORTUNES = [
    {
      no: '第 〇一 签',
      rank: '上上签',
      motto: '云开见月 · 落笔生风',
      poem: '千山踏尽微分路，一纸积分定乾坤。\n今日手感如潮涌，下笔无虚尽得真。',
      yi: '趁手感在线，完整拿下一套 2027 数学预测模拟卷',
      ji: '忌跳步骤估算，忌做到一半看手机分心',
      subj: '考研数学',
      slot: '08:30–11:30',
      sym: '∫ eˣdx',
      stamp: '上岸',
      href: '/math/?view=mock',
      cta: '去刷 80 套模拟卷'
    },
    {
      no: '第 〇二 签',
      rank: '大吉签',
      motto: '破茧清障 · 豁然开朗',
      poem: '旧错重逢非掣肘，拨云方见岭头明。\n一题弄透千题通，从此考场步步稳。',
      yi: '集中清扫 3～5 道数学错题本遗留硬骨头',
      ji: '忌只看解析点头「懂了」，必须合书重算一遍',
      subj: '数学错题本',
      slot: '14:30–16:30',
      sym: 'lim → ∞',
      stamp: '稳过',
      href: '/math/?view=wrong',
      cta: '去清数学错题'
    },
    {
      no: '第 〇三 签',
      rank: '文昌签',
      motto: '字里藏锋 · 句句明心',
      poem: '长难句里寻筋骨，同义替换暗藏机。\n莫道洋文多曲折，细品篇章尽可期。',
      yi: '限时精做并逐句精翻一篇历年英语阅读真题',
      ji: '忌凭感觉主观臆断，回文定位才是王道',
      subj: '考研英语',
      slot: '14:00–16:00',
      sym: 'Reading',
      stamp: '高分',
      href: '/exam/',
      cta: '刷英语历年真题'
    },
    {
      no: '第 〇四 签',
      rank: '妙笔签',
      motto: '锦心绣口 · 妙笔生花',
      poem: '书信图表皆有法，行文起承自成章。\n胸中早备千言策，挥毫落纸满室香。',
      yi: '去英语一写作中心练一套大/小作文空白自测',
      ji: '忌只背模板不默写，拼写与时态最忌粗心',
      subj: '英语一作文',
      slot: '19:30–21:00',
      sym: 'Essay',
      stamp: '妙笔',
      href: '/exam/writing.html',
      cta: '练英语一作文'
    },
    {
      no: '第 〇五 签',
      rank: '记忆签',
      motto: '过目成诵 · 积微成著',
      poem: '词根似树抽新叶，熟词僻义记心间。\n莫轻每日三十语，滴水穿石见真章。',
      yi: '按词频速刷 30 个 2027 红宝书必考词并清生词本',
      ji: '忌只盯中文释义，结合真题例句语境记更牢',
      subj: '红宝书词汇',
      slot: '07:30–08:20',
      sym: 'Vocab',
      stamp: '全会',
      href: '/vocab/',
      cta: '去背红宝书'
    },
    {
      no: '第 〇六 签',
      rank: '冲刺签',
      motto: '肖四在手 · 运筹帷幄',
      poem: '时政风云胸中记，原理脉络笔端明。\n四卷精研无遗漏，考场提笔自生情。',
      yi: '限时刷完一套 2027 肖四选择题并逐题复盘干扰项',
      ji: '忌死记选项字母，弄懂「帽子」和关键词最关键',
      subj: '考研政治',
      slot: '16:30–18:00',
      sym: '肖四',
      stamp: '必中',
      href: '/politics/xiao4-1',
      cta: '刷 2027 肖四卷'
    },
    {
      no: '第 〇七 签',
      rank: '状元签',
      motto: '背诵如流 · 落墨成章',
      poem: '二十提纲熟于口，十七时政记心头。\n挖空默写见真功，分析大题步步优。',
      yi: '打开肖四大题背诵提纲，用挖空默写过 2 道马原/习思想',
      ji: '忌眼过千遍不开口，默出核心踩分点才算数',
      subj: '肖四大题背诵',
      slot: '21:00–22:30',
      sym: '34–38',
      stamp: '金榜',
      href: '/politics/xiao4-memo',
      cta: '背肖四大题提纲'
    },
    {
      no: '第 〇八 签',
      rank: '顿悟签',
      motto: '融会贯通 · 柳暗花明',
      poem: '中值定理寻构造，一页纸上览全局。\n散落明珠终串线，刹那通透胜千题。',
      yi: '进知识库复盘一个薄弱专题（中值定理 / 线性方程组 / 一页纸）',
      ji: '忌盲目刷偏题怪题，回归母题与框架最提分',
      subj: '三科知识库',
      slot: '10:30–12:00',
      sym: '∇ · Δ',
      stamp: '顿悟',
      href: '/library/',
      cta: '查阅三科知识库'
    },
    {
      no: '第 〇九 签',
      rank: '定心签',
      motto: '心如止水 · 稳如泰山',
      poem: '外物喧嚣皆过眼，书桌方寸自清明。\n四十五分沉心去，胜过浮躁一整天。',
      yi: '开启 45 分钟专注番茄钟，彻底清空杂念进入心流',
      ji: '忌频繁切换科目与刷进度焦虑，专注当下这一题',
      subj: '专注心流',
      slot: '任意整块时段',
      sym: '45 min',
      stamp: '定心',
      href: '#focus',
      cta: '开启专注番茄钟'
    },
    {
      no: '第 十 签',
      rank: '折桂签',
      motto: '蟾宫折桂 · 题题命中',
      poem: '寒窗伏案星河伴，笔底生春墨未干。\n莫问前程还有几，功不唐捐自上岸。',
      yi: '按考试时间完整演练一套历年数学真题并自批打分',
      ji: '忌遇难题死磕超 15 分钟，考场节奏先保会做分',
      subj: '数学真题',
      slot: '08:30–11:30',
      sym: 'det(A)',
      stamp: '折桂',
      href: '/math/',
      cta: '刷数学历年真题'
    },
    {
      no: '第 十一 签',
      rank: '锦鲤签',
      motto: '好运加持 · 选填全对',
      poem: '题干陷阱一眼破，墓碑错词尽识清。\n实力本就八分稳，更有锦鲤添二分。',
      yi: '刷一轮政治墓碑词判断题自测，把易混表述一次扫清',
      ji: '忌对「根本/核心/前提」一扫而过，留心限定词',
      subj: '政治判断题',
      slot: '午后/睡前 20 分',
      sym: '✓ / ✗',
      stamp: '全对',
      href: '/library/%E6%94%BF%E6%B2%BB/%E5%88%A4%E6%96%AD%E9%A2%98',
      cta: '练墓碑词判断题'
    },
    {
      no: '第 十二 签',
      rank: '青云签',
      motto: '扶摇直上 · 一战成硕',
      poem: '星轨长明照书案，墨池春暖待鹏程。\n今日踏实多一寸，来日榜上有名声。',
      yi: '回顾近 7 天学习热力图并备份一次云端/本地进度',
      ji: '忌熬夜透支次日精力，规律作息就是最强外挂',
      subj: '全局复盘',
      slot: '22:00–22:45',
      sym: 'eⁱπ+1=0',
      stamp: '成硕',
      href: '/export/',
      cta: '备份备考进度'
    }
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
    var rawStyle = root.getAttribute('data-style') || '';
    var style = rawStyle || 'classic';
    var theme = root.getAttribute('data-theme') || '';
    var prefDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    palette.ink = parseColorRGB(cs.getPropertyValue('--ink'), [26, 26, 26]);
    palette.accent = parseColorRGB(cs.getPropertyValue('--accent'), [28, 118, 118]);
    palette.red = parseColorRGB(cs.getPropertyValue('--red'), [184, 52, 42]);
    palette.gold = parseColorRGB(cs.getPropertyValue('--gold'), [176, 126, 48]);
    palette.paper = parseColorRGB(cs.getPropertyValue('--paper'), [252, 251, 248]);
    palette.isEink = style === 'eink';
    palette.isDark = (style === 'dark' || style === 'glass-dark' || theme === 'dark' || (!rawStyle && !theme && prefDark));
  }

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var savedMode = '';
  var savedPause = '';
  try {
    savedMode = localStorage.getItem(PREF_MODE_KEY) || '';
    savedPause = localStorage.getItem(PREF_PAUSE_KEY) || '';
  } catch (e) {}

  var initStyle = document.documentElement.getAttribute('data-style') || '';
  var mode = MODES.indexOf(savedMode) >= 0 ? savedMode : 'orbit';
  var paused = savedPause === '1' || (savedPause === '' && (reducedMotion || initStyle === 'eink'));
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

  var lastResizeW = 0, lastResizeH = 0, resizeTimer = 0;
  function resize(forceInit) {
    var rect = hero.getBoundingClientRect();
    var nw = Math.max(300, Math.round(rect.width));
    var nh = Math.max(260, Math.round(rect.height));
    if (!forceInit && nw === lastResizeW && Math.abs(nh - lastResizeH) < 80) return;
    lastResizeW = nw;
    lastResizeH = nh;
    W = nw;
    H = nh;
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
    if (paused) return;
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
    if (paused) renderStaticFrame();
    else spawnRipple(W * 0.28, H * 0.42, { maxR: 170, sparks: 14 });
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

  // Interactive 「研」 Seal & 「上岸签筒」 Ceremonial Fortune Drawer Modal
  var sealBtn = document.getElementById('heroSeal');
  var fortuneBtn = document.getElementById('heroFortuneBtn');
  var fortuneBar = document.getElementById('heroFortuneBar');
  var modal = document.getElementById('fortuneModal');
  var fmDialog = modal ? modal.querySelector('.fm-dialog') : null;
  var fmClose = document.getElementById('fmClose');
  var fmStage = document.getElementById('fmStage');
  var fmShakerWrap = document.getElementById('fmShakerWrap');
  var fmShaker = document.getElementById('fmShaker');
  var fmShakerHint = document.getElementById('fmShakerHint');
  var fmDrawNow = document.getElementById('fmDrawNow');
  var fmResult = document.getElementById('fmResult');
  var fmSlip = document.getElementById('fmSlip');
  var fmSlipNo = document.getElementById('fmSlipNo');
  var fmSlipDate = document.getElementById('fmSlipDate');
  var fmRank = document.getElementById('fmRank');
  var fmMotto = document.getElementById('fmMotto');
  var fmPoem = document.getElementById('fmPoem');
  var fmYi = document.getElementById('fmYi');
  var fmJi = document.getElementById('fmJi');
  var fmMeta = document.getElementById('fmMeta');
  var fmStamp = document.getElementById('fmStamp');
  var fmCtaLink = document.getElementById('fmCtaLink');
  var fmCtaFocus = document.getElementById('fmCtaFocus');
  var fmRedraw = document.getElementById('fmRedraw');
  var fmSaveImg = document.getElementById('fmSaveImg');
  var fmCopyTxt = document.getElementById('fmCopyTxt');
  var fmToast = document.getElementById('fmToast');

  var lastFortuneIdx = -1;
  var currentFortune = null;
  var currentFortuneDate = '';
  var shakingTimer = 0;
  var toastTimer = 0;
  var lastTriggerEl = null;

  function todayIso() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function todayDot() {
    return todayIso().replace(/-/g, '.');
  }

  function showFmToast(msg) {
    if (!fmToast) return;
    fmToast.textContent = msg;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { fmToast.textContent = ''; }, 2400);
  }

  function saveTodayFortune(idx) {
    try {
      localStorage.setItem(FORTUNE_STORE_KEY, JSON.stringify({ date: todayIso(), idx: idx }));
    } catch (e) {}
  }

  function loadTodayFortuneIdx() {
    try {
      var raw = localStorage.getItem(FORTUNE_STORE_KEY);
      if (!raw) return -1;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.date === todayIso() && typeof parsed.idx === 'number' && FORTUNES[parsed.idx]) {
        return parsed.idx;
      }
    } catch (e) {}
    return -1;
  }

  function updateHeroFortuneBar(f) {
    if (!fortuneBar || !f) return;
    fortuneBar.innerHTML =
      '<span class="hf-rank">' + f.rank + '</span>' +
      '<span class="hf-text"><b>' + f.motto + '</b> · ' + f.yi + '</span>' +
      '<span class="hf-go">展开签文 →</span>';
    fortuneBar.hidden = false;
    fortuneBar.classList.remove('pop');
    void fortuneBar.offsetWidth;
    fortuneBar.classList.add('pop');
    if (fortuneBtn) fortuneBtn.textContent = '查看今日上岸签';
    var qEl = document.getElementById('dsQuote');
    if (qEl) qEl.hidden = true;
  }

  function triggerSealEffect(originEl, label) {
    if (!paused) {
      var hr = hero.getBoundingClientRect();
      var ox = W * 0.16, oy = H * 0.34;
      if (originEl) {
        var er = originEl.getBoundingClientRect();
        ox = er.left - hr.left + er.width / 2;
        oy = er.top - hr.top + er.height / 2;
      }
      var bless = label || BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)];
      spawnRipple(ox, oy, { seal: true, tone: 'red', sparks: 20, maxR: 220, text: bless });
    }
    if (sealBtn) {
      sealBtn.classList.remove('stamped');
      void sealBtn.offsetWidth;
      sealBtn.classList.add('stamped');
    }
  }

  function renderSlip(f) {
    currentFortune = f;
    currentFortuneDate = todayIso();
    if (!modal) return;
    if (fmSlipNo) fmSlipNo.textContent = f.no;
    if (fmSlipDate) fmSlipDate.textContent = todayDot();
    if (fmRank) fmRank.textContent = f.rank;
    if (fmMotto) fmMotto.textContent = f.motto;
    if (fmPoem) fmPoem.textContent = f.poem;
    if (fmYi) fmYi.textContent = f.yi;
    if (fmJi) fmJi.textContent = f.ji;
    if (fmStamp) {
      fmStamp.textContent = f.stamp || '上岸';
      fmStamp.classList.remove('stamped');
    }
    if (fmMeta) {
      fmMeta.innerHTML =
        '<span class="fm-meta-chip">幸运科 <b>' + f.subj + '</b></span>' +
        '<span class="fm-meta-chip">吉时 <b>' + f.slot + '</b></span>' +
        '<span class="fm-meta-chip">幸运符 <b>' + f.sym + '</b></span>';
    }
    if (f.href === '#focus') {
      if (fmCtaLink) fmCtaLink.hidden = true;
      if (fmCtaFocus) {
        fmCtaFocus.hidden = false;
        fmCtaFocus.textContent = f.cta + ' →';
      }
    } else {
      if (fmCtaFocus) fmCtaFocus.hidden = true;
      if (fmCtaLink) {
        fmCtaLink.hidden = false;
        fmCtaLink.href = f.href;
        fmCtaLink.textContent = f.cta + ' →';
      }
    }
    if (fmToast) fmToast.textContent = '';

    if (fmStage) fmStage.hidden = true;
    if (fmResult) fmResult.hidden = false;
    if (fmSlip) {
      fmSlip.style.animation = 'none';
      void fmSlip.offsetWidth;
      fmSlip.style.animation = '';
    }
    if (fmStamp) {
      setTimeout(function () {
        if (fmStamp) fmStamp.classList.add('stamped');
      }, 150);
    }
    updateHeroFortuneBar(f);
  }

  function pickNextFortuneIdx() {
    var idx = Math.floor(Math.random() * FORTUNES.length);
    if (idx === lastFortuneIdx) idx = (idx + 1) % FORTUNES.length;
    lastFortuneIdx = idx;
    return idx;
  }

  function showStageAndShake(autoShake) {
    if (shakingTimer) { clearTimeout(shakingTimer); shakingTimer = 0; }
    if (fmResult) fmResult.hidden = true;
    if (fmStage) fmStage.hidden = false;
    if (fmShakerWrap) fmShakerWrap.classList.remove('is-shaking');
    if (fmShakerHint) fmShakerHint.textContent = '点击签筒开始摇签';
    if (fmDrawNow) {
      fmDrawNow.disabled = false;
      fmDrawNow.textContent = '摇动签筒 · 抽上岸签';
    }
    if (autoShake) {
      startShake();
    }
  }

  function startShake() {
    if (shakingTimer) return;
    var nextIdx = pickNextFortuneIdx();
    saveTodayFortune(nextIdx);
    var nextF = FORTUNES[nextIdx];

    if (reducedMotion) {
      renderSlip(nextF);
      return;
    }

    if (fmShakerWrap) {
      fmShakerWrap.classList.remove('is-shaking');
      void fmShakerWrap.offsetWidth;
      fmShakerWrap.classList.add('is-shaking');
    }
    if (fmShakerHint) fmShakerHint.textContent = '竹签轻响，正在为你落签…';
    if (fmDrawNow) {
      fmDrawNow.disabled = true;
      fmDrawNow.textContent = '摇签中…';
    }

    shakingTimer = setTimeout(function () {
      shakingTimer = 0;
      if (fmShakerWrap) fmShakerWrap.classList.remove('is-shaking');
      if (fmDrawNow) {
        fmDrawNow.disabled = false;
        fmDrawNow.textContent = '摇动签筒 · 抽上岸签';
      }
      renderSlip(nextF);
      triggerSealEffect(sealBtn, nextF.rank);
    }, 960);
  }

  function openFortuneModal(originEl, modeOpt) {
    if (!modal) return;
    lastTriggerEl = originEl || document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    // 跨午夜 00:00 后自动失效昨日缓存签文，避免旧签配新日期
    if (currentFortune && currentFortuneDate && currentFortuneDate !== todayIso()) {
      currentFortune = null;
      currentFortuneDate = '';
    }
    if (modeOpt === 'show' && currentFortune) {
      renderSlip(currentFortune);
    } else {
      showStageAndShake(modeOpt !== 'idle');
    }

    if (fmDialog) {
      setTimeout(function () { try { fmDialog.focus(); } catch (e) {} }, 20);
    }
  }

  function closeFortuneModal() {
    if (!modal || modal.hidden) return;
    if (shakingTimer) { clearTimeout(shakingTimer); shakingTimer = 0; }
    if (fmShakerWrap) fmShakerWrap.classList.remove('is-shaking');
    if (fmDrawNow) { fmDrawNow.disabled = false; fmDrawNow.textContent = '摇动签筒'; }
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      try { lastTriggerEl.focus(); } catch (e) {}
    }
  }

  function wrapCanvasText(c, text, maxW) {
    var lines = [];
    var cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        continue;
      }
      var test = cur + ch;
      if (c.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function saveFortunePoster() {
    if (!currentFortune) return;
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    ready.then(renderAndExportPoster).catch(renderAndExportPoster);
  }

  function renderAndExportPoster() {
    if (!currentFortune) return;
    syncPalette();
    var f = currentFortune;
    var Wp = 900, Hp = 1280;
    var cvs = document.createElement('canvas');
    cvs.width = Wp;
    cvs.height = Hp;
    var c = cvs.getContext('2d');
    if (!c) return;

    var bg = rgba(palette.paper, 1);
    var ink = rgba(palette.ink, 1);
    var inkSoft = rgba(palette.ink, 0.72);
    var muted = rgba(palette.ink, 0.5);
    var red = rgba(palette.red, 1);
    var accent = rgba(palette.accent, 1);
    var line = rgba(palette.ink, 0.16);
    var serif = '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
    var sans = '"Noto Sans SC", -apple-system, "PingFang SC", sans-serif';

    // Paper base & subtle atmospheric washes
    c.fillStyle = bg;
    c.fillRect(0, 0, Wp, Hp);
    if (!palette.isEink) {
      var g1 = c.createRadialGradient(140, 140, 20, 140, 140, 420);
      g1.addColorStop(0, rgba(palette.red, palette.isDark ? 0.14 : 0.08));
      g1.addColorStop(1, rgba(palette.red, 0));
      c.fillStyle = g1;
      c.fillRect(0, 0, Wp, Hp);

      var g2 = c.createRadialGradient(Wp - 120, Hp - 150, 20, Wp - 120, Hp - 150, 460);
      g2.addColorStop(0, rgba(palette.accent, palette.isDark ? 0.14 : 0.08));
      g2.addColorStop(1, rgba(palette.accent, 0));
      c.fillStyle = g2;
      c.fillRect(0, 0, Wp, Hp);
    }

    // Outer & inner hairline frame
    c.strokeStyle = rgba(palette.red, 0.55);
    c.lineWidth = 3;
    c.strokeRect(42, 42, Wp - 84, Hp - 84);
    c.strokeStyle = line;
    c.lineWidth = 1.5;
    c.strokeRect(58, 58, Wp - 116, Hp - 116);

    // Header: number + date
    c.fillStyle = muted;
    c.font = '600 24px ' + serif;
    c.textAlign = 'left';
    c.fillText(f.no, 96, 124);
    c.textAlign = 'right';
    c.font = '600 22px "IBM Plex Mono", monospace';
    c.fillText(todayDot(), Wp - 96, 124);

    c.strokeStyle = line;
    c.setLineDash([6, 6]);
    c.beginPath();
    c.moveTo(96, 152);
    c.lineTo(Wp - 96, 152);
    c.stroke();
    c.setLineDash([]);

    // Rank badge
    var badgeW = 200, badgeH = 58, badgeX = (Wp - badgeW) / 2, badgeY = 202;
    c.fillStyle = red;
    c.fillRect(badgeX, badgeY, badgeW, badgeH);
    c.strokeStyle = rgba(palette.paper, 0.45);
    c.lineWidth = 2;
    c.strokeRect(badgeX + 6, badgeY + 6, badgeW - 12, badgeH - 12);
    c.fillStyle = bg;
    c.font = '700 30px ' + serif;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(f.rank.split('').join(' '), Wp / 2, badgeY + badgeH / 2 + 1);

    // Motto
    c.fillStyle = ink;
    c.font = '700 46px ' + serif;
    c.fillText(f.motto, Wp / 2, 336);

    // Poem
    c.fillStyle = inkSoft;
    c.font = '600 30px ' + serif;
    var poemLines = f.poem.split('\n');
    for (var pi = 0; pi < poemLines.length; pi++) {
      c.fillText(poemLines[pi], Wp / 2, 424 + pi * 54);
    }

    // Divider "解 签"
    c.strokeStyle = line;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(96, 560);
    c.lineTo(Wp / 2 - 58, 560);
    c.moveTo(Wp / 2 + 58, 560);
    c.lineTo(Wp - 96, 560);
    c.stroke();
    c.fillStyle = muted;
    c.font = '700 22px ' + serif;
    c.fillText('解  签', Wp / 2, 560);

    // 宜 / 忌 cards (adaptive height to prevent 3-line overflow)
    var drawYj = function (y, tag, text, toneRgb) {
      var bx = 96, bw = Wp - 192;
      c.font = '500 26px ' + sans;
      var lines = wrapCanvasText(c, text, bw - 134);
      var lineH = 36;
      var bh = Math.max(122, lines.length * lineH + 46);
      c.fillStyle = rgba(toneRgb, palette.isDark ? 0.14 : 0.08);
      c.fillRect(bx, y, bw, bh);
      c.strokeStyle = rgba(toneRgb, 0.34);
      c.lineWidth = 1.5;
      c.strokeRect(bx, y, bw, bh);

      c.fillStyle = rgba(toneRgb, 1);
      c.fillRect(bx + 26, y + (bh - 56) / 2, 56, 56);
      c.fillStyle = bg;
      c.font = '700 30px ' + serif;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(tag, bx + 54, y + bh / 2 + 1);

      c.fillStyle = ink;
      c.font = '500 26px ' + sans;
      c.textAlign = 'left';
      c.textBaseline = 'top';
      var totalH = lines.length * lineH - 8;
      var startY = y + (bh - totalH) / 2;
      for (var li = 0; li < lines.length; li++) {
        c.fillText(lines[li], bx + 106, startY + li * lineH);
      }
      return y + bh;
    };
    var yAfterYi = drawYj(604, '宜', f.yi, palette.accent);
    var yAfterJi = drawYj(yAfterYi + 22, '忌', f.ji, palette.red);

    // Meta line
    c.fillStyle = muted;
    c.font = '600 23px ' + sans;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('幸运科：' + f.subj + '   ·   吉时：' + f.slot + '   ·   幸运符：' + f.sym, Wp / 2, Math.max(948, yAfterJi + 54));

    // Footer + vermilion seal
    c.strokeStyle = line;
    c.setLineDash([6, 6]);
    c.beginPath();
    c.moveTo(96, 1020);
    c.lineTo(Wp - 96, 1020);
    c.stroke();
    c.setLineDash([]);

    c.textAlign = 'left';
    c.fillStyle = ink;
    c.font = '700 26px ' + serif;
    c.fillText('考研资料总库', 96, 1094);
    c.fillStyle = muted;
    c.font = '500 21px ' + sans;
    c.fillText('kaoyan.feikntn111.com · 每日上岸吉签', 96, 1136);

    // Rotated square stamp
    c.save();
    c.translate(Wp - 148, 1112);
    c.rotate(-0.14);
    c.strokeStyle = red;
    c.lineWidth = 4;
    c.strokeRect(-44, -44, 88, 88);
    c.lineWidth = 1.6;
    c.strokeRect(-36, -36, 72, 72);
    c.fillStyle = red;
    c.font = '700 30px ' + serif;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(f.stamp || '上岸', 0, 2);
    c.restore();

    var fileName = '考研上岸签-' + f.rank + '-' + todayIso().replace(/-/g, '') + '.png';
    var downloadBlobOrUrl = function (href, revokeAfter) {
      var isIOS = /iP(hone|ad|od)/.test(navigator.userAgent);
      if (isIOS) {
        window.open(href, '_blank', 'noopener');
        showFmToast('已在新标签打开签图，长按图片即可保存');
        return;
      }
      var a = document.createElement('a');
      a.download = fileName;
      a.href = href;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revokeAfter) setTimeout(function () { URL.revokeObjectURL(href); }, 5000);
      showFmToast('签图已保存为 PNG');
    };
    try {
      if (cvs.toBlob) {
        cvs.toBlob(function (blob) {
          if (!blob) { downloadBlobOrUrl(cvs.toDataURL('image/png'), false); return; }
          downloadBlobOrUrl(URL.createObjectURL(blob), true);
        }, 'image/png');
      } else {
        downloadBlobOrUrl(cvs.toDataURL('image/png'), false);
      }
    } catch (e) {
      showFmToast('保存失败，请截图留念');
    }
  }

  function copyFortuneText() {
    if (!currentFortune) return;
    var f = currentFortune;
    var txt = [
      '【考研资料总库 · 今日上岸签】' + todayDot(),
      f.no + ' · ' + f.rank + '｜' + f.motto,
      f.poem,
      '宜：' + f.yi,
      '忌：' + f.ji,
      '幸运科：' + f.subj + ' · 吉时：' + f.slot + ' · 幸运符：' + f.sym
    ].join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        showFmToast('已复制签文到剪贴板');
      }).catch(function () {
        window.prompt('复制今日签文：', txt);
      });
    } else {
      window.prompt('复制今日签文：', txt);
    }
  }

  // Restore today's drawn fortune silently into the compact hero summary bar
  var savedTodayIdx = loadTodayFortuneIdx();
  if (savedTodayIdx >= 0) {
    lastFortuneIdx = savedTodayIdx;
    currentFortune = FORTUNES[savedTodayIdx];
    currentFortuneDate = todayIso();
    updateHeroFortuneBar(currentFortune);
  }

  if (sealBtn) {
    sealBtn.addEventListener('click', function () {
      triggerSealEffect(sealBtn);
      openFortuneModal(sealBtn, 'shake');
    });
  }
  if (fortuneBtn) {
    fortuneBtn.addEventListener('click', function () {
      triggerSealEffect(fortuneBtn);
      openFortuneModal(fortuneBtn, currentFortune ? 'show' : 'shake');
    });
  }
  if (fortuneBar) {
    fortuneBar.addEventListener('click', function () {
      openFortuneModal(fortuneBar, currentFortune ? 'show' : 'shake');
    });
    fortuneBar.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openFortuneModal(fortuneBar, currentFortune ? 'show' : 'shake');
      }
    });
  }
  if (fmShaker) fmShaker.addEventListener('click', startShake);
  if (fmDrawNow) fmDrawNow.addEventListener('click', startShake);
  if (fmRedraw) fmRedraw.addEventListener('click', function () { showStageAndShake(true); });
  if (fmSaveImg) fmSaveImg.addEventListener('click', saveFortunePoster);
  if (fmCopyTxt) fmCopyTxt.addEventListener('click', copyFortuneText);
  if (fmCtaFocus) {
    fmCtaFocus.addEventListener('click', function () {
      closeFortuneModal();
      var fbtn = document.getElementById('ky-fbtn');
      if (fbtn) fbtn.click();
    });
  }
  if (fmClose) fmClose.addEventListener('click', closeFortuneModal);
  if (modal) {
    modal.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-fm-close]')) closeFortuneModal();
    });
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && modal && !modal.hidden) {
      ev.preventDefault();
      closeFortuneModal();
    }
  });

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
    if (palette.isEink && !paused && savedPause !== '0') {
      paused = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      applyPauseUI();
    }
    if (paused) renderStaticFrame();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-style', 'data-theme'] });

  if (window.matchMedia) {
    var dm = window.matchMedia('(prefers-color-scheme: dark)');
    if (dm.addEventListener) dm.addEventListener('change', function () { syncPalette(); if (paused) renderStaticFrame(); });
  }

  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { resize(false); }, 150);
  }, { passive: true });

  syncPalette();
  applyModeUI();
  applyPauseUI();
  resize(true);
  startLoop();
})();
