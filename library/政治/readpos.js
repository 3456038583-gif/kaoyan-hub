/* 政治一页纸手册 & 习题册：锚点精准定位 + 上次阅读/刷题位置自动记忆与恢复 */
(function () {
  var STORE_KEY = 'kyPolReadPos.v1';

  function getPageKey() {
    var k = document.body && document.body.dataset && document.body.dataset.readposKey;
    if (k) return k;
    var m = (location.pathname || '').match(/\/politics\/([a-z0-9_-]+)/i);
    return m ? m[1].replace(/\.html$/i, '').toLowerCase() : '';
  }

  var pageKey = getPageKey();
  if (!pageKey) return;

  /* 注入高亮与轻提示样式（兼容全部 6 套主题） */
  (function injectStyle() {
    if (document.getElementById('ky-readpos-css')) return;
    var st = document.createElement('style');
    st.id = 'ky-readpos-css';
    st.textContent =
      '.kcard--flash{animation:kyCardFlash 2.2s ease-out;}' +
      '@keyframes kyCardFlash{' +
      '0%{box-shadow:0 0 0 3px var(--accent,#2f6f6a),0 8px 26px rgba(0,0,0,.14);}' +
      '70%{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent,#2f6f6a) 55%,transparent),0 4px 16px rgba(0,0,0,.08);}' +
      '100%{box-shadow:0 0 0 0 transparent;}}' +
      '.ky-pos-toast{position:fixed;left:50%;bottom:max(22px,env(safe-area-inset-bottom,0px));z-index:110;' +
      'transform:translate(-50%,14px);opacity:0;pointer-events:none;' +
      'display:inline-flex;align-items:center;gap:10px;max-width:calc(100vw - 28px);' +
      'padding:8px 10px 8px 14px;border-radius:999px;' +
      'background:var(--surface,#fff);color:var(--ink,#1b211d);' +
      'border:1px solid color-mix(in srgb,var(--accent,#2f6f6a) 42%,var(--line,#d4d0c5));' +
      'box-shadow:0 10px 28px rgba(0,0,0,.16);font-family:var(--sans);font-size:12.5px;line-height:1.4;' +
      'transition:opacity .22s ease,transform .22s ease;}' +
      '.ky-pos-toast.on{opacity:1;transform:translate(-50%,0);pointer-events:auto;}' +
      '.ky-pos-toast-txt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.ky-pos-toast-btn{appearance:none;border:0;border-radius:999px;padding:3px 10px;cursor:pointer;' +
      'background:var(--accent,#2f6f6a);color:var(--accent-ink,#fff);font:inherit;font-size:12px;font-weight:600;white-space:nowrap;}' +
      '.ky-pos-toast-btn:hover{filter:brightness(1.08);}';
    document.head.appendChild(st);
  })();

  function readAll() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }

  function writePos(rec) {
    try {
      var all = readAll();
      all[pageKey] = rec;
      localStorage.setItem(STORE_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  function calcTopOffset() {
    var sb = document.querySelector('.sitebar');
    var pb = document.querySelector('.pbar');
    var h = 16;
    if (sb) h += sb.getBoundingClientRect().height;
    if (pb) h += pb.getBoundingClientRect().height;
    return h;
  }

  function getLabel(el) {
    if (!el) return '';
    var kno = el.querySelector('.kno');
    var h4 = el.querySelector('h4');
    if (kno) {
      var base = kno.textContent.trim();
      if (h4) {
        var t = h4.textContent.trim();
        if (t.length > 12) t = t.slice(0, 12) + '…';
        return base + ' ' + t;
      }
      return base;
    }
    var ban = el.querySelector('.sb-t') || el.querySelector('.sec-banner') || el;
    var txt = (ban.textContent || '').trim().replace(/\s+/g, ' ');
    return txt.length > 16 ? txt.slice(0, 16) + '…' : txt;
  }

  function flashEl(el) {
    if (!el || !el.classList || !el.classList.contains('kcard')) return;
    el.classList.remove('kcard--flash');
    void el.offsetWidth;
    el.classList.add('kcard--flash');
  }

  var toastEl = null;
  var toastTimer = null;
  function showToast(label) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'ky-pos-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.innerHTML =
        '<span class="ky-pos-toast-txt"></span>' +
        '<button type="button" class="ky-pos-toast-btn">回顶部</button>';
      document.body.appendChild(toastEl);
      toastEl.querySelector('.ky-pos-toast-btn').addEventListener('click', function () {
        userInteracted = true;
        restoring = true;
        hideToast();
        writePos({ y: 0, t: Date.now() });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(function () { restoring = false; }, 900);
      });
    }
    toastEl.querySelector('.ky-pos-toast-txt').textContent =
      label ? ('已回到上次位置 · ' + label) : '已回到上次浏览位置';
    requestAnimationFrame(function () { toastEl.classList.add('on'); });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 3800);
  }
  function hideToast() {
    if (toastEl) toastEl.classList.remove('on');
  }

  function isVisible(el) {
    return !!(el && !el.hidden && el.offsetParent !== null);
  }

  function captureCurrent() {
    var sy = Math.round(window.scrollY || 0);
    if (sy < 140) return { y: 0, t: Date.now() };
    var topOff = calcTopOffset();
    var nodes = document.querySelectorAll('article.kcard[id], section.op-sec[id], h3.sub-banner[id]');
    var bestCard = null;
    var bestAny = null;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!isVisible(el)) continue;
      var r = el.getBoundingClientRect();
      if (r.bottom < topOff + 28) continue;
      if (!bestAny) bestAny = { el: el, r: r };
      if (el.classList.contains('kcard')) {
        bestCard = { el: el, r: r };
        break;
      }
      if (r.top > topOff + 260) break;
    }
    var pick = bestCard || bestAny;
    if (pick) {
      var isCard = pick.el.classList.contains('kcard');
      return {
        id: pick.el.id,
        off: isCard ? 0 : Math.max(0, Math.round(topOff - pick.r.top)),
        y: sy,
        label: getLabel(pick.el),
        t: Date.now()
      };
    }
    return { y: sy, t: Date.now() };
  }

  function instantScrollTo(y) {
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, y);
    root.style.scrollBehavior = prev;
  }

  function scrollToRecord(rec, shouldFlash) {
    if (!rec) return false;
    var topOff = calcTopOffset();
    var el = rec.id ? document.getElementById(rec.id) : null;
    var targetY = null;
    if (el && isVisible(el)) {
      targetY = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - topOff + (rec.off || 0)));
    } else if (typeof rec.y === 'number' && rec.y > 0) {
      targetY = rec.y;
    }
    if (targetY === null) return false;
    instantScrollTo(targetY);
    if (shouldFlash && el) flashEl(el);
    return true;
  }

  var userInteracted = false;
  var restoring = false;
  var activeTarget = null;
  var ro = null;

  function markInteracted() {
    userInteracted = true;
    restoring = false;
    if (ro) { ro.disconnect(); ro = null; }
  }

  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, markInteracted, { passive: true });
  });

  function scheduleAlign(rec, flashFirst) {
    activeTarget = rec;
    scrollToRecord(rec, flashFirst);
    requestAnimationFrame(function () { if (!userInteracted) scrollToRecord(rec, false); });
    setTimeout(function () { if (!userInteracted) scrollToRecord(rec, false); }, 120);
    setTimeout(function () { if (!userInteracted) scrollToRecord(rec, false); }, 400);
    window.addEventListener('load', function () {
      if (!userInteracted && activeTarget === rec) {
        scrollToRecord(rec, false);
        setTimeout(function () { if (!userInteracted && activeTarget === rec) scrollToRecord(rec, false); }, 120);
      }
    }, { once: true });
    if (document.fonts) {
      if (document.fonts.ready) {
        document.fonts.ready.then(function () { if (!userInteracted && activeTarget === rec) scrollToRecord(rec, false); });
      }
      if (document.fonts.addEventListener) {
        document.fonts.addEventListener('loadingdone', function () {
          if (!userInteracted && activeTarget === rec) scrollToRecord(rec, false);
        });
      }
    }
    if (typeof ResizeObserver === 'function') {
      if (ro) ro.disconnect();
      var mainEl = document.querySelector('.op-main') || document.body;
      ro = new ResizeObserver(function () {
        if (userInteracted || activeTarget !== rec) {
          if (ro) { ro.disconnect(); ro = null; }
          return;
        }
        scrollToRecord(rec, false);
      });
      ro.observe(mainEl);
      setTimeout(function () { if (ro) { ro.disconnect(); ro = null; } }, 5000);
    }
  }

  function resolveHashRec() {
    var raw = (location.hash || '').slice(1);
    if (!raw) return null;
    var id = raw;
    try { id = decodeURIComponent(raw); } catch (e) {}
    return document.getElementById(id) ? { id: id, off: 0 } : null;
  }

  /* 初始定位：优先显式 #hash，其次自动恢复上次位置 */
  var hashRec = resolveHashRec();
  if (hashRec) {
    restoring = true;
    scheduleAlign(hashRec, true);
    var hEl = document.getElementById(hashRec.id);
    if (hEl) {
      writePos({ id: hashRec.id, off: 0, y: Math.round(window.scrollY || 0), label: getLabel(hEl), t: Date.now() });
    }
    setTimeout(function () { restoring = false; }, 1200);
  } else {
    var saved = readAll()[pageKey];
    var canRestore = saved && (
      (saved.id && document.getElementById(saved.id)) ||
      (typeof saved.y === 'number' && saved.y > 140)
    );
    if (canRestore) {
      try {
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      } catch (e) {}
      restoring = true;
      scheduleAlign(saved, true);
      showToast(saved.label || getLabel(saved.id ? document.getElementById(saved.id) : null));
      setTimeout(function () { restoring = false; }, 1400);
    }
  }

  /* 页内锚点跳转（如左侧目录 / 顶部板块栏 / 参见习题） */
  window.addEventListener('hashchange', function () {
    var h = resolveHashRec();
    if (!h) return;
    userInteracted = false;
    restoring = true;
    scrollToRecord(h, true);
    var el = document.getElementById(h.id);
    if (el) {
      writePos({ id: h.id, off: 0, y: Math.round(window.scrollY || 0), label: getLabel(el), t: Date.now() });
    }
    setTimeout(function () { restoring = false; }, 450);
  });

  /* 滚动防抖自动保存 */
  var saveTimer = null;
  function queueSave() {
    if (restoring) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (!restoring) writePos(captureCurrent());
    }, 160);
  }
  window.addEventListener('scroll', queueSave, { passive: true });

  /* 点击题目作答 / 展开知识点 / 播放时间戳时，立即精确记住该卡片 */
  document.addEventListener('click', function (e) {
    var card = e.target.closest('article.kcard[id]');
    if (card && e.target.closest('.opt, .qsub, .qredo, .kts-link')) {
      writePos({
        id: card.id,
        off: 0,
        y: Math.round(window.scrollY || 0),
        label: getLabel(card),
        t: Date.now()
      });
    }
  });

  /* 切页或关闭标签页前兜底写入 */
  function flushSave() {
    if (restoring) return;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    writePos(captureCurrent());
  }
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushSave();
  });
})();
