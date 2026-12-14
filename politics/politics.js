/* 考研政治 · 逐题练习 */
(function () {
  const P = window.__PPAPER__;
  if (!P) return;
  /* 解析补丁：来自《历年真题详解》解析包，单独存 data/ana-YYYY.js
     （生成脚本重写 data/YYYY.js 时不会丢），这里只补空缺，不覆盖已有内容 */
  (function mergeAna() {
    const dict = (window.__PANA__ || {})[String(P.year)] || {};
    (P.sections || []).forEach((s) => (s.questions || []).forEach((q) => {
      const e = dict[q.n];
      if (!e) return;
      if (e.ana && !q.ana) q.ana = e.ana;
      /* 分析题：站内原有的参考答案是残缺片段（从句子中间起头），
         解析包里是完整版，直接采用；包内没有时才保留站内原样 */
      if (e.ans && e.ans.length) q.ans = e.ans;
    }));
  })();
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const KEY = 'kaoyan-politics:' + P.id;
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  let picks = store.picks || {};
  let submitted = store.submitted || {};   // 已点「提交」的题号 → 才判对错、才计分
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ picks, submitted, t: Date.now() })); } catch (e) {}
  };

  /* 记住上次打开的政治试卷（真题 / 肖八 / 肖四）：裸入口 /politics/ 自动跳回上次那套卷 */
  const isX8 = String(P.id).indexOf('xiao8-') === 0;
  const isX4 = String(P.id).indexOf('xiao4-') === 0;
  const POL_POS_KEY = 'kaoyanPolitics.position.v1';
  const POL_LAST_KEY = 'kaoyanPolitics.lastPaper.v1';
  const POL_SCROLL_KEY = 'kaoyanPolitics.scrollPos.v1';
  try {
    const isBareEntry = (location.pathname === '/politics/' || location.pathname === '/politics/index.html') && !location.hash;
    if (isBareEntry) {
      let targetId = '';
      const lp = JSON.parse(localStorage.getItem(POL_LAST_KEY) || 'null');
      if (lp && typeof lp.id === 'string' && /^(20\d{2}|xiao8-[1-8]|xiao4-[1-4])$/.test(lp.id)) {
        targetId = lp.id;
      } else {
        const prev = JSON.parse(localStorage.getItem(POL_POS_KEY) || 'null');
        if (prev && /^20\d{2}$/.test(String(prev.y || ''))) targetId = String(prev.y);
      }
      if (targetId && targetId !== String(P.id)) {
        location.replace('/politics/' + targetId);
        return;
      }
    }
    localStorage.setItem(POL_LAST_KEY, JSON.stringify({ id: String(P.id), at: Date.now() }));
    if (!isX8 && !isX4 && /^\d{4}$/.test(String(P.id))) {
      localStorage.setItem(POL_POS_KEY, JSON.stringify({ y: Number(P.id) }));
    }
  } catch (e) { /* 禁用存储时仅本次会话有效 */ }

  /* 真题 / 肖八 / 肖四：记住各自上次做的那一套，子导航入口直接回到那一套 */
  try {
    if (isX8 || isX4) {
      const prevReal = JSON.parse(localStorage.getItem(POL_POS_KEY) || 'null');
      const realYear = prevReal && /^20\d{2}$/.test(String(prevReal.y || '')) ? String(prevReal.y) : '2026';
      const aReal = document.querySelector('.pmodgroup a.pmod[href="/politics/"]');
      if (aReal) aReal.setAttribute('href', '/politics/' + realYear);
    }
    const SX8 = 'kaoyanPolitics.xiao8.v1';
    if (isX8) {
      localStorage.setItem(SX8, String(P.id));
    } else {
      const last8 = localStorage.getItem(SX8);
      const a8 = document.querySelector('.pmodgroup a[href^="/politics/xiao8-"]');
      if (last8 && a8) a8.setAttribute('href', '/politics/' + last8);
    }
    const SX4 = 'kaoyanPolitics.xiao4.v1';
    if (isX4) {
      localStorage.setItem(SX4, String(P.id));
    } else {
      const last4 = localStorage.getItem(SX4);
      const a4 = document.querySelector('.pmodgroup a[href^="/politics/xiao4-"]');
      if (last4 && a4) a4.setAttribute('href', '/politics/' + last4);
    }
  } catch (e) { /* 忽略 */ }
  const isSub = (n) => !!submitted[n];

  /* ---------- 计分规则：单选 1 分/题，多选 2 分/题（全对才得分） ---------- */
  const PER = { single: 1, multi: 2 };
  const allQ = [];
  const qMeta = {};
  let objFull = 0;
  P.sections.forEach((s) => {
    const per = PER[s.kind] || 0;
    const qs = s.questions || [];
    if (per) objFull += per * qs.length;
    qs.forEach((q) => {
      allQ.push(q);
      qMeta[q.n] = { sec: s.id, kind: s.kind, per, answer: q.answer || '' };
    });
  });
  const objQ = allQ.filter((q) => qMeta[q.n].per);
  const fmt = (v) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1));
  const sortPick = (s) => [...new Set(s.split(''))].sort().join('');

  function stat() {
    let done = 0, right = 0, score = 0, objDone = 0;
    const bySec = {};
    P.sections.forEach((s) => {
      bySec[s.id] = { n: (s.questions || []).length, per: PER[s.kind] || 0, done: 0, right: 0, score: 0 };
    });
    objQ.forEach((q) => {
      const m = qMeta[q.n];
      const pick = picks[q.n];
      if (!pick || !submitted[q.n]) return;      // 只统计已提交的题
      done++; objDone++; bySec[m.sec].done++;
      if (pick === m.answer) {
        right++; score += m.per; bySec[m.sec].right++; bySec[m.sec].score += m.per;
      }
    });
    return { done, right, score, objDone, bySec };
  }

  /* ---------- 右下角客观题卡片：单选 / 多选 / 合计 + 完成进度 ---------- */
  function paintFloat(st) {
    /* 这些节点在 root.innerHTML 之后才存在，每次现取 */
    const psfLines = $('#psfLines'), psfMiss = $('#psfMiss'), psfTick = $('#psfTick'), psfBar = $('#psfBar');
    if (!psfLines) return;
    /* 单选、多选各一行，做完的那一档在末尾打勾 */
    psfLines.innerHTML = P.sections
      .filter((s) => PER[s.kind])
      .map((s) => {
        const d = st.bySec[s.id];
        const full = (PER[s.kind] || 0) * (s.questions || []).length;
        const all = d.n > 0 && d.done === d.n;
        return `<div class="psf-line${all ? ' all' : ''}">
          <span>${esc(s.nav || s.title)}</span>
          <b>${fmt(d.score)}</b><i>/ ${fmt(full)}</i>
          ${all ? '<em class="psf-tick">✓</em>' : `<em class="psf-left" title="还剩 ${d.n - d.done} 题未做">剩 ${d.n - d.done}</em>`}
        </div>`;
      })
      .join('');

    /* 已完成 / 未完成：未完成的题号直接可点，跳到那道题 */
    const total = objQ.length;
    const missing = objQ.filter((q) => !submitted[q.n]).map((q) => q.n);
    const allDone = total > 0 && missing.length === 0;
    psfTick.hidden = !allDone;
    if (allDone) {
      psfMiss.innerHTML = '<span class="psf-allok">全部做完</span>';
    } else if (!missing.length) {
      psfMiss.innerHTML = '';
    } else {
      const shown = missing.slice(0, window.innerWidth <= 720 ? 6 : 12);
      const rest = missing.length - shown.length;
      psfMiss.innerHTML =
        '<span class="psf-mlabel">未完成</span>' +
        shown.map((n) => `<a href="#q-${n}" title="第 ${n} 题">${n}</a>`).join('') +
        (rest > 0 ? `<i class="psf-more">＋${rest}</i>` : '');
    }

    /* 进度条按得分率走，和数学那张卡保持一致 */
    const rate = objFull ? Math.max(0, Math.min(1, st.score / objFull)) : 0;
    psfBar.style.width = (rate * 100).toFixed(1) + '%';
    $('#scorebar').classList.toggle('has-score', st.score > 0);
  }

  /* ---------- 单题复制：转成纯文本，方便贴进笔记或丢给 AI ---------- */
  const KIND_TAG = { single: '单选', multi: '多选', essay: '分析题' };
  function qCopy(q, kind, withAns) {
    const head = `${P.title} · 第 ${q.n} 题${KIND_TAG[kind] ? `（${KIND_TAG[kind]}）` : ''}`;
    const out = [head, ''];
    if (kind === 'essay') {
      (q.paras || [q.stem || '']).forEach((p) => out.push(p));
      if (withAns && (q.ans || []).length) {
        out.push('', '【参考答案】');
        (q.ans || []).forEach((p) => out.push(p));
      }
    } else {
      if (q.stem) out.push(q.stem, '');
      (q.options || []).forEach((t, i) => out.push(`ABCDEFGH`[i] + '. ' + t));
      if (withAns && q.answer) {
        out.push('', `【答案】${q.answer}`);
        if (q.ana) out.push(`【解析】${q.ana}`);
      }
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* 权限被拒时走下面的兜底 */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  /* ---------- 渲染 ---------- */
  function qHtml(q, kind) {
    const showAns = !!q.answer;
    const opts = (q.options || []).map((t, i) => {
      const k = 'ABCD'[i];
      return `<div class="opt" data-n="${q.n}" data-k="${k}"><span class="k">${k}</span><span>${esc(t)}</span></div>`;
    }).join('');
    const multi = kind === 'multi';
    return `<div class="q${multi ? ' q-multi' : ''}" id="q-${q.n}" data-n="${q.n}" data-kind="${kind}">
      <div class="q-top">
        <span class="q-num">${q.n}</span>
        ${multi ? '<span class="q-tag">多选</span>' : ''}
        ${showAns ? `<span class="q-ansval">答案 <b>${esc(q.answer)}</b></span>` : ''}
        <span class="q-tools">${showAns ? `<button class="q-ans" type="button" data-n="${q.n}">答案</button>` : ''}<button class="q-copy" type="button" data-copy="${q.n}" title="复制本题（已显示答案时一并复制）">复制</button></span>
      </div>
      ${q.stem ? `<p class="q-stem">${esc(q.stem)}</p>` : ''}
      <div class="opts">${opts}</div>
      ${q.ana ? `<div class="q-ana"><b>解析</b>${esc(q.ana)}</div>` : ''}
      <div class="q-foot">
        <button class="q-submit" type="button" data-n="${q.n}" disabled>提交</button>
        <button class="q-redo" type="button" data-n="${q.n}" hidden>重做</button>
        <span class="q-verdict"></span>
      </div>
    </div>`;
  }

  function essayHtml(q) {
    const paras = (q.paras || [q.stem || '']).map((p) => `<p>${esc(p)}</p>`).join('');
    const ans = (q.ans || []).map((p) => `<p>${esc(p)}</p>`).join('');
    const ansHtml = ans
      ? `<details class="essay-ans"><summary>参考答案</summary><div class="ea-body">${ans}</div></details>`
      : '';
    return `<div class="q q-essay" id="q-${q.n}" data-n="${q.n}">
      <div class="q-top"><span class="q-num">${q.n}</span><span class="q-tag">分析题 · 10 分</span><span class="q-tools"><button class="q-copy" type="button" data-copy="${q.n}" title="复制本题（参考答案展开时一并复制）">复制</button></span></div>
      <div class="essay-body">${paras}</div>
      ${ansHtml}
    </div>`;
  }

  function secHead(s) {
    return `<div class="sec-head">
      <span class="lbl">${esc(s.label || '')}</span>
      <h2>${esc(s.title)}</h2>
      ${s.points ? `<span class="pts">${s.points} 分</span>` : ''}
    </div>`;
  }

  function renderSection(s) {
    const body = s.kind === 'essay'
      ? `<div class="q-list essay-list">${(s.questions || []).map(essayHtml).join('')}</div>`
      : `<div class="q-list">${(s.questions || []).map((q) => qHtml(q, s.kind)).join('')}</div>`;
    const secSubmit = s.kind === 'essay' ? ''
      : `<button class="sec-submit" type="button" data-sec="${esc(s.id)}" disabled>提交本部分</button>`;
    return `<section class="sec" id="sec-${esc(s.id)}">
      ${secHead(s)}${secSubmit}
      ${s.direction ? `<div class="direction">${esc(s.direction)}</div>` : ''}
      ${body}
    </section>`;
  }

  const navItems = P.sections.map((s) => `<a href="#sec-${esc(s.id)}" data-sec="${esc(s.id)}">${esc(s.nav || s.title)}</a>`).join('');
  const PAPERS = window.__PAPERS__ || [];

  const root = $('#paper');
  root.innerHTML = `
    <div class="paper-head">
      <div class="ph-line">
        <div>
          <p class="kicker">${esc(P.kicker || '')}</p>
          <h1 class="ph-title">${esc(P.title)}</h1>
        </div>
        <div class="ph-meta">
          ${(P.meta || []).map((m) => `<span class="chip">${esc(m)}</span>`).join('')}
          ${P.paper ? `<button class="chip chip--pdf" type="button" data-pdf="${P.paper}" data-pdf-title="${esc(P.title)} · 原卷">原卷 PDF</button>` : ''}
          ${P.sol ? `<button class="chip chip--pdf gold" type="button" data-pdf="${P.sol}" data-pdf-title="${esc(P.title)} · 答案与解析">答案与解析 PDF</button>` : ''}
        </div>
      </div>
      <div class="ph-actions" style="margin-top:10px">
        <button class="btn" id="btnAns">显示答案</button>
        <button class="btn" id="btnStat">统计</button>
        <button class="btn" id="btnClear">清空作答</button>
      </div>
      <p class="paper-note">单选 1 分、多选 2 分（多选少选错选均不得分），客观题共 50 分。选好答案后点「提交」，才会判对错并计分；分析题的参考答案在题目下方点开。</p>
    </div>
    <nav class="sec-nav" id="secNav">${navItems}</nav>
    <div class="paper-body">${P.sections.map(renderSection).join('')}</div>
    <div class="scorebar psfloat" id="scorebar">
      <div class="psf-head">
        <div class="psf-top">
          <span>客观题</span><b id="scScore">0</b><i>/ <span id="scFull">${fmt(objFull)}</span> 分</i>
        </div>
        <button class="psf-fold" id="psfFold" type="button" aria-expanded="true" aria-controls="psfBody" title="收起卡片">
          <span class="psf-fold-t">收起</span><i class="psf-chev" aria-hidden="true">⌄</i>
        </button>
      </div>
      <div class="psf-body" id="psfBody">
        <div class="psf-lines" id="psfLines"></div>
        <div class="psf-done">
          <span>已完成</span><b id="scDone">0</b><i>/ <span id="scAll">0</span> 题</i>
          <em class="psf-tick" id="psfTick" hidden>✓</em>
        </div>
        <div class="psf-miss" id="psfMiss"></div>
        <div class="psf-bar"><i id="psfBar"></i></div>
        <span id="scPct" class="sb-pct"></span>
      </div>
    </div>
    <div class="stat-mask" id="statMask" hidden>
      <div class="stat-panel" role="dialog" aria-modal="true" aria-label="本卷统计">
        <div class="stat-head">
          <h3>${esc(P.title)} · 作答统计</h3>
          <button class="stat-close" type="button" id="statClose" aria-label="关闭">×</button>
        </div>
        <div class="stat-body" id="statBody"></div>
      </div>
    </div>
  `;

  /* 右下角卡片：可收起，状态记在本机（换页、换年份都保持） */
  const FOLD_KEY = 'kaoyanPolitics.float.min.v1';
  const psfCard = $('#scorebar'), psfFold = $('#psfFold');
  function setFold(min, remember) {
    if (!psfCard || !psfFold) return;
    psfCard.classList.toggle('min', min);
    document.body.classList.toggle('score-min', min);
    psfFold.setAttribute('aria-expanded', String(!min));
    psfFold.title = min ? '展开卡片' : '收起卡片';
    const lab = $('.psf-fold-t', psfFold);
    if (lab) lab.textContent = min ? '展开' : '收起';
    if (remember) { try { localStorage.setItem(FOLD_KEY, min ? '1' : '0'); } catch (e) {} }
  }
  if (psfCard && psfFold) {
    let savedFold = null;
    try { savedFold = localStorage.getItem(FOLD_KEY); } catch (e) {}
    const folded = savedFold === '1' ? true : (savedFold === '0' ? false : window.innerWidth <= 1360);
    setFold(folded, false);
    psfFold.addEventListener('click', (e) => {
      e.stopPropagation();
      setFold(!psfCard.classList.contains('min'), true);
    });
    /* 收起后整块都能点开，不用专门瞄准按钮 */
    psfCard.addEventListener('click', (e) => {
      if (psfCard.classList.contains('min') && !e.target.closest('a')) setFold(false, true);
    });
  }

  const btnAns = $('#btnAns'), btnClear = $('#btnClear');
  const psToggle = $('#psToggle'), psMenu = $('#psMenu');
  if (psToggle && psMenu) {
    const closePs = () => { psMenu.hidden = true; psToggle.setAttribute('aria-expanded', 'false'); };
    psToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = psMenu.hidden;
      psMenu.hidden = !open;
      psToggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', () => { if (!psMenu.hidden) closePs(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePs(); });
  }

  btnAns.addEventListener('click', () => {
    const on = document.body.classList.toggle('show-ans');
    btnAns.classList.toggle('on', on);
    btnAns.textContent = on ? '隐藏答案' : '显示答案';
    $$('.q').forEach((el) => el.classList.remove('revealed'));
    paint();
  });
  btnClear.addEventListener('click', () => {
    if (!Object.keys(picks).length) return;
    if (!confirm('清空本卷的作答记录？')) return;
    picks = {};
    submitted = {};
    save();
    paint();
  });

  function syncAnsText(el) {
    const b = $('.q-ans', el);
    if (!b) return;
    const n = el.dataset.n;
    const forced = document.body.classList.contains('show-ans') || !!submitted[n];
    const on = el.classList.contains('revealed') || forced;
    b.textContent = forced ? '已展开' : (on ? '收起' : '答案');
    b.disabled = forced;
  }

  function paint() {
    const allRevealed = document.body.classList.contains('show-ans');
    const minPick = (n) => (qMeta[n] && qMeta[n].kind === 'multi' ? 2 : 1);
    const canSubmit = (n) => (picks[n] || '').length >= minPick(n);

    $$('.q').forEach((el) => {
      const n = el.dataset.n;
      const m = qMeta[n];
      if (!m || !m.per) return;
      const sub = !!submitted[n];
      const revealed = allRevealed || el.classList.contains('revealed') || sub;
      syncAnsText(el);
      const pick = picks[n] || '';
      const needMore = m.kind === 'multi' && pick.length > 0 && pick.length < 2;
      const readySub = canSubmit(n);
      $$('.opt', el).forEach((o) => {
        const k = o.dataset.k;
        const mine = pick.indexOf(k) >= 0;
        o.classList.toggle('pick', mine && !revealed);
        o.classList.toggle('right', revealed && m.answer.indexOf(k) >= 0);
        o.classList.toggle('wrong', revealed && mine && m.answer.indexOf(k) < 0);
        o.classList.toggle('miss', revealed && !!pick && m.kind === 'multi' && !mine && m.answer.indexOf(k) >= 0);
      });
      el.classList.toggle('ok', revealed && pick && pick === m.answer);
      el.classList.toggle('has-pick', !!pick);
      el.classList.toggle('submitted', sub);
      const sb = $('.q-submit', el);
      if (sb) {
        sb.hidden = sub || !pick;
        sb.disabled = !readySub || sub;
        sb.textContent = needMore ? '多选至少选 2 项' : '提交';
      }
      const rb = $('.q-redo', el);
      if (rb) rb.hidden = !sub;
      const vd = $('.q-verdict', el);
      if (vd) {
        vd.className = 'q-verdict' + (sub ? (pick === m.answer ? ' ok' : ' bad') : '');
        vd.textContent = sub
          ? (pick === m.answer ? `回答正确 +${m.per} 分` : `回答错误 · 正确答案 ${m.answer}`)
          : (needMore ? '多选题，至少选 2 项后才能提交' : (pick ? '已选，点「提交」判分' : ''));
      }
    });
    /* 各部分的「提交本部分」状态（已全部提交时支持一键重做本部分） */
    $$('.sec-submit').forEach((b) => {
      const sec = b.dataset.sec;
      const qs = objQ.filter((q) => qMeta[q.n].sec === sec);
      if (!qs.length) { b.hidden = true; return; }
      const sub = qs.filter((q) => submitted[q.n]).length;
      const ready = qs.filter((q) => canSubmit(q.n) && !submitted[q.n]).length;
      const all = sub === qs.length;
      const got = qs.reduce((a, q) => a + (submitted[q.n] && picks[q.n] === qMeta[q.n].answer ? qMeta[q.n].per : 0), 0);
      const full = qs.reduce((a, q) => a + qMeta[q.n].per, 0);
      b.classList.toggle('done', all);
      b.disabled = !all && !ready;
      b.textContent = all ? `本部分已提交 · ${fmt(got)} / ${fmt(full)} 分 · 点此重做` : (ready ? `提交本部分（${ready} 题待判）` : '提交本部分');
    });
    const st = stat();
    $('#scDone').textContent = String(st.done);
    $('#scAll').textContent = String(objQ.length);
    $('#scScore').textContent = fmt(st.score);
    const pct = st.objDone ? Math.round((st.right / st.objDone) * 100) : 0;
    $('#scPct').textContent = st.objDone ? `正确率 ${pct}%` : '';
    $('#scPct').className = 'sb-pct' + (st.objDone ? (pct >= 60 ? ' good' : ' bad') : '');
    document.body.classList.add('show-score');
    paintFloat(st);
    try {
      const sumKey = 'kaoyan-politics-sum:' + P.id;
      if (st.done > 0 || st.objDone > 0) {
        localStorage.setItem(
          sumKey,
          JSON.stringify({ id: P.id, year: P.year, title: P.title, score: st.score, full: objFull, right: st.right, objDone: st.objDone, objTotal: objQ.length, done: st.done, total: allQ.length, t: Date.now() })
        );
      } else if (localStorage.getItem(sumKey) !== null) {
        localStorage.removeItem(sumKey);
      }
    } catch (e) {}
    if (statMask && !statMask.hidden) renderStat();
  }

  const statMask = $('#statMask'), statBody = $('#statBody');
  function renderStat() {
    const st = stat();
    const rows = P.sections
      .filter((s) => (s.questions || []).length)
      .map((s) => {
        const d = st.bySec[s.id];
        const isObj = !!d.per;
        const rate = d.done ? Math.round((d.right / d.done) * 100) : 0;
        const full = isObj ? d.per * d.n : 0;
        return `<tr>
          <td>${esc(s.nav || s.title)}</td>
          <td class="num">${d.n}</td>
          <td class="num">${d.done}</td>
          <td class="num">${isObj ? d.right : '—'}</td>
          <td class="num">${isObj ? `${fmt(d.score)} / ${fmt(full)}` : '—'}</td>
          <td class="num">${isObj && d.done ? rate + '%' : '—'}</td>
        </tr>`;
      })
      .join('');
    const wrong = objQ.filter((q) => submitted[q.n] && picks[q.n] && picks[q.n] !== qMeta[q.n].answer).map((q) => q.n);
    const pct = st.objDone ? Math.round((st.right / st.objDone) * 100) : 0;
    statBody.innerHTML = `
      <div class="stat-kpi">
        <div><span>客观题得分</span><b>${fmt(st.score)}<i> / ${fmt(objFull)}</i></b></div>
        <div><span>已答</span><b>${st.done}<i> / ${objQ.length}</i></b></div>
        <div><span>正确率</span><b class="${pct >= 60 ? 'good' : 'bad'}">${st.objDone ? pct + '%' : '—'}</b></div>
      </div>
      <table class="stat-table">
        <thead><tr><th>题型</th><th>题数</th><th>已答</th><th>正确</th><th>得分</th><th>正确率</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${wrong.length ? `<p class="stat-wrong"><b>错题</b>${wrong.map((n) => `<a href="#q-${n}">第 ${n} 题</a>`).join('')}</p>` : ''}
      <p class="stat-tip">客观题（单选、多选）自动计分，多选须完全一致才得分；分析题为主观题，需自行对照解析。作答记录保存在本机浏览器。</p>`;
  }

  const btnStat = $('#btnStat');
  btnStat.addEventListener('click', () => { renderStat(); statMask.hidden = false; });
  statMask.addEventListener('click', (e) => {
    if (e.target === statMask || e.target.closest('#statClose') || e.target.closest('.stat-wrong a')) statMask.hidden = true;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') statMask.hidden = true; });

  root.addEventListener('click', (e) => {
    const copyBtn = e.target.closest('.q-copy');
    if (copyBtn) {
      e.preventDefault();
      const el = copyBtn.closest('.q');
      const n = copyBtn.dataset.copy;
      const q = allQ.find((x) => String(x.n) === String(n));
      if (!q) return;
      const kind = (qMeta[n] && qMeta[n].kind) || 'essay';
      /* 答案按当前可见状态决定带不带：收起时复制的是干净题面，方便自测 */
      const withAns = kind === 'essay'
        ? !!$('details.essay-ans[open]', el)
        : (el.classList.contains('revealed') || document.body.classList.contains('show-ans') || !!submitted[n]);
      copyBtn.disabled = true;
      copyText(qCopy(q, kind, withAns)).then((ok) => {
        copyBtn.disabled = false;
        copyBtn.textContent = ok ? '已复制 ✓' : '复制失败';
        copyBtn.classList.toggle('ok', ok);
        clearTimeout(copyBtn._t);
        copyBtn._t = setTimeout(() => {
          copyBtn.textContent = '复制';
          copyBtn.classList.remove('ok');
        }, 1800);
      });
      return;
    }
    const ansBtn = e.target.closest('.q-ans');
    if (ansBtn) {
      ansBtn.closest('.q').classList.toggle('revealed');
      paint();
      return;
    }
    const subBtn = e.target.closest('.q-submit');
    if (subBtn) {
      const n = subBtn.dataset.n;
      const minNeed = qMeta[n] && qMeta[n].kind === 'multi' ? 2 : 1;
      if ((picks[n] || '').length < minNeed) return;
      submitted[n] = 1;
      save();
      paint();
      return;
    }
    const redoBtn = e.target.closest('.q-redo');
    if (redoBtn) {
      const n = redoBtn.dataset.n;
      delete submitted[n];
      delete picks[n];
      save();
      paint();
      return;
    }
    const secBtn = e.target.closest('.sec-submit');
    if (secBtn) {
      const sec = secBtn.dataset.sec;
      const qs = objQ.filter((q) => qMeta[q.n].sec === sec);
      const allSub = qs.length > 0 && qs.every((q) => submitted[q.n]);
      if (allSub) {
        if (!confirm('重做本部分？这一部分已选的答案会清空。')) return;
        qs.forEach((q) => { delete submitted[q.n]; delete picks[q.n]; });
      } else {
        qs.forEach((q) => {
          const minNeed = qMeta[q.n] && qMeta[q.n].kind === 'multi' ? 2 : 1;
          if ((picks[q.n] || '').length >= minNeed) submitted[q.n] = 1;
        });
      }
      save();
      paint();
      return;
    }
    const opt = e.target.closest('.opt');
    if (!opt) return;
    const q = opt.closest('.q');
    if (document.body.classList.contains('show-ans') || q.classList.contains('revealed')) return;
    const n = opt.dataset.n, k = opt.dataset.k;
    if (submitted[n]) return;                 // 已提交的题锁定，点「重做」才能改
    if (qMeta[n] && qMeta[n].kind === 'multi') {
      const cur = picks[n] || '';
      const next = cur.indexOf(k) >= 0 ? cur.replace(k, '') : sortPick(cur + k);
      if (next) picks[n] = sortPick(next); else delete picks[n];
    } else {
      picks[n] = picks[n] === k ? '' : k;
      if (!picks[n]) delete picks[n];
    }
    save();
    paint();
  });

  const nav = $('#secNav');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          $$('a', nav).forEach((a) => a.classList.toggle('on', a.dataset.sec === en.target.id.slice(4)));
        }
      },
      { rootMargin: '-15% 0px -70% 0px' }
    );
    $$('.sec').forEach((el) => io.observe(el));
  }

  /* 动态同步 --pbar-h & 年份条滚动渐隐/当前年份居中 */
  (function initBarMetrics() {
    const pbar = $('.pbar');
    const syncPbarH = () => {
      if (pbar) document.documentElement.style.setProperty('--pbar-h', pbar.offsetHeight + 'px');
    };
    syncPbarH();
    window.addEventListener('resize', syncPbarH);

    const py = $('.pyears');
    if (py) {
      const updateFade = () => {
        const over = py.scrollWidth > py.clientWidth + 4;
        py.classList.toggle('is-scroll', over);
        py.classList.toggle('at-start', py.scrollLeft <= 4);
        py.classList.toggle('at-end', py.scrollLeft + py.clientWidth >= py.scrollWidth - 4);
      };
      py.addEventListener('scroll', updateFade, { passive: true });
      window.addEventListener('resize', updateFade);
      const activeYr = $('.pyear.on, .pyear[aria-current="page"]', py);
      if (activeYr && activeYr.scrollIntoView) {
        activeYr.scrollIntoView({ inline: 'center', block: 'nearest' });
      }
      updateFade();
    }
  })();

  paint();

  /* ---------- 卷内阅读位置记忆（真题 / 肖八 / 肖四各自记住上次看到/做的题） ---------- */
  let restoringPolPos = false;
  let polScrollTimer = 0;
  const polPaperKey = String(P.id);
  function readPolScrollMap() {
    try {
      const raw = JSON.parse(localStorage.getItem(POL_SCROLL_KEY) || 'null');
      return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    } catch (e) { return {}; }
  }
  function polHeaderOffset() {
    const cs = getComputedStyle(document.documentElement);
    const sb = parseFloat(cs.getPropertyValue('--sb-h')) || 48;
    const pb = parseFloat(cs.getPropertyValue('--pbar-h')) || 98;
    return sb + pb + 54;
  }
  function findVisiblePolQid() {
    const line = polHeaderOffset();
    const qs = $$('.q[id]');
    for (const q of qs) {
      const r = q.getBoundingClientRect();
      if (r.height <= 0 || r.bottom <= line) continue;
      return q.id;
    }
    return qs.length ? qs[qs.length - 1].id : '';
  }
  function savePolPos(explicitQid, explicitSec) {
    if (restoringPolPos) return;
    const y = Math.max(0, Math.round(window.scrollY || 0));
    const map = readPolScrollMap();
    const prev = map[polPaperKey] || {};
    const qid = explicitQid || (y >= 60 ? findVisiblePolQid() : (prev.qid || ''));
    const sec = explicitSec || (prev.sec || '');
    if (!qid && !sec && y < 40) return;
    map[polPaperKey] = { qid, sec, y, at: Date.now() };
    const keys = Object.keys(map);
    if (keys.length > 60) {
      keys.sort((a, b) => ((map[b] && map[b].at) || 0) - ((map[a] && map[a].at) || 0));
      keys.slice(60).forEach((k) => { delete map[k]; });
    }
    try { localStorage.setItem(POL_SCROLL_KEY, JSON.stringify(map)); } catch (e) {}
  }
  function restorePolPos() {
    if (location.hash) return;
    const rec = readPolScrollMap()[polPaperKey];
    if (!rec || (!rec.qid && !rec.sec && !(rec.y > 40))) return;
    restoringPolPos = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const qEl = rec.qid ? document.getElementById(rec.qid) : null;
      if (qEl) {
        qEl.scrollIntoView({ block: 'center', behavior: 'auto' });
        qEl.classList.add('focus');
        setTimeout(() => qEl.classList.remove('focus'), 1800);
      } else if (rec.sec && document.getElementById(rec.sec)) {
        document.getElementById(rec.sec).scrollIntoView({ block: 'start', behavior: 'auto' });
      } else if (rec.y > 40) {
        window.scrollTo({ top: rec.y, behavior: 'auto' });
      }
      setTimeout(() => { restoringPolPos = false; }, 450);
    }));
  }

  document.addEventListener('click', (e) => {
    const qCard = e.target.closest('.q[id]');
    if (qCard) { savePolPos(qCard.id, ''); return; }
    const navA = e.target.closest('#secNav a[data-sec]');
    if (navA) { savePolPos('', 'sec-' + navA.dataset.sec); }
  }, true);

  window.addEventListener('scroll', () => {
    if (restoringPolPos) return;
    clearTimeout(polScrollTimer);
    polScrollTimer = setTimeout(() => { if (!restoringPolPos) savePolPos(); }, 260);
  }, { passive: true });

  function jumpToHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return;
    const el = document.getElementById(h);
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }
  if (location.hash) jumpToHash();
  else restorePolPos();
  window.addEventListener('hashchange', jumpToHash);

  /* 手机和桌面能放的题号个数不一样，转屏或改窗口宽度时重画一下卡片 */
  let rzTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rzTimer);
    rzTimer = setTimeout(() => paintFloat(stat()), 180);
  });
})();
