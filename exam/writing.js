/* ==========================================================================
   英语一历年作文整合 & 交互式模板工作台 (writing.js)
   本地存储键：kaoyan-writing.v1（独立命名空间，不影响其他板块）
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'kaoyan-writing.v1';
  const Y1_DATA = window.__WRITING_Y1__ || [];
  const ADAPTED_DATA = window.__WRITING_ADAPTED__ || [];
  const BLOCKS = window.__WRITING_BLOCKS__ || {};
  const CORPUS = window.__WRITING_CORPUS__ || {};

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------------- 持久化状态 ----------------
  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        done: raw.done && typeof raw.done === 'object' ? raw.done : {},
        drafts: Array.isArray(raw.drafts) ? raw.drafts : []
      };
    } catch {
      return { done: {}, drafts: [] };
    }
  }
  let store = loadStore();
  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#wToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  async function copyText(text, label = '已复制到剪贴板') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(label);
    }
  }

  function stripHtml(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return (div.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function countWords(text) {
    const m = String(text || '').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g);
    return m ? m.length : 0;
  }

  // ---------------- 动态同步 --pbar-h ----------------
  function syncPbarHeight() {
    const pbar = $('.pbar');
    if (pbar) document.documentElement.style.setProperty('--pbar-h', pbar.offsetHeight + 'px');
  }
  window.addEventListener('resize', syncPbarHeight);
  setTimeout(syncPbarHeight, 60);

  // ---------------- 顶层工作区切换 ----------------
  let activeWs = 'exams';
  function switchWorkspace(ws, pushHash = true) {
    activeWs = ws === 'templates' ? 'templates' : 'exams';
    $$('.wtab').forEach((btn) => {
      const on = btn.dataset.ws === activeWs;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#wsExams').hidden = activeWs !== 'exams';
    $('#wsTemplates').hidden = activeWs !== 'templates';
    if (pushHash) {
      const targetHash = activeWs === 'templates' ? '#templates' : '#exams';
      if (location.hash !== targetHash) history.replaceState(null, '', targetHash);
    }
    syncPbarHeight();
  }
  $$('.wtab').forEach((btn) => {
    btn.addEventListener('click', () => switchWorkspace(btn.dataset.ws));
  });

  // =========================================================================
  // Workspace 1：历年大小作文真题整合
  // =========================================================================
  const examState = {
    mode: 'all', // all | charts | big | small
    sub: 'all',
    q: '',
    showHl: true,
    maskMode: false,
    revealed: new Set(), // essay id revealed during mask mode
    essayTab: {} // essayId -> 'kb' | 'ref'
  };

  function updateDoneCounter() {
    const total = Y1_DATA.length * 2 + ADAPTED_DATA.length;
    const doneCnt = Object.keys(store.done).filter((k) => store.done[k]).length;
    const el = $('#doneCounter');
    if (el) el.textContent = `已练 ${doneCnt} / ${total} 篇`;
  }

  function renderSubFilters() {
    const wrap = $('#subFilters');
    let chips = [];
    if (examState.mode === 'small') {
      chips = [
        { k: 'all', label: '全部小作文' },
        { k: 'kb', label: '仅模板精讲范文' },
        { k: 'suggest', label: '建议类' },
        { k: 'activity', label: '活动类（通知/邀请/招募）' },
        { k: 'reason', label: '理由类（推荐/道歉/申请）' },
        { k: 'reply', label: '回复/介绍类' }
      ];
    } else if (examState.mode === 'charts') {
      chips = [
        { k: 'all', label: '全部图表（6篇）' },
        { k: 'y1', label: '英一真题（2024–2026）' },
        { k: 'adapted', label: '英二真题改编（3篇）' }
      ];
    } else {
      chips = [
        { k: 'all', label: '全部' },
        { k: 'kb', label: '仅模板精讲范文' },
        { k: 'view', label: '观点+论证' },
        { k: 'phenom', label: '现象+原因' },
        { k: 'prob', label: '问题+解决' },
        { k: 'chart', label: '含图表/表格' }
      ];
    }
    if (!chips.some((c) => c.k === examState.sub)) examState.sub = 'all';
    wrap.innerHTML = chips
      .map((c) => `<button type="button" class="w-chip soft${examState.sub === c.k ? ' on' : ''}" data-sub="${c.k}">${esc(c.label)}</button>`)
      .join('');
    $$('button', wrap).forEach((b) => {
      b.addEventListener('click', () => {
        examState.sub = b.dataset.sub;
        renderSubFilters();
        renderExams();
      });
    });
  }

  function renderYearJump() {
    const wrap = $('#yearJump');
    const items = [];
    if (examState.mode !== 'small') {
      items.push(`<button type="button" class="w-ybtn is-adapt" data-jump="adapted-section">英二图表改编 ×3</button>`);
    }
    const years = examState.mode === 'charts'
      ? Y1_DATA.filter((y) => y.big.isChart)
      : Y1_DATA;
    years.forEach((y) => {
      const cls = y.big.isChart && examState.mode !== 'small' ? ' is-chart' : '';
      items.push(`<button type="button" class="w-ybtn${cls}" data-jump="yr-${y.year}">${y.year}</button>`);
    });
    wrap.innerHTML = items.join('');
    $$('button', wrap).forEach((b) => {
      b.addEventListener('click', () => {
        const target = document.getElementById(b.dataset.jump);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function renderDirections(lines) {
    if (!lines || !lines.length) return '';
    // 检测是否存在嵌入邮件（如 2024/2025/2026 小作文中的 Dear Li Ming ... Paul）
    const mailStart = lines.findIndex((l) => /^(Dear|Hi)\s+Li Ming/i.test(l.trim()));
    let mailEnd = -1;
    if (mailStart > 0) {
      for (let i = mailStart + 1; i < lines.length; i++) {
        if (/^(Write your answer|You should write)/i.test(lines[i].trim())) {
          mailEnd = i - 1;
          break;
        }
      }
    }
    let html = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (mailStart > 0 && i === mailStart) {
        const mailLines = lines.slice(mailStart, (mailEnd >= mailStart ? mailEnd : lines.length - 1) + 1);
        html += `<div class="dir-mail">${mailLines.map((ml) => `<p>${esc(ml)}</p>`).join('')}</div>`;
        i = mailEnd >= mailStart ? mailEnd : lines.length - 1;
        continue;
      }
      if (i === 0 && /^\d+\.\s*Directions/i.test(line)) {
        html += `<p class="dir-lead">${esc(line)}</p>`;
      } else if (/^(Write your|You should write|Do not |.*\(\d+\s*points\))/i.test(line)) {
        html += `<p class="dir-req">${esc(line)}</p>`;
      } else {
        html += `<p>${esc(line)}</p>`;
      }
    }
    return `<div class="dir-box">${html}</div>`;
  }

  function sentimentClass(s) {
    if (s === '正面') return 'pos';
    if (s === '负面') return 'neg';
    return 'neu';
  }

  function renderEssayBox(essayObj, kind) {
    const eid = essayObj.id;
    const hasKb = !!essayObj.kb;
    const hasRef = !!essayObj.refEssay;
    if (!hasKb && !hasRef) return '';

    const defaultTab = hasKb ? 'kb' : 'ref';
    const curTab = examState.essayTab[eid] || defaultTab;
    const isMasked = examState.maskMode && !examState.revealed.has(eid);

    let bodyHtml = '';
    let copyPlain = '';
    let checkHtml = '';

    if (curTab === 'kb' && hasKb) {
      const kb = essayObj.kb;
      const sal = kb.salutation ? `<p class="salut${kb.isNotice ? ' is-notice' : ''}">${kb.salutation}</p>` : '';
      const ps = (kb.paras || []).map((p) => `<p>${p}</p>`).join('');
      const sig = kb.signoff ? `<p class="signoff">${esc(kb.signoff)}</p>` : '';
      bodyHtml = sal + ps + sig;
      copyPlain = [
        kb.salutation ? stripHtml(kb.salutation) : '',
        ...(kb.paras || []).map((p) => stripHtml(p)),
        kb.signoff || ''
      ].filter(Boolean).join('\n\n');
      if (kb.check) checkHtml = `<div class="essay-check">${esc(kb.check)}</div>`;
    } else {
      const paras = String(essayObj.refEssay || '').split(/\n\n+/).filter(Boolean);
      bodyHtml = paras.map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
      copyPlain = essayObj.refEssay || '';
    }

    const kbWords = hasKb ? (essayObj.kb.words || countWords((essayObj.kb.paras || []).map(stripHtml).join(' '))) : 0;
    const refWords = hasRef ? countWords(essayObj.refEssay) : 0;
    const tplTarget = (essayObj.kb && essayObj.kb.tplId) || essayObj.tplId || (kind === 'small' ? 'small-suggest' : (essayObj.isChart ? 'big-chart-stat' : (essayObj.struct === 'prob' ? 'big-prob' : (essayObj.struct === 'phenom' ? 'big-phenom' : 'big-view'))));

    const tabsHtml = [
      hasKb ? `<button type="button" class="e-tab${curTab === 'kb' ? ' on' : ''}" data-etab="kb" data-eid="${esc(eid)}">模板句高亮范文 · ${kbWords} 词</button>` : '',
      hasRef ? `<button type="button" class="e-tab${curTab === 'ref' ? ' on' : ''}" data-etab="ref" data-eid="${esc(eid)}">常规参考范文 · ${refWords} 词</button>` : ''
    ].join('');

    const contentArea = isMasked
      ? `<div class="essay-masked">
           <div>已开启自测遮挡模式：先审题列思路，写完再对照范文</div>
           <button type="button" class="mini-btn primary" data-reveal="${esc(eid)}">显示本篇范文</button>
         </div>`
      : `<div class="essay-body">${bodyHtml}</div>${checkHtml}`;

    return `
      <div class="essay-card">
        <div class="essay-card-bar">
          <div class="essay-tabs">${tabsHtml}</div>
          <div class="essay-tools">
            <button type="button" class="mini-btn" data-copy-essay="${esc(eid)}" data-copy-text="${esc(copyPlain)}">复制范文</button>
            <button type="button" class="mini-btn" data-open-tpl="${esc(tplTarget)}">去模板工作台套写 →</button>
          </div>
        </div>
        ${contentArea}
      </div>
    `;
  }

  function renderPartContent(item, kind, standalone = false) {
    const isDone = !!store.done[item.id];
    const partLabel = kind === 'small' ? 'Part A · 小作文（10分）' : 'Part B · 大作文（20分）';
    const tags = [];
    if (item.isAdapted) tags.push(`<span class="pill-tag adapt">${esc(item.badge || '英二改编')}</span>`);
    if (kind === 'big') {
      if (item.isChart) tags.push(`<span class="pill-tag chart">${esc(item.form)}</span>`);
      else if (item.form) tags.push(`<span class="pill-tag">${esc(item.form)}</span>`);
      if (item.theme) tags.push(`<span class="pill-tag">${esc(item.theme)}</span>`);
      if (item.sentiment) tags.push(`<span class="pill-tag ${sentimentClass(item.sentiment)}">${esc(item.sentiment)}</span>`);
      if (item.structLabel) tags.push(`<span class="pill-tag">${esc(item.structLabel)}</span>`);
      if (item.avg) tags.push(`<span class="pill-tag">全国均分 ${esc(item.avg)}</span>`);
    } else {
      if (item.catLabel) tags.push(`<span class="pill-tag">${esc(item.catLabel)}</span>`);
      if (item.genre) tags.push(`<span class="pill-tag">${esc(item.genre)}</span>`);
    }
    if (item.kb) tags.push(`<span class="pill-tag kb">${esc(item.kb.stage || '模板精讲')}</span>`);

    const adaptHtml = item.adaptNote ? `<div class="adapt-note"><strong>改编说明：</strong>${esc(item.adaptNote)}</div>` : '';

    let figHtml = '';
    if (kind === 'big' && item.fig) {
      let tbl = '';
      if (item.chartData && item.chartData.length) {
        const [head, ...rows] = item.chartData;
        tbl = `<table class="chart-mini-tbl"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      }
      figHtml = `
        <figure class="fig-box">
          <img src="${esc(item.fig)}" alt="${esc(item.year)} ${esc(item.title)}" loading="lazy" data-zoom-cap="${esc(item.year + ' ' + item.title)}">
          <figcaption class="fig-cap">点击图片可放大查看原图</figcaption>
          ${tbl}
        </figure>
      `;
    }

    let studyHtml = '';
    if (item.kb && (item.kb.idea || (item.kb.vocab && item.kb.vocab.length))) {
      const vocabHtml = (item.kb.vocab || []).length
        ? `<div class="study-vocab"><strong>主题词准备：</strong>${item.kb.vocab.map((v) => `<span class="vocab-pill">${esc(v)}</span>`).join('')}</div>`
        : '';
      studyHtml = `
        <div class="study-meta">
          ${item.kb.idea ? `<div><strong>审题与套用思路：</strong>${esc(item.kb.idea)}</div>` : ''}
          ${vocabHtml}
        </div>
      `;
    }

    const headRow = standalone
      ? ''
      : `<div class="y-part-head">
           <div class="y-part-left">
             <span class="part-badge${kind === 'small' ? ' part-a' : ''}">${partLabel}</span>
             <span class="part-title">${esc(item.title)}</span>
             ${tags.join('')}
           </div>
           <div class="y-part-right">
             <label class="done-check${isDone ? ' is-done' : ''}">
               <input type="checkbox" data-done-id="${esc(item.id)}"${isDone ? ' checked' : ''}>
               <span>${isDone ? '已练 ✓' : '标记已练'}</span>
             </label>
           </div>
         </div>`;

    return `
      <div class="y-part">
        ${headRow}
        ${adaptHtml}
        <div class="prompt-grid${figHtml ? ' has-fig' : ''}">
          ${renderDirections(item.direction)}
          ${figHtml}
        </div>
        ${studyHtml}
        ${renderEssayBox(item, kind)}
      </div>
    `;
  }

  function renderStandaloneCard(item, kind, domId) {
    const isDone = !!store.done[item.id];
    const tags = [];
    if (item.isAdapted) tags.push(`<span class="pill-tag adapt">${esc(item.badge || '英二改编')}</span>`);
    if (kind === 'big') {
      if (item.isChart) tags.push(`<span class="pill-tag chart">${esc(item.form)}</span>`);
      else if (item.form) tags.push(`<span class="pill-tag">${esc(item.form)}</span>`);
      if (item.theme) tags.push(`<span class="pill-tag">${esc(item.theme)}</span>`);
      if (item.sentiment) tags.push(`<span class="pill-tag ${sentimentClass(item.sentiment)}">${esc(item.sentiment)}</span>`);
      if (item.structLabel) tags.push(`<span class="pill-tag">${esc(item.structLabel)}</span>`);
    } else {
      if (item.catLabel) tags.push(`<span class="pill-tag">${esc(item.catLabel)}</span>`);
      if (item.genre) tags.push(`<span class="pill-tag">${esc(item.genre)}</span>`);
    }
    if (item.kb) tags.push(`<span class="pill-tag kb">${esc(item.kb.stage || '模板精讲')}</span>`);

    const sourceLink = item.isAdapted
      ? `<a class="y-link" href="/exam/${esc(item.sourceId)}.html">原英二卷 ↗</a>`
      : `<a class="y-link" href="${esc(item.examUrl)}">前往 ${item.year} 真题卷 ↗</a>`;

    return `
      <article class="y-card${item.isAdapted ? ' is-adapted' : ''}"${domId ? ` id="${esc(domId)}"` : ''}>
        <header class="y-card-head">
          <div class="y-card-title">
            <span class="y-yr">${item.isAdapted ? `${item.year} 英二改编` : `${item.year} 英一`}</span>
            <span class="y-name">${esc(item.title)}</span>
            ${tags.join('')}
          </div>
          <div class="y-card-actions">
            <label class="done-check${isDone ? ' is-done' : ''}">
              <input type="checkbox" data-done-id="${esc(item.id)}"${isDone ? ' checked' : ''}>
              <span>${isDone ? '已练 ✓' : '标记已练'}</span>
            </label>
            ${sourceLink}
          </div>
        </header>
        ${renderPartContent(item, kind, true)}
      </article>
    `;
  }

  function matchQuery(obj, q) {
    if (!q) return true;
    const hay = [
      obj.year, obj.title, obj.theme, obj.form, obj.structLabel, obj.catLabel, obj.genre,
      ...(obj.direction || []),
      obj.kb?.idea || '',
      ...(obj.kb?.vocab || [])
    ].join(' ').toLowerCase();
    return hay.includes(q);
  }

  function matchBigSub(big, sub) {
    if (sub === 'all') return true;
    if (sub === 'kb') return !!big.kb;
    if (sub === 'chart') return !!big.isChart;
    if (sub === 'y1') return !big.isAdapted;
    if (sub === 'adapted') return !!big.isAdapted;
    return big.struct === sub;
  }

  function matchSmallSub(small, sub) {
    if (sub === 'all') return true;
    if (sub === 'kb') return !!small.kb;
    return small.cat === sub;
  }

  function renderExams() {
    const root = $('#examContent');
    root.classList.toggle('no-hl', !examState.showHl);
    const q = examState.q.trim().toLowerCase();
    let html = '';

    if (examState.mode === 'all') {
      // 1. 近年英二图表改编（英一标准）置顶区块
      const adaptedFiltered = ADAPTED_DATA.filter((a) => matchQuery(a, q) && matchBigSub(a, examState.sub));
      if (adaptedFiltered.length) {
        html += `
          <div class="w-section-title" id="adapted-section">
            <h2>图表专项加练 · 近年英语（二）真题按英一标准改编（${adaptedFiltered.length} 篇）</h2>
            <p>仅大作文 · 覆盖动态折线图 + 静态横/竖柱图 · 全篇套用知识库模板并标出模板句</p>
          </div>
          <div class="w-list">
            ${adaptedFiltered.map((a) => renderStandaloneCard(a, 'big')).join('')}
          </div>
        `;
      }

      // 2. 2006–2026 英一历年大小作文整合
      const yearsFiltered = Y1_DATA.filter((y) => {
        const qOk = !q || matchQuery(y.small, q) || matchQuery(y.big, q);
        if (!qOk) return false;
        if (examState.sub === 'all') return true;
        if (examState.sub === 'kb') return !!(y.small.kb || y.big.kb);
        return matchBigSub(y.big, examState.sub);
      });

      html += `
        <div class="w-section-title">
          <h2>英语（一）2006–2026 历年大小作文总览（${yearsFiltered.length} 年）</h2>
          <p>每年同屏对照 Part A 小作文 + Part B 大作文</p>
        </div>
      `;

      if (yearsFiltered.length) {
        html += `<div class="w-list">` + yearsFiltered.map((y) => `
          <article class="y-card" id="yr-${y.year}">
            <header class="y-card-head">
              <div class="y-card-title">
                <span class="y-yr">${y.year} 年英语（一）</span>
                <span class="pill-tag">小：${esc(y.small.genre)}</span>
                <span class="pill-tag${y.big.isChart ? ' chart' : ''}">大：${esc(y.big.title)}</span>
              </div>
              <div class="y-card-actions">
                <a class="y-link" href="${esc(y.examUrl)}">前往 ${y.year} 真题整卷 ↗</a>
              </div>
            </header>
            <div class="y-pair">
              ${renderPartContent(y.small, 'small', false)}
              ${renderPartContent(y.big, 'big', false)}
            </div>
          </article>
        `).join('') + `</div>`;
      } else if (!adaptedFiltered.length) {
        html = `<div class="w-empty">没有找到匹配的真题，试试切换筛选条件或清空搜索关键词。</div>`;
      }
    } else if (examState.mode === 'charts') {
      const y1Charts = Y1_DATA.filter((y) => y.big.isChart).map((y) => y.big);
      const list = [...ADAPTED_DATA, ...y1Charts]
        .filter((item) => matchQuery(item, q) && matchBigSub(item, examState.sub));
      if (list.length) {
        html = `
          <div class="w-section-title" id="adapted-section">
            <h2>英语一图表 / 表格作文专题（${list.length} 篇）</h2>
            <p>含 2024–2026 英一全部图表/表格真题 + 3 篇近年英二图表按英一标准改编，全部附模板高亮范文</p>
          </div>
          <div class="w-list">${list.map((it) => renderStandaloneCard(it, 'big', it.isAdapted ? '' : `yr-${it.year}`)).join('')}</div>
        `;
      } else {
        html = `<div class="w-empty">没有符合当前条件的图表真题。</div>`;
      }
    } else if (examState.mode === 'big') {
      const adaptedList = ADAPTED_DATA.filter((a) => matchQuery(a, q) && matchBigSub(a, examState.sub));
      const y1List = Y1_DATA.map((y) => y.big).filter((b) => matchQuery(b, q) && matchBigSub(b, examState.sub));
      if (adaptedList.length) {
        html += `
          <div class="w-section-title" id="adapted-section">
            <h2>近年英语（二）图表改编 · 英一标准（${adaptedList.length} 篇）</h2>
            <p>动态折线图 + 静态柱状图，套用知识库模板编写并高亮模板句</p>
          </div>
          <div class="w-list">${adaptedList.map((a) => renderStandaloneCard(a, 'big')).join('')}</div>
        `;
      }
      if (y1List.length) {
        html += `
          <div class="w-section-title">
            <h2>英语（一）历年大作文（${y1List.length} 篇）</h2>
            <p>2006–2026 完整真题配图与双版范文</p>
          </div>
          <div class="w-list">${y1List.map((b) => renderStandaloneCard(b, 'big', `yr-${b.year}`)).join('')}</div>
        `;
      }
      if (!adaptedList.length && !y1List.length) {
        html = `<div class="w-empty">没有找到匹配的大作文真题。</div>`;
      }
    } else if (examState.mode === 'small') {
      const list = Y1_DATA.map((y) => y.small).filter((s) => matchQuery(s, q) && matchSmallSub(s, examState.sub));
      if (list.length) {
        html = `
          <div class="w-section-title">
            <h2>英语（一）2006–2026 历年小作文（${list.length} 篇）</h2>
            <p>仅收录英语一真题（含 13 篇知识库模板高亮拆解 + 全部 21 年常规参考范文）</p>
          </div>
          <div class="w-list">${list.map((s) => renderStandaloneCard(s, 'small', `yr-${s.year}`)).join('')}</div>
        `;
      } else {
        html = `<div class="w-empty">没有找到匹配的小作文真题。</div>`;
      }
    }

    root.innerHTML = html;
    bindExamEvents(root);
  }

  function bindExamEvents(root) {
    // 切换范文版本
    $$('[data-etab]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        examState.essayTab[btn.dataset.eid] = btn.dataset.etab;
        renderExams();
      });
    });
    // 自测揭示单篇范文
    $$('[data-reveal]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        examState.revealed.add(btn.dataset.reveal);
        renderExams();
      });
    });
    // 复制范文
    $$('[data-copy-essay]', root).forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copyText || '', '范文已复制'));
    });
    // 去模板工作台套写
    $$('[data-open-tpl]', root).forEach((btn) => {
      btn.addEventListener('click', () => openTemplateById(btn.dataset.openTpl));
    });
    // 打卡已练
    $$('[data-done-id]', root).forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.doneId;
        store.done[id] = cb.checked;
        saveStore();
        updateDoneCounter();
        const label = cb.closest('.done-check');
        if (label) {
          label.classList.toggle('is-done', cb.checked);
          const sp = $('span', label);
          if (sp) sp.textContent = cb.checked ? '已练 ✓' : '标记已练';
        }
      });
    });
    // 原题图放大
    $$('.fig-box img', root).forEach((img) => {
      img.addEventListener('click', () => {
        $('#lbImg').src = img.src;
        $('#lbImg').alt = img.alt;
        $('#lbCap').textContent = img.dataset.zoomCap || img.alt || '';
        $('#lightbox').hidden = false;
      });
    });
  }

  // 灯箱关闭
  $('#lightbox').addEventListener('click', () => { $('#lightbox').hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#lightbox').hidden) $('#lightbox').hidden = true;
  });

  // 顶部筛选绑定
  $$('#viewModes .w-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      examState.mode = btn.dataset.mode;
      examState.sub = 'all';
      $$('#viewModes .w-chip').forEach((b) => b.classList.toggle('on', b === btn));
      renderSubFilters();
      renderYearJump();
      renderExams();
    });
  });

  $('#examSearch').addEventListener('input', (e) => {
    examState.q = e.target.value;
    renderExams();
  });
  $('#toggleHl').addEventListener('change', (e) => {
    examState.showHl = e.target.checked;
    $('#examContent').classList.toggle('no-hl', !examState.showHl);
  });
  $('#toggleMask').addEventListener('change', (e) => {
    examState.maskMode = e.target.checked;
    examState.revealed.clear();
    renderExams();
  });

  // =========================================================================
  // Workspace 2：互动模板工作台（按第一段 / 第二段 / 第三段去重拼装）
  // =========================================================================
  const SEC_KEYS = ['p1', 'p2', 'p3'];

  const studio = {
    part: 'big',
    mode: 'compose', // 'compose' | 'library'
    libTab: 'p1',    // 'p1' | 'p2' | 'p3'
    picked: {
      p1: 'bp1-chart-dyn-multi-up',
      p2: 'bp2-phenom-3factors',
      p3: 'bp3-pos-chart'
    },
    swaps: {},    // swapId -> opt index
    slots: {},    // slotId -> string value
    showZh: false,
    showTplHl: false,
    focus: false,
    activeOutline: 'p1',
    history: [],
    future: []
  };

  function getPartData(part = studio.part) {
    return BLOCKS[part] || BLOCKS.big;
  }

  function getFlatItems(secKey, part = studio.part) {
    const sec = getPartData(part)?.sections?.[secKey];
    if (!sec) return [];
    const out = [];
    (sec.groups || []).forEach((g) => {
      (g.items || []).forEach((it) => out.push({ ...it, group: g.group }));
    });
    return out;
  }

  function getPickedItem(secKey, part = studio.part) {
    const list = getFlatItems(secKey, part);
    return list.find((it) => it.id === studio.picked[secKey]) || list[0];
  }

  function ensureValidPicks() {
    SEC_KEYS.forEach((k) => {
      const list = getFlatItems(k);
      if (list.length && !list.some((it) => it.id === studio.picked[k])) {
        studio.picked[k] = list[0].id;
      }
    });
  }

  function findMatchingPreset() {
    const presets = getPartData()?.presets || [];
    return presets.find((p) => p.p1 === studio.picked.p1 && p.p2 === studio.picked.p2 && p.p3 === studio.picked.p3) || null;
  }

  function snapshotState() {
    return JSON.stringify({
      picked: { ...studio.picked },
      swaps: { ...studio.swaps },
      slots: { ...studio.slots }
    });
  }
  function pushUndo() {
    studio.history.push(snapshotState());
    if (studio.history.length > 40) studio.history.shift();
    studio.future = [];
    updateUndoBtns();
  }
  function updateUndoBtns() {
    $('#btnUndo').disabled = studio.history.length === 0;
    $('#btnRedo').disabled = studio.future.length === 0;
  }

  function populateSectionSelect(selectEl, secKey) {
    const sec = getPartData()?.sections?.[secKey];
    if (!sec || !selectEl) return;
    selectEl.innerHTML = (sec.groups || []).map((g) => `
      <optgroup label="${esc(g.group)}">
        ${(g.items || []).map((it) => `<option value="${esc(it.id)}">${esc(it.name)}</option>`).join('')}
      </optgroup>
    `).join('');
    selectEl.value = studio.picked[secKey];
  }

  function populateStudioSelectors() {
    ensureValidPicks();
    $('#selPart').value = studio.part;
    const isBig = studio.part === 'big';
    const c1 = getFlatItems('p1').length;
    const c2 = getFlatItems('p2').length;
    const c3 = getFlatItems('p3').length;

    $('#lblP1').innerHTML = `<span class="p-badge p1">第一段</span> ${isBig ? '描图 / 图表' : '称呼 / 表头与目的'}（${c1}套）`;
    $('#lblP2').innerHTML = `<span class="p-badge p2">第二段</span> ${isBig ? '论证 / 原因 / 危害' : '核心功能正文'}（${c2}套）`;
    $('#lblP3').innerHTML = `<span class="p-badge p3">第三段</span> ${isBig ? '总结 / 措施 / 展望' : '结尾套话与落款'}（${c3}套）`;

    populateSectionSelect($('#selP1'), 'p1');
    populateSectionSelect($('#selP2'), 'p2');
    populateSectionSelect($('#selP3'), 'p3');

    const presets = getPartData()?.presets || [];
    const matched = findMatchingPreset();
    $('#selPreset').innerHTML =
      `<option value="__custom__">${matched ? '— 快捷切换其他真题预设 —' : '当前为自由混搭组合（可选预设）'}</option>` +
      presets.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    $('#selPreset').value = matched ? matched.id : '__custom__';
  }

  function composePlainText(usePlaceholder = true) {
    ensureValidPicks();
    return SEC_KEYS.map((secKey) => {
      const item = getPickedItem(secKey);
      if (!item) return '';
      return item.tokens.map((tok) => {
        if (tok.t === 'tpl' || tok.t === 'txt') return tok.v;
        if (tok.t === 'swap') {
          const idx = studio.swaps[tok.id] || 0;
          return tok.opts[idx % tok.opts.length];
        }
        if (tok.t === 'slot') {
          const val = (studio.slots[tok.id] || '').trim();
          return val || (usePlaceholder ? `【${tok.ph}】` : '');
        }
        return '';
      }).join('');
    }).join('\n\n');
  }

  function updateStudioWordCount() {
    const partData = getPartData();
    const text = composePlainText(true);
    const wc = countWords(text);
    const filledSlots = Object.values(studio.slots).filter((v) => v && v.trim()).length;
    $('#studioWc').textContent = `当前英文 ${wc} 词 · 目标 ${partData.targetWords}${filledSlots ? ` · 已填 ${filledSlots} 处` : ''}`;
  }

  function renderTokensInteractive(tokens) {
    return tokens.map((tok) => {
      if (tok.t === 'tpl') return `<span class="t-fixed">${esc(tok.v)}</span>`;
      if (tok.t === 'txt') return esc(tok.v);
      if (tok.t === 'swap') {
        const idx = (studio.swaps[tok.id] || 0) % tok.opts.length;
        return `<span class="t-swap" role="button" tabindex="0" data-swap-tok="${esc(tok.id)}" data-opts="${esc(JSON.stringify(tok.opts))}" title="点击切换表达：${esc(tok.opts.join(' / '))}">${esc(tok.opts[idx])}</span>`;
      }
      if (tok.t === 'slot') {
        const val = (studio.slots[tok.id] || '').trim();
        const filled = !!val;
        const display = filled ? val : `【${tok.ph}】`;
        return `<span class="t-slot${filled ? ' is-filled' : ''}" role="button" tabindex="0" data-slot-id="${esc(tok.id)}" data-slot-ph="${esc(tok.ph)}" data-slot-hint="${esc(tok.hint || '')}" title="${esc(tok.hint ? '点击填写 · ' + tok.hint : '点击填写内容')}">${esc(display)}<span class="slot-ico" aria-hidden="true">✎</span></span>`;
      }
      return '';
    }).join('');
  }

  function renderTokensPreview(tokens) {
    return tokens.map((tok) => {
      if (tok.t === 'tpl') return `<span class="t-fixed">${esc(tok.v)}</span>`;
      if (tok.t === 'txt') return esc(tok.v);
      if (tok.t === 'swap') return `<span class="t-swap-ro" title="可替换：${esc(tok.opts.join(' / '))}">${esc(tok.opts[0])}</span>`;
      if (tok.t === 'slot') return `<span class="t-slot-ro">【${esc(tok.ph)}】</span>`;
      return '';
    }).join('');
  }

  function renderStudio() {
    populateStudioSelectors();
    const partData = getPartData();
    const matched = findMatchingPreset();

    const p1Count = getFlatItems('p1').length;
    const p2Count = getFlatItems('p2').length;
    const p3Count = getFlatItems('p3').length;

    $('#studioTitle').textContent =
      studio.mode === 'library'
        ? `${partData.label.split('（')[0]} · 按段去重库（P1 ${p1Count} / P2 ${p2Count} / P3 ${p3Count}）`
        : `${partData.label.split('（')[0]} · ${matched ? matched.name.split('（')[0] : '三段自由拼装'}`;
    $('#studioDesc').textContent = partData.desc;
    $('#studioCard').classList.toggle('show-tpl-hl', studio.showTplHl);
    $('#studioGrid').classList.toggle('is-focus', studio.focus);
    $('#btnFillDemo').title = matched?.demoLabel || '一键填入各段匹配示例';

    // 视图切换按钮态
    $$('#studioModeSeg .sm-btn').forEach((b) => {
      const on = b.dataset.smode === studio.mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    // 左侧结构大纲
    const outlineEl = $('#outlineList');
    const secLabels = { p1: '01 · 第一段', p2: '02 · 第二段', p3: '03 · 第三段' };
    outlineEl.innerHTML = SEC_KEYS.map((k) => {
      const item = getPickedItem(k);
      const isActive = studio.mode === 'library' ? studio.libTab === k : studio.activeOutline === k;
      return `<button type="button" class="outline-item${isActive ? ' on' : ''}" data-outline="${k}" title="${esc(item?.name || '')}">${secLabels[k]} · ${esc((item?.name || '').split('（')[0])}</button>`;
    }).join('');
    $$('[data-outline]', outlineEl).forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.outline;
        if (studio.mode === 'library') {
          studio.libTab = k;
          renderStudio();
          return;
        }
        studio.activeOutline = k;
        $$('.outline-item', outlineEl).forEach((x) => x.classList.toggle('on', x === b));
        const target = document.getElementById(`tpl-sec-${k}`);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.classList.add('is-pulse');
          setTimeout(() => target.classList.remove('is-pulse'), 650);
        }
      });
    });

    const secRoot = $('#studioSections');
    if (studio.mode === 'library') {
      renderParagraphLibrary(secRoot);
    } else {
      renderComposeSections(secRoot);
    }

    updateStudioWordCount();
    renderDraftsDrawer();
  }

  function renderComposeSections(secRoot) {
    const partData = getPartData();
    secRoot.innerHTML = SEC_KEYS.map((k) => {
      const secMeta = partData.sections[k];
      const list = getFlatItems(k);
      const item = getPickedItem(k);
      const curIdx = Math.max(0, list.findIndex((it) => it.id === item.id));
      const zhHtml = studio.showZh && item.zh
        ? `<div class="tpl-zh"><strong>结构与思路：</strong>${esc(item.zh)}${item.when ? `<br><strong>适用场景：</strong>${esc(item.when)}` : ''}</div>`
        : '';

      return `
        <div class="tpl-sec" id="tpl-sec-${k}">
          <div class="tpl-sec-head">
            <div class="tpl-sec-label">
              <span class="p-badge ${k}">${esc(secMeta.short)}</span>
              <span>${esc(item.name)}</span>
              ${item.tag ? `<span class="tpl-alt-tag">${esc(item.tag)}</span>` : ''}
            </div>
            <div class="sec-quick-ctrl">
              <button type="button" class="sec-step-btn" data-step-sec="${k}" data-dir="-1" title="切换上一套${secMeta.short}句型">‹</button>
              <button type="button" class="swap-sec-btn" data-step-sec="${k}" data-dir="1" title="切换下一套${secMeta.short}句型">⇄ 换句型 (${curIdx + 1}/${list.length})</button>
              <button type="button" class="sec-browse-btn" data-open-lib="${k}" title="展开查看全部 ${list.length} 套不重复的${secMeta.short}">全部 ${list.length} 套 ↗</button>
            </div>
          </div>
          <div class="tpl-prose">${renderTokensInteractive(item.tokens)}</div>
          ${zhHtml}
        </div>
      `;
    }).join('');

    bindStudioTokens(secRoot);
  }

  function renderParagraphLibrary(secRoot) {
    const partData = getPartData();
    const activeKey = studio.libTab || 'p1';
    const secMeta = partData.sections[activeKey];
    const tabsHtml = SEC_KEYS.map((k) => {
      const cnt = getFlatItems(k).length;
      const meta = partData.sections[k];
      return `<button type="button" class="pbank-tab${activeKey === k ? ' on' : ''}" data-lib-tab="${k}">${esc(meta.short)} <span class="pb-cnt">${cnt} 套</span></button>`;
    }).join('');

    const groupsHtml = (secMeta.groups || []).map((g) => `
      <div class="pbank-group">
        <div class="pbank-group-title">
          <span>${esc(g.group)}</span>
        </div>
        <div class="pbank-list">
          ${(g.items || []).map((it) => {
            const picked = studio.picked[activeKey] === it.id;
            return `
              <div class="pbank-card${picked ? ' is-picked' : ''}">
                <div class="pbank-card-head">
                  <div class="pbank-card-title">
                    <span>${esc(it.name)}</span>
                    ${it.tag ? `<span class="tpl-alt-tag">${esc(it.tag)}</span>` : ''}
                  </div>
                  <button type="button" class="pbank-use-btn" data-pick-sec="${activeKey}" data-pick-id="${esc(it.id)}">
                    ${picked ? '✓ 已选入拼装' : '选用此段 →'}
                  </button>
                </div>
                ${it.when ? `<p class="pbank-when">${esc(it.when)}</p>` : ''}
                <div class="pbank-prose">${renderTokensPreview(it.tokens)}</div>
                ${studio.showZh && it.zh ? `<div class="tpl-zh"><strong>结构与思路：</strong>${esc(it.zh)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');

    secRoot.innerHTML = `
      <div class="pbank-wrap">
        <div class="pbank-tabs" role="tablist">${tabsHtml}</div>
        <div class="pbank-role"><strong>${esc(secMeta.title)}</strong> · ${esc(secMeta.role)}</div>
        ${groupsHtml}
      </div>
    `;

    $$('[data-lib-tab]', secRoot).forEach((btn) => {
      btn.addEventListener('click', () => {
        studio.libTab = btn.dataset.libTab;
        renderStudio();
      });
    });
    $$('[data-pick-id]', secRoot).forEach((btn) => {
      btn.addEventListener('click', () => {
        const secKey = btn.dataset.pickSec;
        const itemId = btn.dataset.pickId;
        pushUndo();
        studio.picked[secKey] = itemId;
        studio.mode = 'compose';
        studio.activeOutline = secKey;
        renderStudio();
        const target = document.getElementById(`tpl-sec-${secKey}`);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.classList.add('is-pulse');
          setTimeout(() => target.classList.remove('is-pulse'), 650);
        }
        showToast(`已选用该${partData.sections[secKey].short}模板`);
      });
    });
  }

  function activateSlotEdit(pillEl) {
    const slotId = pillEl.dataset.slotId;
    const ph = pillEl.dataset.slotPh || '';
    const hint = pillEl.dataset.slotHint || '';
    const curVal = studio.slots[slotId] || '';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 't-slot-input';
    input.value = curVal;
    input.placeholder = hint || ph;
    const resize = () => {
      const len = Math.max((input.value || input.placeholder || '').length, 10);
      input.style.width = Math.min(Math.max(len * 9.5 + 26, 130), 540) + 'px';
    };
    resize();
    input.addEventListener('input', resize);

    let committed = false;
    const commit = (jumpNext = false) => {
      if (committed) return;
      committed = true;
      const nextVal = input.value.trim();
      if (nextVal !== curVal) {
        pushUndo();
        studio.slots[slotId] = nextVal;
      }
      renderStudio();
      if (jumpNext) {
        const allSlots = $$('#studioSections .t-slot');
        const idx = allSlots.findIndex((el) => el.dataset.slotId === slotId);
        if (idx >= 0 && allSlots[idx + 1]) {
          activateSlotEdit(allSlots[idx + 1]);
        }
      }
    };

    input.addEventListener('blur', () => commit(false));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        commit(true);
      } else if (e.key === 'Escape') {
        committed = true;
        renderStudio();
      }
    });

    pillEl.replaceWith(input);
    input.focus();
    input.select();
  }

  function bindStudioTokens(secRoot) {
    // 切换单段上/下一套句型
    $$('[data-step-sec]', secRoot).forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.stepSec;
        const dir = Number(btn.dataset.dir) || 1;
        const list = getFlatItems(k);
        if (!list.length) return;
        pushUndo();
        const curIdx = Math.max(0, list.findIndex((it) => it.id === studio.picked[k]));
        const nextIdx = (curIdx + dir + list.length) % list.length;
        studio.picked[k] = list[nextIdx].id;
        renderStudio();
      });
    });
    // 跳转到按段去重库对应分段
    $$('[data-open-lib]', secRoot).forEach((btn) => {
      btn.addEventListener('click', () => {
        studio.mode = 'library';
        studio.libTab = btn.dataset.openLib;
        renderStudio();
      });
    });
    // 点击虚线词循环切换
    $$('[data-swap-tok]', secRoot).forEach((el) => {
      const doSwap = () => {
        pushUndo();
        const tid = el.dataset.swapTok;
        const opts = JSON.parse(el.dataset.opts || '[]');
        studio.swaps[tid] = ((studio.swaps[tid] || 0) + 1) % Math.max(opts.length, 1);
        renderStudio();
      };
      el.addEventListener('click', doSwap);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doSwap(); }
      });
    });
    // 点击槽位胶囊内联编辑
    $$('.t-slot', secRoot).forEach((pill) => {
      pill.addEventListener('click', () => activateSlotEdit(pill));
      pill.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateSlotEdit(pill); }
      });
    });
  }

  function applyPreset(partKey, preset, clearSlots = true) {
    if (!preset) return;
    studio.part = partKey;
    studio.picked = { p1: preset.p1, p2: preset.p2, p3: preset.p3 };
    studio.swaps = { ...(preset.swaps || {}) };
    if (clearSlots) studio.slots = {};
    studio.history = [];
    studio.future = [];
    updateUndoBtns();
  }

  function findPresetAcrossParts(presetId) {
    for (const partKey of ['big', 'small']) {
      const found = (BLOCKS[partKey]?.presets || []).find((p) => p.id === presetId);
      if (found) return { partKey, preset: found };
    }
    return null;
  }

  function openTemplateById(tplId) {
    const hit = findPresetAcrossParts(tplId);
    if (hit) {
      applyPreset(hit.partKey, hit.preset, true);
      studio.mode = 'compose';
    }
    switchWorkspace('templates');
    renderStudio();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 视图切换：三段拼装 / 按段去重库
  $$('#studioModeSeg .sm-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      studio.mode = btn.dataset.smode;
      renderStudio();
    });
  });

  // 下拉选择联动
  $('#selPart').addEventListener('change', (e) => {
    studio.part = e.target.value;
    const firstPreset = getPartData(studio.part)?.presets?.[0];
    if (firstPreset) {
      applyPreset(studio.part, firstPreset, true);
    } else {
      studio.picked = {};
      ensureValidPicks();
      studio.swaps = {};
      studio.slots = {};
      studio.history = [];
      studio.future = [];
      updateUndoBtns();
    }
    renderStudio();
  });

  SEC_KEYS.forEach((k) => {
    const sel = $(`#sel${k.toUpperCase()}`);
    if (!sel) return;
    sel.addEventListener('change', (e) => {
      pushUndo();
      studio.picked[k] = e.target.value;
      studio.activeOutline = k;
      if (studio.mode === 'library') studio.libTab = k;
      renderStudio();
    });
  });

  $('#selPreset').addEventListener('change', (e) => {
    const val = e.target.value;
    if (val === '__custom__') return;
    const preset = (getPartData()?.presets || []).find((p) => p.id === val);
    if (!preset) return;
    pushUndo();
    studio.picked = { p1: preset.p1, p2: preset.p2, p3: preset.p3 };
    studio.swaps = { ...(preset.swaps || {}) };
    studio.mode = 'compose';
    renderStudio();
    showToast(`已切换预设：${preset.name.split('（')[0]}`);
  });

  // 工具栏按钮
  $('#btnFillDemo').addEventListener('click', () => {
    const matched = findMatchingPreset();
    pushUndo();
    if (matched && matched.demo) {
      studio.slots = { ...matched.demo };
      if (matched.swaps) studio.swaps = { ...studio.swaps, ...matched.swaps };
      studio.mode = 'compose';
      renderStudio();
      showToast(`已${matched.demoLabel || '填入真题示例'}`);
      return;
    }
    // 自由混搭组合：分别合并三段各自的示例值，确保每个槽位都有示例
    const merged = {};
    SEC_KEYS.forEach((k) => {
      const it = getPickedItem(k);
      if (it && it.demo) Object.assign(merged, it.demo);
    });
    studio.slots = merged;
    studio.mode = 'compose';
    renderStudio();
    showToast('已为当前自由组合填入各段示例');
  });

  $('#btnClearSlots').addEventListener('click', () => {
    pushUndo();
    studio.slots = {};
    renderStudio();
    showToast('已清空全部槽位');
  });

  $('#btnUndo').addEventListener('click', () => {
    if (!studio.history.length) return;
    studio.future.push(snapshotState());
    const prev = JSON.parse(studio.history.pop());
    studio.picked = prev.picked;
    studio.swaps = prev.swaps;
    studio.slots = prev.slots;
    updateUndoBtns();
    renderStudio();
  });

  $('#btnRedo').addEventListener('click', () => {
    if (!studio.future.length) return;
    studio.history.push(snapshotState());
    const next = JSON.parse(studio.future.pop());
    studio.picked = next.picked;
    studio.swaps = next.swaps;
    studio.slots = next.slots;
    updateUndoBtns();
    renderStudio();
  });

  $('#btnCopyTpl').addEventListener('click', () => {
    copyText(composePlainText(true), '已复制当前三段拼装全文');
  });

  $('#btnExportTxt').addEventListener('click', () => {
    const matched = findMatchingPreset();
    const slug = matched ? matched.id : `${studio.part}-custom`;
    const txt = composePlainText(true);
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('已导出 .txt 文本');
  });

  $('#btnFocusMode').addEventListener('click', () => {
    studio.focus = !studio.focus;
    $('#studioGrid').classList.toggle('is-focus', studio.focus);
  });

  $('#toggleZh').addEventListener('change', (e) => {
    studio.showZh = e.target.checked;
    renderStudio();
  });
  $('#toggleTplHl').addEventListener('change', (e) => {
    studio.showTplHl = e.target.checked;
    $('#studioCard').classList.toggle('show-tpl-hl', studio.showTplHl);
  });

  // 草稿保存与载入（兼容旧版 tplId/varId 草稿）
  function renderDraftsDrawer() {
    $('#draftCnt').textContent = String(store.drafts.length);
    const drawer = $('#draftsDrawer');
    if (!store.drafts.length) {
      drawer.innerHTML = `<div style="font-size:12px;color:var(--muted);text-align:center;padding:6px 0;">暂无已保存草稿</div>`;
      return;
    }
    drawer.innerHTML = store.drafts.map((d, idx) => `
      <div class="draft-row">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(d.name)}">${esc(d.name)}</span>
        <span>
          <button type="button" data-load-draft="${idx}">载入</button>
          <button type="button" class="del-btn" data-del-draft="${idx}" title="删除">✕</button>
        </span>
      </div>
    `).join('');
    $$('[data-load-draft]', drawer).forEach((b) => {
      b.addEventListener('click', () => {
        const d = store.drafts[Number(b.dataset.loadDraft)];
        if (!d) return;
        studio.part = d.part === 'small' ? 'small' : 'big';
        if (d.picked && d.picked.p1 && d.picked.p2 && d.picked.p3) {
          studio.picked = { ...d.picked };
        } else if (d.tplId) {
          const hit = findPresetAcrossParts(d.tplId);
          if (hit) studio.picked = { p1: hit.preset.p1, p2: hit.preset.p2, p3: hit.preset.p3 };
          else ensureValidPicks();
        } else {
          ensureValidPicks();
        }
        studio.swaps = { ...(d.swaps || {}) };
        studio.slots = { ...(d.slots || {}) };
        studio.mode = 'compose';
        studio.history = [];
        studio.future = [];
        updateUndoBtns();
        renderStudio();
        showToast(`已载入草稿：${d.name}`);
      });
    });
    $$('[data-del-draft]', drawer).forEach((b) => {
      b.addEventListener('click', () => {
        store.drafts.splice(Number(b.dataset.delDraft), 1);
        saveStore();
        renderDraftsDrawer();
      });
    });
  }

  $('#btnSaveDraft').addEventListener('click', () => {
    const matched = findMatchingPreset();
    const partLabel = studio.part === 'big' ? '大作文' : '小作文';
    const now = new Date();
    const ts = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const name = `${matched ? matched.name.split('（')[0] : partLabel + '自由拼装'} · ${ts}`;
    store.drafts.unshift({
      name,
      part: studio.part,
      picked: { ...studio.picked },
      swaps: { ...studio.swaps },
      slots: { ...studio.slots }
    });
    if (store.drafts.length > 20) store.drafts.pop();
    saveStore();
    renderDraftsDrawer();
    showToast('已保存到本地草稿');
  });

  $('#btnToggleDrafts').addEventListener('click', () => {
    const d = $('#draftsDrawer');
    d.hidden = !d.hidden;
  });

  // ---------------- 底部知识库速查 ----------------
  function renderCorpus(tabKey) {
    const body = $('#corpusBody');
    if (tabKey === 'connectors') {
      body.innerHTML = `<table class="corpus-tbl"><tbody>${(CORPUS.connectors || []).map((row) => `
        <tr><th>${esc(row.rel)}</th><td>${row.items.map((it) => `<span class="hl-link" style="margin:2px 4px 2px 0;display:inline-block;cursor:pointer;" data-copy-snip="${esc(it)}" title="点击复制">${esc(it)}</span>`).join('')}</td></tr>
      `).join('')}</tbody></table>`;
    } else if (tabKey === 'chartVocab') {
      body.innerHTML = `<table class="corpus-tbl"><tbody>${(CORPUS.chartVocab || []).map((row) => `
        <tr><th>${esc(row.cat)}</th><td>${esc(row.words)}</td></tr>
      `).join('')}</tbody></table>`;
    } else if (tabKey === 'angles') {
      body.innerHTML = (CORPUS.angles || []).map((a) => `
        <div class="angle-item" style="cursor:pointer;" data-copy-snip="${esc(a.en)}" title="点击复制金句">
          <strong>${esc(a.name)}</strong>
          <div>${esc(a.en)}</div>
          <span class="azh">${esc(a.zh)}</span>
        </div>
      `).join('');
    } else {
      body.innerHTML = `<ol class="pitfall-list">${(CORPUS.pitfalls || []).map((p) => `<li>${esc(p)}</li>`).join('')}</ol>`;
    }
    $$('[data-copy-snip]', body).forEach((el) => {
      el.addEventListener('click', () => copyText(el.dataset.copySnip, '已复制表达'));
    });
  }

  $$('#corpusTabs .w-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#corpusTabs .w-chip').forEach((b) => b.classList.toggle('on', b === btn));
      renderCorpus(btn.dataset.corpus);
    });
  });

  // ---------------- 初始化 ----------------
  updateDoneCounter();
  renderSubFilters();
  renderYearJump();
  renderExams();
  renderStudio();
  renderCorpus('connectors');

  function applyHashRoute() {
    if (location.hash === '#templates') {
      switchWorkspace('templates', false);
    } else if (location.hash === '#charts') {
      switchWorkspace('exams', false);
      examState.mode = 'charts';
      $$('#viewModes .w-chip').forEach((b) => b.classList.toggle('on', b.dataset.mode === 'charts'));
      renderSubFilters();
      renderYearJump();
      renderExams();
    } else if (location.hash === '' || location.hash === '#exams') {
      switchWorkspace('exams', false);
    }
  }
  applyHashRoute();
  window.addEventListener('hashchange', applyHashRoute);

  // 工作台撤销/重做快捷键（在文本输入框内让位给浏览器原生撤销）
  document.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'z') return;
    const t = e.target;
    const tag = (t && t.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
    const tplPane = $('#wsTemplates');
    if (!tplPane || tplPane.hidden) return;
    e.preventDefault();
    if (e.shiftKey) $('#btnRedo').click();
    else $('#btnUndo').click();
  });
})();
