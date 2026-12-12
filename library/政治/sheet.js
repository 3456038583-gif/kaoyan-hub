/* 解题手册：左侧目录高亮 / 窄屏折叠 / 答案遮挡 */
(function () {
  var nav = document.getElementById('opSideNav');
  if (nav) {
    var links = [].slice.call(nav.querySelectorAll('a'));
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    function highlight() {
      var y = window.scrollY + 130, cur = 0;
      for (var i = 0; i < targets.length; i++) {
        var t = targets[i];
        if (t && t.getBoundingClientRect().top + window.scrollY <= y) cur = i;
      }
      for (var j = 0; j < links.length; j++) links[j].classList.toggle('on', j === cur);
    }
    window.addEventListener('scroll', highlight, { passive: true });
    window.addEventListener('resize', highlight);
    highlight();

    var btn = document.getElementById('opSideBtn');
    var side = document.getElementById('opSide');
    if (btn && side) {
      btn.addEventListener('click', function () {
        var open = side.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
        btn.textContent = open ? '目录 ▴' : '目录 ▾';
      });
      nav.addEventListener('click', function (e) {
        if (e.target.closest('a') && window.innerWidth <= 1080) {
          side.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
          btn.textContent = '目录 ▾';
        }
      });
    }
  }

  /* 侧栏折叠：默认显示，可隐藏，状态记在本地 */
  (function () {
    var layout = document.querySelector('.op-layout');
    if (!layout) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-toggle';
    document.body.appendChild(btn);
    var K = 'kaoyan-jieti-nav.v1';
    function apply(off, persist) {
      layout.classList.toggle('nav-off', off);
      btn.textContent = '☰ 目录';
      btn.hidden = !off;
      btn.setAttribute('aria-expanded', String(!off));
      btn.title = off ? '显示左侧目录' : '隐藏左侧目录';
      if (persist) { try { localStorage.setItem(K, off ? 'off' : 'on'); } catch (e) {} }
    }
    var off = false;
    try { off = localStorage.getItem(K) === 'off'; } catch (e) {}
    apply(off, false);
    btn.addEventListener('click', function () { apply(false, true); });
    var hideBtn = document.querySelector('.op-side-hide');
    if (hideBtn) hideBtn.addEventListener('click', function () { apply(true, true); });
  })();

  /* 答题：单选/多选统一先选选项，点「提交」后判定并展开答案与解析 */
  (function () {
    var ansKey = document.body.dataset.ansKey || (document.body.classList.contains('tf-page') ? 'tf' : '');
    var KEY = 'kaoyan-jieti-ans.v1' + (ansKey ? ':' + ansKey : '');
    var LAB = { T: '正确', F: '错误' };
    var cards = [].slice.call(document.querySelectorAll('.qcard[data-ans]'));
    if (!cards.length) return;
    var store = {};
    try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
    function same(a, b) { return a.split('').sort().join('') === b.split('').sort().join(''); }

    var hud = document.createElement('div');
    hud.className = 'quiz-hud';
    hud.innerHTML = '<span>已答 <b class="qh-n">0</b> / ' + cards.length +
      ' · 对 <b class="qh-ok">0</b></span><button type="button" class="qh-r">清空</button>';
    document.body.appendChild(hud);
    var hudN = hud.querySelector('.qh-n');
    var hudOk = hud.querySelector('.qh-ok');

    function stat() {
      var n = 0, ok = 0;
      cards.forEach(function (q) {
        var r = store[q.dataset.no];
        if (r) { n++; if (r.ok) ok++; }
      });
      hudN.textContent = n;
      hudOk.textContent = ok;
    }

    var resets = [];

    cards.forEach(function (q) {
      var no = q.dataset.no;
      var ans = q.dataset.ans || '';
      var multi = q.dataset.type === 'multi';
      var opts = [].slice.call(q.querySelectorAll('.opt'));
      var sub = q.querySelector('.qsub');
      var redo = q.querySelector('.qredo');
      var res = q.querySelector('.qres');
      var sel = [];
      var done = false;

      function resetCard() {
        sel = [];
        done = false;
        if (res) { res.hidden = true; res.innerHTML = ''; }
        paint();
      }
      resets.push(resetCard);

      function paint() {
        opts.forEach(function (b) {
          var k = b.dataset.k;
          var on = sel.indexOf(k) >= 0;
          var hit = ans.indexOf(k) >= 0;
          b.classList.toggle('sel', !done && on);
          b.classList.toggle('tru', done && hit && (on || !multi));
          b.classList.toggle('err', done && on && !hit);
          b.classList.toggle('miss', done && multi && !on && hit);
          b.setAttribute('aria-pressed', String(on));
          b.disabled = done;
        });
        var right = done && same(sel.join(''), ans);
        q.classList.toggle('done-ok', right);
        q.classList.toggle('done-no', done && !right);
        var minNeed = multi ? 2 : 1;
        if (sub) {
          sub.hidden = done;
          sub.textContent = (multi && sel.length === 1) ? '多选至少选 2 项' : '提交';
          sub.disabled = sel.length < minNeed;
        }
        if (redo) redo.hidden = !done;
      }

      function fmt(a) { return a ? a.split('').map(function (c) { return LAB[c] || c; }).join('') : '—'; }

      function reveal() {
        var mine = sel.slice().sort().join('');
        var right = same(mine, ans);
        var src = document.getElementById('a' + ('000' + no).slice(-3));
        var origBody = src && (src.querySelector('.kbody-orig') || src.querySelector('.kbody'));
        var aiBody = src && src.querySelector('.kbody-ai');
        var isHat = src && src.dataset.hat === '1';
        var headerHtml = '<p class="qline"><span class="qtag">正确答案</span><b class="qans">' + fmt(ans) +
          '</b><span class="qtag">你的作答</span><b class="qans ' + (right ? 'qgood' : 'qbad') + '">' +
          fmt(mine) + '</b><span class="' + (right ? 'qgood' : 'qbad') + '">' +
          (right ? '答对了' : '答错了') + '</span></p>';
        if (aiBody) {
          var hatBadge = isHat ? '<span class="qexp-hat">帽子题</span>' : '';
          res.innerHTML = headerHtml
            + '<div class="qexp-blk qexp-blk--orig">'
            + '<p class="qexp-h"><span class="qexp-badge orig">原书配套解析</span>' + hatBadge + '</p>'
            + '<div class="qexp qexp-orig"></div></div>'
            + '<div class="qexp-blk qexp-blk--ai">'
            + '<p class="qexp-h"><span class="qexp-badge ai">补充精解</span></p>'
            + '<div class="qexp qexp-ai"></div></div>';
          if (origBody) res.querySelector('.qexp-orig').innerHTML = origBody.innerHTML;
          res.querySelector('.qexp-ai').innerHTML = aiBody.innerHTML;
        } else {
          res.innerHTML = headerHtml + '<p class="qexp-h">解析</p><div class="qexp"></div>';
          if (origBody) res.querySelector('.qexp').innerHTML = origBody.innerHTML;
        }
        res.hidden = false;
      }

      function commit() {
        done = true;
        var mine = sel.slice().sort().join('');
        store[no] = { c: mine, ok: same(mine, ans) };
        save();
        paint();
        reveal();
        stat();
      }

      opts.forEach(function (b) {
        b.addEventListener('click', function () {
          if (done) return;
          var k = b.dataset.k;
          if (multi) {
            var i = sel.indexOf(k);
            if (i >= 0) sel.splice(i, 1); else sel.push(k);
          } else {
            sel = (sel[0] === k) ? [] : [k];
          }
          paint();
        });
      });
      if (sub) sub.addEventListener('click', function () {
        var minNeed = multi ? 2 : 1;
        if (!done && sel.length >= minNeed) commit();
      });
      if (redo) redo.addEventListener('click', function () {
        sel = [];
        done = false;
        delete store[no];
        save();
        res.hidden = true;
        res.innerHTML = '';
        paint();
        stat();
      });

      var old = store[no];
      if (old) {
        sel = (old.c || '').split('');
        done = true;
        paint();
        reveal();
      } else {
        paint();
      }
    });

    hud.querySelector('.qh-r').addEventListener('click', function () {
      if (!confirm('清空全部作答记录？')) return;
      store = {};
      save();
      resets.forEach(function (fn) { fn(); });
      stat();
      window.dispatchEvent(new CustomEvent('quiz:reset'));
    });

    stat();

    /* 知识点 347 题筛选与检索（仅在存在 #kpFilterBar 的页面激活） */
    var bar = document.getElementById('kpFilterBar');
    if (bar) {
      var mode = 'all';
      var qInput = document.getElementById('kpSearch');
      var countEl = document.getElementById('kpCount');
      var chips = [].slice.call(bar.querySelectorAll('.kp-chip[data-f]'));
      var secs = [].slice.call(document.querySelectorAll('.op-sec[data-subj]'));

      function applyFilter() {
        var kw = (qInput && qInput.value.trim().toLowerCase()) || '';
        var shown = 0;
        secs.forEach(function (sec) {
          var secCards = [].slice.call(sec.querySelectorAll('.qcard[data-ans]'));
          var secVisible = 0;
          secCards.forEach(function (c) {
            var ok = true;
            var subj = c.dataset.subj || '';
            var isMock = c.dataset.mock === '1';
            var doneOk = c.classList.contains('done-ok');
            var doneNo = c.classList.contains('done-no');
            if (mode === '马原' || mode === '史纲' || mode === '其他') ok = subj === mode;
            else if (mode === 'real') ok = !isMock;
            else if (mode === 'mock') ok = isMock;
            else if (mode === 'todo') ok = !doneOk && !doneNo;
            else if (mode === 'wrong') ok = doneNo;
            if (ok && kw) {
              var hay = (c.dataset.search || c.textContent || '').toLowerCase();
              ok = hay.indexOf(kw) >= 0;
            }
            c.hidden = !ok;
            if (ok) { shown++; secVisible++; }
          });
          /* 知识点小标题按其后续卡片可见性同步显示/隐藏 */
          var grid = sec.querySelector('.card-grid');
          if (grid) {
            var children = [].slice.call(grid.children);
            for (var i = 0; i < children.length; i++) {
              if (!children[i].classList.contains('kp-grp-head')) continue;
              var hasVis = false;
              for (var j = i + 1; j < children.length && !children[j].classList.contains('kp-grp-head'); j++) {
                if (!children[j].hidden) { hasVis = true; break; }
              }
              children[i].hidden = !hasVis;
            }
          }
          sec.hidden = secVisible === 0;
        });
        if (countEl) countEl.textContent = shown + ' / ' + cards.length + ' 题';
      }

      chips.forEach(function (btn) {
        btn.addEventListener('click', function () {
          mode = btn.dataset.f || 'all';
          chips.forEach(function (b) {
            var on = b === btn;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', String(on));
          });
          applyFilter();
        });
      });
      if (qInput) qInput.addEventListener('input', applyFilter);
      window.addEventListener('quiz:reset', applyFilter);
      applyFilter();
    }

    /* B 站时间戳弹窗播放器：支持手机/平板直接站内播放或一键唤起 B 站 App（start_progress 毫秒级空降） */
    if (document.querySelector('.kts-link[data-bvid]')) {
      var sheet = document.createElement('div');
      sheet.className = 'bili-sheet';
      sheet.hidden = true;
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      sheet.innerHTML =
        '<div class="bili-panel">' +
        '<div class="bili-bar">' +
        '<span class="bili-title" id="biliTitle"></span>' +
        '<a class="bili-btn bili-btn--app" id="biliAppBtn" href="#">唤起 B 站 App</a>' +
        '<a class="bili-btn" id="biliWebBtn" href="#" target="_blank" rel="noopener noreferrer">B 站网页打开 ↗</a>' +
        '<button type="button" class="bili-close" id="biliClose" aria-label="关闭">×</button>' +
        '</div>' +
        '<div class="bili-frame-wrap"><iframe id="biliFrame" allowfullscreen="true" allow="autoplay; fullscreen" referrerpolicy="no-referrer"></iframe></div>' +
        '<p class="bili-foot" id="biliFoot"></p>' +
        '</div>';
      document.body.appendChild(sheet);

      var bTitle = document.getElementById('biliTitle');
      var bApp = document.getElementById('biliAppBtn');
      var bWeb = document.getElementById('biliWebBtn');
      var bFrame = document.getElementById('biliFrame');
      var bFoot = document.getElementById('biliFoot');
      var bClose = document.getElementById('biliClose');

      function closeBili() {
        sheet.hidden = true;
        bFrame.src = 'about:blank';
        document.body.style.overflow = '';
      }

      function openBili(link) {
        var bvid = link.dataset.bvid || '';
        var aid = link.dataset.aid || '';
        var cid = link.dataset.cid || '';
        var sec = Number(link.dataset.sec || 0);
        var ms = sec * 1000;
        var ts = link.dataset.ts || '';
        var qno = link.dataset.qno || '';
        bTitle.textContent = '习题 ' + qno + ' 视频精讲 · ▶ ' + ts;
        bApp.href = 'bilibili://video/' + bvid + '?page=1&start_progress=' + ms + '&t=' + sec;
        bWeb.href = 'https://www.bilibili.com/video/' + bvid + '/?t=' + sec + '&start_progress=' + ms;
        bFoot.textContent = '手机 / 平板提示：点「唤起 B 站 App」可精确空降至 ' + ts + '（毫秒定位）；若暂不切 App，可直接点上方播放器站内观看。';
        bFrame.src = 'https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(bvid) +
          (aid ? '&aid=' + encodeURIComponent(aid) : '') +
          (cid ? '&cid=' + encodeURIComponent(cid) : '') +
          '&page=1&t=' + sec + '&danmaku=0&high_quality=1';
        sheet.hidden = false;
        document.body.style.overflow = 'hidden';
      }

      document.addEventListener('click', function (e) {
        var link = e.target.closest('.kts-link[data-bvid]');
        if (!link) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        openBili(link);
      });
      bClose.addEventListener('click', closeBili);
      sheet.addEventListener('click', function (e) { if (e.target === sheet) closeBili(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) closeBili(); });
    }
  })();
})();
