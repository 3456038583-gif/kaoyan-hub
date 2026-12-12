/* 2027 肖四大牙大题带背 · 按题型整理（马原 / 新思想 / 史纲 / 思修）+ 肖四原题对照 */
(function () {
  'use strict';

  const D = window.__X4_DAYA__;
  if (!D) return;

  const STORE_KEY = 'kaoyan-politics:xiao4-daya.v1';
  const CN = ['', '一', '二', '三', '四'];
  const TABS = [
    { key: 'mayuan', label: '34 马原' },
    { key: 'xinsixiang', label: '35 新思想' },
    { key: 'shigang', label: '36 史纲' },
    { key: 'sixiu', label: '37 思修' }
  ];
  const TAB_KEYS = TABS.map((t) => t.key);

  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 本地状态（支持云端自动同步） ---------- */
  let doneMap = {};
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    if (raw && typeof raw === 'object') doneMap = raw.done || raw || {};
  } catch (e) {}
  const saveDone = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ done: doneMap, t: Date.now() })); } catch (e) {}
  };

  function tabFromHash() {
    const h = (location.hash || '').replace(/^#/, '');
    return TAB_KEYS.includes(h) ? h : 'mayuan';
  }

  const state = {
    tab: tabFromHash(),      // 'mayuan' | 'xinsixiang' | 'shigang' | 'sixiu'
    mayuanView: 'module',    // 'module' (大牙原版按知识板块) | 'set' (按肖四卷一~四原题对照)
    modFilter: 'all',        // 'all' | 'wewulun' | ...
    setFilter: 0,            // 0 | 1..4
    onlyUndone: false,
    mode: 'read',            // 'read' | 'cloze' | 'hide'
    expandOrig: false        // 是否默认展开原题材料
  };

  /* ---------- 工具函数 ---------- */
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

  function subjectIds(tabKey) {
    const s = D.subjects[tabKey];
    if (!s) return [];
    if (tabKey === 'mayuan') return (s.principles || []).map((p) => p.id);
    const ids = (s.sets || []).map((x) => x.id);
    if (s.bonus) ids.push(s.bonus.id);
    return ids;
  }

  function countTabProgress(tabKey) {
    const ids = subjectIds(tabKey);
    const done = ids.filter((id) => !!doneMap[id]).length;
    return { done, total: ids.length };
  }

  function updateBadgesAndPdf() {
    TABS.forEach((t) => {
      const el = $(`#xdBadge-${t.key}`);
      if (!el) return;
      const p = countTabProgress(t.key);
      el.textContent = `${p.done}/${p.total} 已背`;
    });
    const pdfBtn = $('#xdPdfBtn');
    const info = D.pdfs && D.pdfs[state.tab];
    if (pdfBtn && info) {
      pdfBtn.dataset.pdf = info.url;
      pdfBtn.dataset.pdfTitle = info.title;
      pdfBtn.textContent = `翻阅原版带背 PDF（${D.subjects[state.tab].name}）`;
    }
  }

  /* 渲染原题材料段落（识别「材料 1」「摘自/摘编自…」样式） */
  function renderMaterialParas(paras) {
    return (paras || []).map((p) => {
      if (/^材料\s*\d+$/.test(p)) return `<p class="xd-mat-label">${esc(p)}</p>`;
      if (/^摘(?:编)?自/.test(p)) return `<p class="xd-mat-src">${esc(p)}</p>`;
      return `<p>${esc(p)}</p>`;
    }).join('');
  }

  function renderOrigPanel(setNum, qNum, showAsks) {
    const orig = D.orig && D.orig[`s${setNum}-q${qNum}`];
    if (!orig) return '';
    const collapsed = !state.expandOrig;
    const asksHtml = showAsks && orig.asks && orig.asks.length
      ? `<div class="xd-orig-asks">${orig.asks.map((a) => `<p>${esc(a)}</p>`).join('')}</div>`
      : '';
    return `<div class="xd-orig${collapsed ? ' collapsed' : ''}">
      <button type="button" class="xd-orig-head" aria-expanded="${!collapsed}">
        <span class="xd-orig-title">
          <span class="xd-orig-pill">肖四原题</span>
          <span>卷（${CN[setNum]}）第 ${qNum} 题 · 原题材料（共 ${orig.materials.length} 段）</span>
        </span>
        <span class="xd-orig-toggle">${collapsed ? '展开原题材料 ▾' : '收起材料 ▴'}</span>
      </button>
      <div class="xd-orig-body">
        ${renderMaterialParas(orig.materials)}
        ${asksHtml}
      </div>
    </div>`;
  }

  function isMutedBlock(b) {
    if (!b.paras || b.paras.length !== 1) return false;
    return /^[①②③④⑤]?(无|略)$/.test(b.paras[0].trim());
  }

  function renderBlocks(blocks) {
    return (blocks || []).map((b) => {
      const muted = isMutedBlock(b);
      const wide = (b.label === '背诵要点' || b.label === '答题素材' || b.label === '万能模板');
      const ps = (b.paras || []).map((p) => `<p>${renderRich(p, state.mode)}</p>`).join('');
      return `<div class="xd-block${muted ? ' is-muted' : ''}${wide ? ' is-wide' : ''}">
        <div class="xd-block-lab">${esc(b.label)}</div>
        <div class="xd-block-body">${ps}</div>
      </div>`;
    }).join('');
  }

  function renderControls(prog, filterHtml, hintText) {
    const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
    return `<div class="xm-controls">
      <div class="xm-prog-row">
        <span class="xm-prog-text">本科进度：<b>${prog.done} / ${prog.total}</b>（${pct}%）</span>
        <div class="xm-prog-bar" aria-hidden="true"><div class="xm-prog-fill" style="width:${pct}%"></div></div>
        <div class="xm-modes" role="group" aria-label="背诵模式">
          <button type="button" class="xm-mode-btn${state.mode === 'read' ? ' on' : ''}" data-mode="read">重点高亮</button>
          <button type="button" class="xm-mode-btn${state.mode === 'cloze' ? ' on' : ''}" data-mode="cloze">挖空背诵</button>
          <button type="button" class="xm-mode-btn${state.mode === 'hide' ? ' on' : ''}" data-mode="hide">仅看设问</button>
        </div>
      </div>
      <div class="xm-filter-row">${filterHtml}</div>
      <div class="xm-mode-hint">${hintText}</div>
    </div>`;
  }

  function modeHintText() {
    if (state.mode === 'cloze') return '已隐藏核心采分关键词，点击色块逐个核对；可点击卡片「本卡全显」一键核对';
    if (state.mode === 'hide') return '已折叠背诵正文，先看原题设问与关键词口头复述，再点击展开核对';
    return '核心采分点已高亮标出；每张卡片均已补全肖四原题设问与可展开材料';
  }

  /* ---------- 渲染 34 马原（支持「按知识板块」与「按肖四套卷对照」双视图） ---------- */
  function renderMayuanPrincipleCard(p) {
    const isDone = !!doneMap[p.id];
    const collapsed = state.mode === 'hide';

    const matchTags = (p.matched && p.matched.length)
      ? p.matched.map((m) =>
          `<span class="xd-tier-tag match">对应 卷（${CN[m.set]}）34(${m.sub})${m.note ? '·' + m.note : ''}</span>`
        ).join('')
      : '<span class="xd-tier-tag">拓展储备原理</span>';

    let matchBoxHtml = '';
    if (p.matched && p.matched.length) {
      const items = p.matched.map((m, idx) => {
        const orig = D.orig[`s${m.set}-q${m.q}`];
        const ask = orig && orig.asks[m.sub - 1] ? orig.asks[m.sub - 1] : '';
        const mid = `${p.id}-m${idx}`;
        return `<div class="xd-match-item">
          <div class="xd-match-top">
            <div class="xd-match-ask">
              <b>肖四卷（${CN[m.set]}）第 ${m.q} 题${m.note ? ' [' + m.note + ']' : ''}</b>
              ${esc(ask)}
            </div>
            <div class="xd-match-acts">
              <button type="button" class="xm-tbtn xd-toggle-mat" data-target="${mid}" aria-expanded="${state.expandOrig}">${state.expandOrig ? '收起材料 ▴' : '看原题材料 ▾'}</button>
              <a class="xm-tbtn" href="/politics/xiao4-${m.set}#q-${m.q}" title="跳转到原卷对应题目">原卷 ↗</a>
            </div>
          </div>
          <div class="xd-match-mat" id="${mid}"${state.expandOrig ? '' : ' hidden'}>
            ${renderMaterialParas(orig ? orig.materials : [])}
          </div>
        </div>`;
      }).join('');
      matchBoxHtml = `<div class="xd-match-box">${items}</div>`;
    } else if (p.reserveNote) {
      matchBoxHtml = `<div class="xd-meta"><div class="xd-meta-line"><span class="xd-meta-key">说明</span><span class="xd-meta-val">${esc(p.reserveNote)}</span></div></div>`;
    }

    return `<article class="xm-card${isDone ? ' done' : ''}" data-id="${p.id}">
      <header class="xm-card-head">
        <div class="xm-card-title">
          <span class="xm-card-badge">${esc(p.title)}</span>
          <span class="xm-subj-tag">${esc(p.module)}</span>
          ${matchTags}
        </div>
        <div class="xm-card-tools">
          ${state.mode === 'cloze' ? '<button type="button" class="xm-tbtn xm-reveal-card">本卡全显</button>' : ''}
          <button type="button" class="xm-tbtn xd-copy-prin" data-id="${p.id}">复制</button>
          <button type="button" class="xm-tbtn xm-done-btn${isDone ? ' is-done' : ''}" data-id="${p.id}" aria-pressed="${isDone}">${isDone ? '✓ 已背诵' : '标记已背'}</button>
        </div>
      </header>
      <div class="xd-meta">
        <div class="xd-meta-line">
          <span class="xd-meta-key">适用范围</span>
          <span class="xd-meta-val">${esc(p.scope)}</span>
        </div>
      </div>
      ${matchBoxHtml}
      <div class="xm-sub${collapsed ? ' collapsed' : ''}">
        <div class="xm-sub-head" role="button" tabindex="0" aria-expanded="${!collapsed}">
          <h3>大牙原理背诵要点</h3>
          <span class="xm-sub-toggle">${collapsed ? '展开要点 ▾' : '收起 ▴'}</span>
        </div>
        <div class="xm-sub-body">${renderBlocks(p.blocks)}</div>
      </div>
    </article>`;
  }

  function renderMayuanBySet() {
    const sub = D.subjects.mayuan;
    const prins = sub.principles || [];
    const sets = [1, 2, 3, 4].filter((s) => !state.setFilter || state.setFilter === s);

    return sets.map((s) => {
      const orig = D.orig[`s${s}-q34`];
      if (!orig) return '';
      const subsHtml = orig.asks.map((ask, idx) => {
        const subNum = idx + 1;
        const matchedPrins = prins.filter((p) => (p.matched || []).some((m) => m.set === s && m.sub === subNum));
        const collapsed = state.mode === 'hide';
        const innerHtml = matchedPrins.map((p) => {
          const isDone = !!doneMap[p.id];
          return `<div class="xd-inline-prin" data-id="${p.id}">
            <div class="xd-inline-prin-head">
              <span class="xd-inline-prin-title">
                <span class="xm-subj-tag">${esc(p.module)}</span>
                <span>${esc(p.title)}</span>
              </span>
              <div class="xm-card-tools">
                <button type="button" class="xm-tbtn xd-copy-prin" data-id="${p.id}">复制</button>
                <button type="button" class="xm-tbtn xm-done-btn${isDone ? ' is-done' : ''}" data-id="${p.id}" aria-pressed="${isDone}">${isDone ? '✓ 已背诵' : '标记已背'}</button>
              </div>
            </div>
            <div class="xd-meta">
              <div class="xd-meta-line"><span class="xd-meta-key">适用范围</span><span class="xd-meta-val">${esc(p.scope)}</span></div>
            </div>
            <div>${renderBlocks(p.blocks)}</div>
          </div>`;
        }).join('');

        return `<div class="xm-sub${collapsed ? ' collapsed' : ''}">
          <div class="xm-sub-head" role="button" tabindex="0" aria-expanded="${!collapsed}">
            <h3>${esc(ask)}</h3>
            <span class="xm-sub-toggle">${collapsed ? '展开对应原理 ▾' : '收起 ▴'}</span>
          </div>
          <div class="xm-sub-body">${innerHtml || '<div class="xm-empty">暂无匹配原理</div>'}</div>
        </div>`;
      }).join('');

      return `<article class="xm-card">
        <header class="xm-card-head">
          <div class="xm-card-title">
            <span class="xm-card-badge">卷（${CN[s]}）第 34 题</span>
            <span class="xm-subj-tag">马原 · 原题对照大牙原理</span>
          </div>
          <div class="xm-card-tools">
            ${state.mode === 'cloze' ? '<button type="button" class="xm-tbtn xm-reveal-card">本卡全显</button>' : ''}
            <a class="xm-tbtn" href="/politics/xiao4-${s}#q-34">看原卷 ↗</a>
          </div>
        </header>
        ${renderOrigPanel(s, 34, false)}
        <div class="xm-subs">${subsHtml}</div>
      </article>`;
    }).join('');
  }

  function renderMayuan() {
    const sub = D.subjects.mayuan;
    const prog = countTabProgress('mayuan');
    const viewSwitch = `
      <span class="xm-filter-lab">视图</span>
      <button type="button" class="xm-chip${state.mayuanView === 'module' ? ' on' : ''}" data-myview="module">按知识板块（大牙原版 12 原理）</button>
      <button type="button" class="xm-chip${state.mayuanView === 'set' ? ' on' : ''}" data-myview="set">按肖四套卷（卷一~四原题对照）</button>
      <span class="xm-divider" aria-hidden="true"></span>
    `;

    let filterHtml = viewSwitch;
    let listHtml = '';

    if (state.mayuanView === 'module') {
      const modBtns = (sub.modules || []).map((m) =>
        `<button type="button" class="xm-chip${state.modFilter === m.key ? ' on' : ''}" data-mod="${m.key}">${esc(m.label)}</button>`
      ).join('');
      filterHtml += `<span class="xm-filter-lab">板块</span>${modBtns}
        <span class="xm-divider" aria-hidden="true"></span>
        <button type="button" class="xm-chip${state.onlyUndone ? ' on' : ''}" id="xdOnlyUndone">只看未背</button>
        <button type="button" class="xm-chip${state.expandOrig ? ' on' : ''}" id="xdExpandOrig">${state.expandOrig ? '✓ 默认展开原题' : '默认展开原题'}</button>`;

      const filtered = (sub.principles || []).filter((p) => {
        if (state.modFilter !== 'all' && p.moduleKey !== state.modFilter) return false;
        if (state.onlyUndone && doneMap[p.id]) return false;
        return true;
      });

      if (!filtered.length) {
        listHtml = '<div class="xm-empty">当前筛选条件下没有原理，点击上方筛选即可恢复查看。</div>';
      } else {
        let lastMod = '';
        const chunks = [];
        filtered.forEach((p) => {
          if (state.modFilter === 'all' && p.module !== lastMod) {
            chunks.push(`<h2 class="xd-mod-heading">${esc(p.module)}</h2>`);
            lastMod = p.module;
          }
          chunks.push(renderMayuanPrincipleCard(p));
        });
        listHtml = chunks.join('');
      }
    } else {
      const setBtns = [0, 1, 2, 3, 4].map((k) =>
        `<button type="button" class="xm-chip${state.setFilter === k ? ' on' : ''}" data-set="${k}">${k === 0 ? '全部套卷' : '卷' + CN[k]}</button>`
      ).join('');
      filterHtml += `<span class="xm-filter-lab">套卷</span>${setBtns}
        <span class="xm-divider" aria-hidden="true"></span>
        <button type="button" class="xm-chip${state.expandOrig ? ' on' : ''}" id="xdExpandOrig">${state.expandOrig ? '✓ 默认展开原题' : '默认展开原题'}</button>`;
      listHtml = renderMayuanBySet();
    }

    $('#xdPanel').innerHTML = renderControls(prog, filterHtml, modeHintText()) + `<div class="xm-list">${listHtml}</div>`;
  }

  /* ---------- 渲染 35 新思想 / 36 史纲 / 37 思修 ---------- */
  function renderSetCard(item, subjName) {
    const isDone = !!doneMap[item.id];
    const collapsed = state.mode === 'hide';

    const tierHtml = item.tier
      ? `<span class="xd-tier-tag${item.tierKind === 'core' ? ' core' : ''}">${esc(item.tier)}</span>`
      : '';

    const subsHtml = (item.subs || []).map((sub, si) => {
      const metaParts = [];
      if (sub.keywords) {
        metaParts.push(`<div class="xd-meta-line"><span class="xd-meta-key">关键词</span><span class="xd-meta-val">${esc(sub.keywords)}</span></div>`);
      }
      if (sub.exam) {
        metaParts.push(`<div class="xd-meta-line"><span class="xd-meta-key">考什么</span><span class="xd-meta-val">${esc(sub.exam)}</span></div>`);
      }
      const metaHtml = metaParts.length ? `<div class="xd-meta">${metaParts.join('')}</div>` : '';
      const blocksHtml = sub.blocks && sub.blocks.length ? renderBlocks(sub.blocks) : '';
      const combinedHtml = sub.combined && sub.combined.length
        ? `<div class="xd-combined collapsed">
            <button type="button" class="xd-combined-head" aria-expanded="false">
              <span>合在一起（连贯完整背诵版）</span>
              <span class="xd-orig-toggle">展开完整版 ▾</span>
            </button>
            <div class="xd-combined-body">${sub.combined.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
          </div>`
        : '';

      const hasBody = !!(blocksHtml || combinedHtml);
      return `<div class="xm-sub${collapsed && hasBody ? ' collapsed' : ''}" data-si="${si}">
        <div class="xm-sub-head" role="button" tabindex="0" aria-expanded="${!(collapsed && hasBody)}">
          <h3>${esc(sub.title)}</h3>
          ${hasBody ? `<span class="xm-sub-toggle">${collapsed ? '展开要点 ▾' : '收起 ▴'}</span>` : ''}
        </div>
        ${metaHtml}
        ${hasBody ? `<div class="xm-sub-body">${blocksHtml}${combinedHtml}</div>` : ''}
      </div>`;
    }).join('');

    let extraHtml = '';
    if (item.extra) {
      const introPs = (item.extra.intro || []).map((p) => `<p>${renderRich(p, state.mode)}</p>`).join('');
      extraHtml = `<div class="xd-extra">
        <div class="xd-extra-head"><h3>${esc(item.extra.title)}</h3></div>
        <div class="xd-extra-intro">${introPs}</div>
        <div class="xm-sub${collapsed ? ' collapsed' : ''}">
          <div class="xm-sub-head" role="button" tabindex="0" aria-expanded="${!collapsed}">
            <h3>A 是什么 / B 是什么 / A 对 B 的作用（万能组合素材）</h3>
            <span class="xm-sub-toggle">${collapsed ? '展开素材 ▾' : '收起 ▴'}</span>
          </div>
          <div class="xm-sub-body">${renderBlocks(item.extra.blocks)}</div>
        </div>
      </div>`;
    }

    return `<article class="xm-card${isDone ? ' done' : ''}" data-id="${item.id}">
      <header class="xm-card-head">
        <div class="xm-card-title">
          <span class="xm-card-badge">卷（${CN[item.set]}）第 ${item.q} 题</span>
          <span class="xm-subj-tag">${esc(subjName)}</span>
          ${tierHtml}
        </div>
        <div class="xm-card-tools">
          ${state.mode === 'cloze' ? '<button type="button" class="xm-tbtn xm-reveal-card">本卡全显</button>' : ''}
          <a class="xm-tbtn" href="/politics/xiao4-${item.set}#q-${item.q}" title="跳转到肖四原卷对应分析题">看原卷 ↗</a>
          <button type="button" class="xm-tbtn xd-copy-set" data-tab="${state.tab}" data-id="${item.id}">复制</button>
          <button type="button" class="xm-tbtn xm-done-btn${isDone ? ' is-done' : ''}" data-id="${item.id}" aria-pressed="${isDone}">${isDone ? '✓ 已背诵' : '标记已背'}</button>
        </div>
      </header>
      ${renderOrigPanel(item.set, item.q, false)}
      <div class="xm-subs">${subsHtml}</div>
      ${extraHtml}
    </article>`;
  }

  function renderBonusCard(bonus) {
    const isDone = !!doneMap[bonus.id];
    const collapsed = state.mode === 'hide';
    return `<article class="xm-card${isDone ? ' done' : ''}" data-id="${bonus.id}">
      <header class="xm-card-head">
        <div class="xm-card-title">
          <span class="xm-card-badge">${esc(bonus.title)}</span>
          <span class="xd-tier-tag core">思修万能收尾</span>
        </div>
        <div class="xm-card-tools">
          ${state.mode === 'cloze' ? '<button type="button" class="xm-tbtn xm-reveal-card">本卡全显</button>' : ''}
          <button type="button" class="xm-tbtn xd-copy-bonus">复制</button>
          <button type="button" class="xm-tbtn xm-done-btn${isDone ? ' is-done' : ''}" data-id="${bonus.id}" aria-pressed="${isDone}">${isDone ? '✓ 已背诵' : '标记已背'}</button>
        </div>
      </header>
      <div class="xd-meta">
        <div class="xd-meta-line"><span class="xd-meta-key">适用</span><span class="xd-meta-val">${esc(bonus.keywords)}</span></div>
      </div>
      <div class="xm-sub${collapsed ? ' collapsed' : ''}">
        <div class="xm-sub-head" role="button" tabindex="0" aria-expanded="${!collapsed}">
          <h3>综合乱斗版背诵段落</h3>
          <span class="xm-sub-toggle">${collapsed ? '展开模板 ▾' : '收起 ▴'}</span>
        </div>
        <div class="xm-sub-body">${renderBlocks(bonus.blocks)}</div>
      </div>
    </article>`;
  }

  function renderStandardSubject(tabKey) {
    const sub = D.subjects[tabKey];
    const prog = countTabProgress(tabKey);
    const setBtns = [0, 1, 2, 3, 4].map((k) =>
      `<button type="button" class="xm-chip${state.setFilter === k ? ' on' : ''}" data-set="${k}">${k === 0 ? '全部套卷' : '卷' + CN[k]}</button>`
    ).join('');
    const filterHtml = `<span class="xm-filter-lab">套卷</span>${setBtns}
      <span class="xm-divider" aria-hidden="true"></span>
      <button type="button" class="xm-chip${state.onlyUndone ? ' on' : ''}" id="xdOnlyUndone">只看未背</button>
      <button type="button" class="xm-chip${state.expandOrig ? ' on' : ''}" id="xdExpandOrig">${state.expandOrig ? '✓ 默认展开原题' : '默认展开原题'}</button>`;

    const filtered = (sub.sets || []).filter((item) => {
      if (state.setFilter && item.set !== state.setFilter) return false;
      if (state.onlyUndone && doneMap[item.id]) return false;
      return true;
    });

    const cards = filtered.map((item) => renderSetCard(item, sub.name));
    if (sub.bonus && !state.setFilter && (!state.onlyUndone || !doneMap[sub.bonus.id])) {
      cards.push(renderBonusCard(sub.bonus));
    }

    const listHtml = cards.length
      ? cards.join('')
      : '<div class="xm-empty">当前筛选条件下没有题目，点上方筛选即可恢复查看。</div>';

    $('#xdPanel').innerHTML = renderControls(prog, filterHtml, modeHintText()) + `<div class="xm-list">${listHtml}</div>`;
  }

  function render() {
    document.querySelectorAll('.xm-tab[data-tab]').forEach((b) => {
      const on = b.dataset.tab === state.tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    updateBadgesAndPdf();
    if (state.tab === 'mayuan') renderMayuan();
    else renderStandardSubject(state.tab);
  }

  /* ---------- 复制文本组装 ---------- */
  function buildPrincipleCopy(p) {
    const lines = [`2027 肖四大牙带背 · 马原（${p.module}）`, p.title, `适用范围：${p.scope}`, ''];
    if (p.matched && p.matched.length) {
      lines.push('【对应肖四原题设问】');
      p.matched.forEach((m) => {
        const orig = D.orig[`s${m.set}-q${m.q}`];
        const ask = orig && orig.asks[m.sub - 1] ? orig.asks[m.sub - 1] : '';
        lines.push(`卷（${CN[m.set]}）第 ${m.q} 题：${ask}`);
      });
      lines.push('');
    }
    (p.blocks || []).forEach((b) => {
      lines.push(`【${b.label}】`);
      (b.paras || []).forEach((t) => lines.push(stripMd(t)));
    });
    return lines.join('\n').trim();
  }

  function buildSetCopy(tabKey, item) {
    const subName = D.subjects[tabKey].name;
    const lines = [`2027 肖四大牙带背 · ${subName} · 卷（${CN[item.set]}）第 ${item.q} 题`, ''];
    (item.subs || []).forEach((s) => {
      lines.push(s.title);
      if (s.keywords) lines.push(`关键词：${s.keywords}`);
      if (s.exam) lines.push(`考什么：${s.exam}`);
      (s.blocks || []).forEach((b) => {
        lines.push(`【${b.label}】`);
        (b.paras || []).forEach((t) => lines.push(stripMd(t)));
      });
      if (s.combined && s.combined.length) {
        lines.push('【合在一起】');
        s.combined.forEach((t) => lines.push(stripMd(t)));
      }
      lines.push('');
    });
    if (item.extra) {
      lines.push(`【${item.extra.title}】`);
      (item.extra.intro || []).forEach((t) => lines.push(stripMd(t)));
      (item.extra.blocks || []).forEach((b) => {
        lines.push(b.label);
        (b.paras || []).forEach((t) => lines.push(stripMd(t)));
      });
    }
    return lines.join('\n').trim();
  }

  /* ---------- 事件委派 ---------- */
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('.xm-tab[data-tab]');
    if (tab) {
      state.tab = tab.dataset.tab;
      state.setFilter = 0;
      history.replaceState(null, '', '#' + state.tab);
      render();
      return;
    }

    const mv = e.target.closest('.xm-chip[data-myview]');
    if (mv) { state.mayuanView = mv.dataset.myview; render(); return; }

    const mf = e.target.closest('.xm-chip[data-mod]');
    if (mf) { state.modFilter = mf.dataset.mod; render(); return; }

    const sf = e.target.closest('.xm-chip[data-set]');
    if (sf) { state.setFilter = Number(sf.dataset.set); render(); return; }

    if (e.target.closest('#xdOnlyUndone')) { state.onlyUndone = !state.onlyUndone; render(); return; }
    if (e.target.closest('#xdExpandOrig')) { state.expandOrig = !state.expandOrig; render(); return; }

    const mb = e.target.closest('.xm-mode-btn[data-mode]');
    if (mb) { state.mode = mb.dataset.mode; render(); return; }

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

    // 原题材料展开/收起
    const oh = e.target.closest('.xd-orig-head');
    if (oh) {
      const box = oh.closest('.xd-orig');
      const collapsed = box.classList.toggle('collapsed');
      oh.setAttribute('aria-expanded', String(!collapsed));
      const tg = oh.querySelector('.xd-orig-toggle');
      if (tg) tg.textContent = collapsed ? '展开原题材料 ▾' : '收起材料 ▴';
      return;
    }

    // 马原原理卡内关联原题材料展开/收起
    const tm = e.target.closest('.xd-toggle-mat');
    if (tm) {
      const panel = document.getElementById(tm.dataset.target);
      if (panel) {
        const open = panel.hasAttribute('hidden');
        if (open) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
        tm.setAttribute('aria-expanded', String(open));
        tm.textContent = open ? '收起材料 ▴' : '看原题材料 ▾';
      }
      return;
    }

    // 「合在一起」完整版展开/收起
    const ch = e.target.closest('.xd-combined-head');
    if (ch) {
      const box = ch.closest('.xd-combined');
      const collapsed = box.classList.toggle('collapsed');
      ch.setAttribute('aria-expanded', String(!collapsed));
      const tg = ch.querySelector('.xd-orig-toggle');
      if (tg) tg.textContent = collapsed ? '展开完整版 ▾' : '收起 ▴';
      return;
    }

    // 小问 / 原理要点折叠
    const sh = e.target.closest('.xm-sub-head');
    if (sh) {
      const sub = sh.closest('.xm-sub');
      if (!sub.querySelector('.xm-sub-body')) return;
      const collapsed = sub.classList.toggle('collapsed');
      sh.setAttribute('aria-expanded', String(!collapsed));
      const tg = sh.querySelector('.xm-sub-toggle');
      if (tg) tg.textContent = collapsed ? '展开要点 ▾' : '收起 ▴';
      return;
    }

    // 标记已背诵
    const db = e.target.closest('.xm-done-btn[data-id]');
    if (db) {
      const id = db.dataset.id;
      if (doneMap[id]) delete doneMap[id];
      else doneMap[id] = 1;
      saveDone();
      render();
      return;
    }

    // 复制马原原理
    const cpP = e.target.closest('.xd-copy-prin');
    if (cpP) {
      const p = (D.subjects.mayuan.principles || []).find((x) => x.id === cpP.dataset.id);
      if (p) copyText(buildPrincipleCopy(p), cpP);
      return;
    }

    // 复制分卷卡片
    const cpS = e.target.closest('.xd-copy-set');
    if (cpS) {
      const sub = D.subjects[cpS.dataset.tab];
      const item = sub && (sub.sets || []).find((x) => x.id === cpS.dataset.id);
      if (item) copyText(buildSetCopy(cpS.dataset.tab, item), cpS);
      return;
    }

    // 复制思修综合乱斗版
    const cpB = e.target.closest('.xd-copy-bonus');
    if (cpB) {
      const b = D.subjects.sixiu && D.subjects.sixiu.bonus;
      if (b) {
        const txt = [b.title, '', ...b.blocks[0].paras.map(stripMd)].join('\n');
        copyText(txt, cpB);
      }
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('xm-sub-head')) {
      e.preventDefault();
      e.target.click();
    }
  });

  window.addEventListener('hashchange', () => {
    const next = tabFromHash();
    if (next !== state.tab) {
      state.tab = next;
      state.setFilter = 0;
      render();
    }
  });

  window.addEventListener('ky:synced', () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      doneMap = raw.done || raw || {};
    } catch (e) {}
    render();
  });

  render();
})();
