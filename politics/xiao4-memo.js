/* 2027 肖秀荣四套卷附录 · 分析题背诵提纲 & 时政补漏加练包 */
(function () {
  'use strict';

  const D = window.__X4_MEMO__;
  if (!D) return;

  const MEMO_KEY = 'kaoyan-politics:xiao4-memo.v1';
  const SUPP_KEY = 'kaoyan-politics:xiao4-supp.v1';
  const CN = ['', '一', '二', '三', '四'];
  const SUBJS = [
    { q: 0, label: '全部题号' },
    { q: 34, label: '34 马原' },
    { q: 35, label: '35 习思想' },
    { q: 36, label: '36 史纲' },
    { q: 37, label: '37 思法' },
    { q: 38, label: '38 当代' }
  ];

  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sortPick = (s) => [...new Set(String(s || '').split(''))].sort().join('');

  /* ---------- 本地状态 ---------- */
  let memoDone = {};
  try {
    const raw = JSON.parse(localStorage.getItem(MEMO_KEY) || '{}');
    if (raw && typeof raw === 'object') memoDone = raw.done || raw || {};
  } catch (e) {}
  const saveMemo = () => {
    try { localStorage.setItem(MEMO_KEY, JSON.stringify({ done: memoDone, t: Date.now() })); } catch (e) {}
  };

  let suppStore = { picks: {}, submitted: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(SUPP_KEY) || '{}');
    if (raw && typeof raw === 'object') {
      suppStore.picks = raw.picks || {};
      suppStore.submitted = raw.submitted || {};
    }
  } catch (e) {}
  const saveSupp = () => {
    try {
      localStorage.setItem(SUPP_KEY, JSON.stringify({
        picks: suppStore.picks,
        submitted: suppStore.submitted,
        t: Date.now()
      }));
    } catch (e) {}
  };

  const state = {
    tab: location.hash === '#supp' ? 'supp' : 'outline', // 'outline' | 'supp'
    qFilter: 0,      // 0 | 34..38
    setFilter: 0,    // 0 | 1..4
    onlyUndone: false,
    mode: 'read',    // 'read' | 'cloze' | 'hide'
    suppRevealAll: false
  };

  const outline = D.outline || [];
  const supp = D.supp || { notes: [], questions: [] };
  const itemKey = (it) => `s${it.set}-q${it.q}`;

  /* 把 **关键词** 渲染为高亮或挖空按钮 */
  function renderRich(text, mode) {
    const safe = esc(text);
    return safe.replace(/\*\*([^*]+)\*\*/g, (_, kw) => {
      if (mode === 'cloze') {
        return `<button type="button" class="xm-cloze" title="点击显示/隐藏关键词">${kw}</button>`;
      }
      return `<strong class="xm-kw">${kw}</strong>`;
    });
  }

  function stripMd(text) {
    return String(text || '').replace(/\*\*([^*]+)\*\*/g, '$1');
  }

  function copyText(text, btn) {
    const done = () => {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = '已复制';
      btn.classList.add('ok');
      setTimeout(() => { btn.textContent = old; btn.classList.remove('ok'); }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
    if (cb) cb();
  }

  function countMemoDone() {
    return outline.filter((it) => !!memoDone[itemKey(it)]).length;
  }

  function countSuppStats() {
    const qs = supp.questions || [];
    let sub = 0, right = 0, picked = 0;
    qs.forEach((q) => {
      const p = suppStore.picks[q.n];
      if (p) picked++;
      if (suppStore.submitted[q.n] && p) {
        sub++;
        if (sortPick(p) === sortPick(q.answer)) right++;
      }
    });
    return { total: qs.length, picked, sub, right };
  }

  function updateTabBadges() {
    const b1 = $('#xmBadgeOutline');
    const b2 = $('#xmBadgeSupp');
    if (b1) b1.textContent = `${countMemoDone()}/${outline.length} 已背`;
    const st = countSuppStats();
    if (b2) b2.textContent = `${st.sub}/${st.total} 已判`;
  }

  /* ---------- 渲染附录一：分析题背诵提纲 ---------- */
  function renderOutline() {
    const host = $('#xmPanel');
    const doneN = countMemoDone();
    const totalN = outline.length;
    const pct = totalN ? Math.round((doneN / totalN) * 100) : 0;

    const filtered = outline.filter((it) => {
      if (state.qFilter && it.q !== state.qFilter) return false;
      if (state.setFilter && it.set !== state.setFilter) return false;
      if (state.onlyUndone && memoDone[itemKey(it)]) return false;
      return true;
    });

    const subjBtns = SUBJS.map((s) =>
      `<button type="button" class="xm-chip${state.qFilter === s.q ? ' on' : ''}" data-q="${s.q}">${s.label}</button>`
    ).join('');

    const setBtns = [0, 1, 2, 3, 4].map((k) =>
      `<button type="button" class="xm-chip${state.setFilter === k ? ' on' : ''}" data-set="${k}">${k === 0 ? '全部套卷' : '卷' + CN[k]}</button>`
    ).join('');

    const modeHint = state.mode === 'cloze'
      ? '已隐藏全部原书加粗关键词，点击色块逐个核对'
      : state.mode === 'hide'
        ? '已折叠全部要点，先按小问标题口头复述再点击展开'
        : '原书加粗重点已高亮标出，支持切换挖空背诵';

    const cardsHtml = filtered.length ? filtered.map((it) => {
      const key = itemKey(it);
      const isDone = !!memoDone[key];
      const subsHtml = (it.subs || []).map((sub, si) => {
        const collapsed = state.mode === 'hide';
        const ptsHtml = (sub.points || []).map((paras, pi) => {
          const pHtml = paras.map((p) => `<p>${renderRich(p, state.mode)}</p>`).join('');
          return `<div class="xm-pt">
            <div class="xm-pt-num"><span>${pi + 1}</span></div>
            <div class="xm-pt-text">${pHtml}</div>
          </div>`;
        }).join('');
        return `<div class="xm-sub${collapsed ? ' collapsed' : ''}" data-si="${si}">
          <div class="xm-sub-head" role="button" tabindex="0" aria-expanded="${!collapsed}">
            <h3>${esc(sub.title)}</h3>
            <span class="xm-sub-toggle">${collapsed ? '展开要点 ▾' : '收起 ▴'}</span>
          </div>
          <div class="xm-sub-body">${ptsHtml}</div>
        </div>`;
      }).join('');

      return `<article class="xm-card${isDone ? ' done' : ''}" data-key="${key}">
        <header class="xm-card-head">
          <div class="xm-card-title">
            <span class="xm-card-badge">卷（${CN[it.set]}）第 ${it.q} 题</span>
            <span class="xm-subj-tag">${esc(it.subject)}</span>
          </div>
          <div class="xm-card-tools">
            ${state.mode === 'cloze' ? '<button type="button" class="xm-tbtn xm-reveal-card" data-key="' + key + '">本卡全显</button>' : ''}
            <a class="xm-tbtn" href="/politics/xiao4-${it.set}#q-${it.q}" title="跳转到原卷对应分析题">看原题 ↗</a>
            <button type="button" class="xm-tbtn xm-copy-card" data-key="${key}">复制</button>
            <button type="button" class="xm-tbtn xm-done-btn${isDone ? ' is-done' : ''}" data-key="${key}" aria-pressed="${isDone}">${isDone ? '✓ 已背诵' : '标记已背'}</button>
          </div>
        </header>
        <div class="xm-subs">${subsHtml}</div>
      </article>`;
    }).join('') : '<div class="xm-empty">当前筛选条件下没有题目，点上面切换筛选即可查看。</div>';

    host.innerHTML = `
      <div class="xm-controls">
        <div class="xm-prog-row">
          <span class="xm-prog-text">背诵进度：<b>${doneN} / ${totalN}</b> 题（${pct}%）</span>
          <div class="xm-prog-bar" aria-hidden="true"><div class="xm-prog-fill" style="width:${pct}%"></div></div>
          <div class="xm-modes" role="group" aria-label="背诵模式">
            <button type="button" class="xm-mode-btn${state.mode === 'read' ? ' on' : ''}" data-mode="read">重点高亮</button>
            <button type="button" class="xm-mode-btn${state.mode === 'cloze' ? ' on' : ''}" data-mode="cloze">挖空背诵</button>
            <button type="button" class="xm-mode-btn${state.mode === 'hide' ? ' on' : ''}" data-mode="hide">仅看设问</button>
          </div>
        </div>
        <div class="xm-filter-row">
          <span class="xm-filter-lab">题号</span>${subjBtns}
          <span class="xm-divider" aria-hidden="true"></span>
          <span class="xm-filter-lab">套卷</span>${setBtns}
          <span class="xm-divider" aria-hidden="true"></span>
          <button type="button" class="xm-chip${state.onlyUndone ? ' on' : ''}" id="xmOnlyUndone">只看未背</button>
        </div>
        <div class="xm-mode-hint">${modeHint}</div>
      </div>
      <div class="xm-list">${cardsHtml}</div>
    `;
    updateTabBadges();
  }

  /* ---------- 渲染附录二：时政补漏加练包 ---------- */
  function noteBoxHtml(note) {
    const items = (note.items || []).map((it) => {
      const ps = (it.paras || []).map((p) => `<p>${renderRich(p, 'read')}</p>`).join('');
      return `<div class="xm-note-item">
        <span class="xm-note-num">${it.num}</span>
        <div class="xm-note-body">${ps}</div>
      </div>`;
    }).join('');
    return `<aside class="xm-note-box">
      <h3 class="xm-note-title">${esc(note.title)}</h3>
      ${items}
    </aside>`;
  }

  function suppQuestionHtml(q) {
    const multi = q.kind === 'multi';
    const pick = suppStore.picks[q.n] || '';
    const sub = !!suppStore.submitted[q.n];
    const rev = sub || !!state.suppRevealAll;
    const ans = sortPick(q.answer);
    const isOk = sub && pick && sortPick(pick) === ans;

    const opts = (q.options || []).map((txt, idx) => {
      const k = 'ABCD'[idx];
      const chosen = pick.indexOf(k) >= 0;
      const inAns = ans.indexOf(k) >= 0;
      const cls = ['opt'];
      if (chosen && !rev) cls.push('pick');
      if (rev) {
        if (chosen && inAns) cls.push('right');
        else if (chosen && !inAns) cls.push('wrong');
        else if (!chosen && inAns) cls.push(sub ? 'miss' : 'right');
      }
      return `<button type="button" class="${cls.join(' ')}" data-n="${q.n}" data-k="${k}"${sub ? ' disabled' : ''}>
        <span class="k">${k}</span><span class="t">${esc(txt)}</span>
      </button>`;
    }).join('');

    const needMore = multi && pick.length > 0 && pick.length < 2;
    const canSub = pick.length >= (multi ? 2 : 1);
    let verdict = '';
    if (sub) {
      verdict = isOk
        ? '<span class="q-verdict ok">✓ 回答正确</span>'
        : `<span class="q-verdict bad">✗ 正确答案 <b>${esc(ans)}</b></span>`;
    } else if (state.suppRevealAll) {
      verdict = `<span class="q-verdict">参考答案 <b>${esc(ans)}</b>（预览模式，未计入作答）</span>`;
    } else if (needMore) {
      verdict = '<span class="q-verdict">多选题，至少选 2 项后才能提交</span>';
    }

    return `<div class="q${multi ? ' q-multi' : ''}${pick ? ' has-pick' : ''}${rev ? ' revealed' : ''}${sub ? (isOk ? ' ok submitted' : ' bad submitted') : ''}" data-n="${q.n}" id="sq-${q.n}">
      <div class="q-top">
        <span class="q-num">${q.n}</span>
        <span class="q-tag">${multi ? '多选' : '单选'}</span>
        ${rev ? `<span class="q-ansval">答案 <b>${esc(ans)}</b></span>` : ''}
      </div>
      <p class="q-stem">${esc(q.stem)}</p>
      <div class="opts">${opts}</div>
      ${rev && q.ana ? `<div class="q-ana" style="display:block"><b>简析</b>${esc(q.ana)}</div>` : ''}
      <div class="q-foot">
        <button class="q-submit" type="button" data-sub="${q.n}" ${!canSub || sub ? 'disabled' : ''}>${sub ? '已提交' : (needMore ? '多选至少选 2 项' : '提交')}</button>
        <button class="q-redo" type="button" data-redo="${q.n}" ${sub ? '' : 'hidden'}>重做</button>
        ${verdict}
      </div>
    </div>`;
  }

  function renderSupp() {
    const host = $('#xmPanel');
    const st = countSuppStats();
    const acc = st.sub ? Math.round((st.right / st.sub) * 100) : 0;
    const notesByAfter = {};
    (supp.notes || []).forEach((n) => {
      notesByAfter[n.afterQ] = (notesByAfter[n.afterQ] || []).concat([n]);
    });

    const parts = [];
    if (notesByAfter[0]) notesByAfter[0].forEach((n) => parts.push(noteBoxHtml(n)));
    (supp.questions || []).forEach((q) => {
      parts.push(suppQuestionHtml(q));
      if (notesByAfter[q.n]) notesByAfter[q.n].forEach((n) => parts.push(noteBoxHtml(n)));
    });

    host.innerHTML = `
      <div class="xm-supp-bar">
        <div class="xm-supp-stat">
          时政补漏加练：共 <b>${st.total}</b> 题 · 已提交 <b>${st.sub}</b> 题 · 答对 <b>${st.right}</b> 题${st.sub ? `（正确率 <b>${acc}%</b>）` : ''}
        </div>
        <div class="xm-supp-acts">
          <button type="button" class="xm-tbtn" id="xmSuppSubAll">提交全部已选题</button>
          <button type="button" class="xm-tbtn${state.suppRevealAll ? ' on' : ''}" id="xmSuppShowAll">${state.suppRevealAll ? '隐藏全部答案' : '显示全部答案'}</button>
          <button type="button" class="xm-tbtn" id="xmSuppReset">清空重做</button>
        </div>
      </div>
      <div class="xm-supp-list">${parts.join('')}</div>
    `;
    updateTabBadges();
  }

  function render() {
    document.querySelectorAll('.xm-tab').forEach((b) => {
      const on = b.dataset.tab === state.tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (state.tab === 'supp') renderSupp();
    else renderOutline();
  }

  /* ---------- 事件委派 ---------- */
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('.xm-tab');
    if (tab) {
      state.tab = tab.dataset.tab;
      history.replaceState(null, '', state.tab === 'supp' ? '#supp' : '#outline');
      render();
      return;
    }

    // 附录一筛选与背诵模式
    const fq = e.target.closest('.xm-chip[data-q]');
    if (fq) { state.qFilter = Number(fq.dataset.q); renderOutline(); return; }
    const fs = e.target.closest('.xm-chip[data-set]');
    if (fs) { state.setFilter = Number(fs.dataset.set); renderOutline(); return; }
    if (e.target.closest('#xmOnlyUndone')) { state.onlyUndone = !state.onlyUndone; renderOutline(); return; }
    const mb = e.target.closest('.xm-mode-btn[data-mode]');
    if (mb) { state.mode = mb.dataset.mode; renderOutline(); return; }

    // 挖空胶囊点击显隐
    const cl = e.target.closest('.xm-cloze');
    if (cl) { cl.classList.toggle('open'); return; }

    // 本卡全显/全隐
    const rev = e.target.closest('.xm-reveal-card');
    if (rev) {
      const card = rev.closest('.xm-card');
      if (card) {
        const slots = [...card.querySelectorAll('.xm-cloze')];
        const anyClosed = slots.some((el) => !el.classList.contains('open'));
        slots.forEach((el) => el.classList.toggle('open', anyClosed));
        rev.textContent = anyClosed ? '本卡全隐' : '本卡全显';
      }
      return;
    }

    // 小问展开/收起
    const sh = e.target.closest('.xm-sub-head');
    if (sh) {
      const sub = sh.closest('.xm-sub');
      const collapsed = sub.classList.toggle('collapsed');
      sh.setAttribute('aria-expanded', String(!collapsed));
      const tg = sh.querySelector('.xm-sub-toggle');
      if (tg) tg.textContent = collapsed ? '展开要点 ▾' : '收起 ▴';
      return;
    }

    // 标记已背诵
    const db = e.target.closest('.xm-done-btn');
    if (db) {
      const k = db.dataset.key;
      if (memoDone[k]) delete memoDone[k];
      else memoDone[k] = 1;
      saveMemo();
      renderOutline();
      return;
    }

    // 复制单题提纲
    const cp = e.target.closest('.xm-copy-card');
    if (cp) {
      const it = outline.find((x) => itemKey(x) === cp.dataset.key);
      if (!it) return;
      const lines = [`2027 肖四背诵提纲 · 卷（${CN[it.set]}）第 ${it.q} 题（${it.subject}）`, ''];
      (it.subs || []).forEach((s) => {
        lines.push(s.title);
        (s.points || []).forEach((ps, idx) => {
          ps.forEach((p, pi) => lines.push((pi === 0 ? `${idx + 1}. ` : '   ') + stripMd(p)));
        });
        lines.push('');
      });
      copyText(lines.join('\n').trim(), cp);
      return;
    }

    // 附录二：选项点击
    const opt = e.target.closest('#xmPanel .opt[data-n]');
    if (opt && !opt.disabled) {
      const n = Number(opt.dataset.n);
      const k = opt.dataset.k;
      const q = (supp.questions || []).find((x) => x.n === n);
      if (!q) return;
      if (q.kind === 'multi') {
        const cur = suppStore.picks[n] || '';
        suppStore.picks[n] = cur.indexOf(k) >= 0 ? cur.replace(k, '') : sortPick(cur + k);
        if (!suppStore.picks[n]) delete suppStore.picks[n];
      } else {
        suppStore.picks[n] = k;
      }
      saveSupp();
      renderSupp();
      return;
    }

    // 附录二：单题提交 / 重做
    const subBtn = e.target.closest('[data-sub]');
    if (subBtn && !subBtn.disabled) {
      const n = Number(subBtn.dataset.sub);
      const q = (supp.questions || []).find((x) => x.n === n);
      const minNeed = q && q.kind === 'multi' ? 2 : 1;
      if ((suppStore.picks[n] || '').length >= minNeed) {
        suppStore.submitted[n] = 1;
        saveSupp();
        renderSupp();
      }
      return;
    }
    const redoBtn = e.target.closest('[data-redo]');
    if (redoBtn) {
      const n = Number(redoBtn.dataset.redo);
      delete suppStore.picks[n];
      delete suppStore.submitted[n];
      saveSupp();
      renderSupp();
      return;
    }

    if (e.target.closest('#xmSuppSubAll')) {
      (supp.questions || []).forEach((q) => {
        const minNeed = q.kind === 'multi' ? 2 : 1;
        if ((suppStore.picks[q.n] || '').length >= minNeed) suppStore.submitted[q.n] = 1;
      });
      saveSupp();
      renderSupp();
      return;
    }
    if (e.target.closest('#xmSuppShowAll')) {
      state.suppRevealAll = !state.suppRevealAll;
      renderSupp();
      return;
    }
    if (e.target.closest('#xmSuppReset')) {
      if (!window.confirm('清空全部 17 道时政补漏加练题的作答记录？')) return;
      suppStore = { picks: {}, submitted: {} };
      state.suppRevealAll = false;
      saveSupp();
      renderSupp();
      return;
    }
  });

  window.addEventListener('hashchange', () => {
    const nextTab = location.hash === '#supp' ? 'supp' : 'outline';
    if (nextTab !== state.tab) {
      state.tab = nextTab;
      if (typeof render === 'function') render();
    }
  });

  // 键盘支持小问折叠
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('xm-sub-head')) {
      e.preventDefault();
      e.target.click();
    }
  });

  window.addEventListener('ky:synced', () => {
    try {
      const raw1 = JSON.parse(localStorage.getItem(MEMO_KEY) || '{}');
      memoDone = raw1.done || raw1 || {};
      const raw2 = JSON.parse(localStorage.getItem(SUPP_KEY) || '{}');
      suppStore.picks = raw2.picks || {};
      suppStore.submitted = raw2.submitted || {};
    } catch (e) {}
    render();
  });

  render();
})();
