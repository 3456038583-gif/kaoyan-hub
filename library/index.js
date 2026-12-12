/* 知识库首页：搜索（懒加载 search.json）+ 类型筛选 */
(function () {
  const input = document.getElementById('q');
  const results = document.getElementById('results');
  const browse = document.getElementById('browse');
  const chipsBox = document.getElementById('chips');
  if (!input || !results || !browse) return;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let index = null;
  let loading = null;
  let activeType = '';

  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch('/library/search.json?v=20261212c')
        .then(r => r.json())
        .then(d => { index = d; return d; })
        .catch(() => { index = []; return index; });
    }
    return loading;
  }

  /* 类型筛选按钮：从页面上的笔记行里收集 */
  const types = new Map();
  document.querySelectorAll('#browse [data-type]').forEach(el => {
    const t = el.getAttribute('data-type');
    if (t) types.set(t, (types.get(t) || 0) + 1);
  });
  if (types.size > 1) {
    const entries = [...types.entries()].sort((a, b) => b[1] - a[1]);
    chipsBox.innerHTML = `<button type="button" data-type="" class="on">全部</button>` +
      entries.map(([t, n]) => `<button type="button" data-type="${esc(t)}">${esc(t)} ${n}</button>`).join('');
    chipsBox.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      activeType = b.dataset.type || '';
      chipsBox.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      run();
    });
  } else {
    chipsBox.innerHTML = '';
  }

  function highlight(text, terms) {
    const uniq = [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
    if (!uniq.length) return esc(text);
    const re = new RegExp(uniq.map(escRe).join('|'), 'gi');
    const raw = String(text);
    let out = '', last = 0, m;
    while ((m = re.exec(raw)) !== null) {
      if (m.index > last) out += esc(raw.slice(last, m.index));
      out += `<mark>${esc(m[0])}</mark>`;
      last = m.index + m[0].length;
    }
    if (last < raw.length) out += esc(raw.slice(last));
    return out;
  }

  function currentScope() {
    const tab = document.querySelector('.lib-tab.on[data-scope]');
    return (tab && tab.getAttribute('data-scope')) || 'all';
  }
  function matchScope(it, scope) {
    if (!scope || scope === 'all') return true;
    let u = '';
    try { u = decodeURIComponent(it.u || ''); } catch (e) { u = String(it.u || ''); }
    const g = String(it.g || '');
    if (scope === 'math') return u.indexOf('/library/数') === 0 || /^(高数|线代|概率|数一|数二|数三)/.test(g);
    if (scope === 'english') return u.indexOf('/library/英') === 0 || /英一|作文/.test(g);
    if (scope === 'politics') return u.indexOf('/library/政') === 0 || /政治/.test(g);
    return true;
  }

  function run() {
    const q = input.value.trim();
    const scope = currentScope();
    if (!q && !activeType) {
      results.hidden = true;
      results.innerHTML = '';
      browse.hidden = false;
      return;
    }
    load().then(list => {
      const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      const scored = [];
      for (const it of list) {
        if (!matchScope(it, scope)) continue;
        if (activeType && it.y !== activeType) continue;
        const title = it.t.toLowerCase();
        const hay = `${it.t} ${it.k} ${it.a} ${it.h} ${it.g} ${it.x}`.toLowerCase();
        let ok = true;
        let score = 0;
        for (const term of terms) {
          if (!hay.includes(term)) { ok = false; break; }
          if (title.includes(term)) score += 100;
          if ((it.k || '').toLowerCase().includes(term)) score += 20;
        }
        if (!ok) continue;
        if (!terms.length) score = 1;
        scored.push({ it, score });
      }
      scored.sort((a, b) => b.score - a.score || a.it.t.localeCompare(b.it.t, 'zh-CN'));
      browse.hidden = true;
      results.hidden = false;
      if (!scored.length) {
        results.innerHTML = `<p class="result-empty">没有找到匹配的笔记。</p>`;
        return;
      }
      const limit = 80;
      results.innerHTML = `<p class="result-empty">共 ${scored.length} 条${scored.length > limit ? `，显示前 ${limit} 条` : ''}</p>` +
        scored.slice(0, limit).map(({ it }) =>
          `<a class="result" href="${esc(it.u)}">
             <span class="r-title">${highlight(it.t, terms)}</span>
             <span class="badge">${esc(it.y || '')}</span>
             <span class="r-path">${esc(it.g || '')}</span>
           </a>`).join('');
    });
  }

  let timer = 0;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(run, 120);
  });
  input.addEventListener('focus', load);

  document.querySelectorAll('.lib-tab[data-scope]').forEach(tab => {
    tab.addEventListener('click', () => {
      if (input.value.trim() || activeType) setTimeout(run, 0);
    });
  });

  document.addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const ae = document.activeElement;
    const typing = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable);
    if (e.key === '/' && !typing) {
      e.preventDefault();
      input.focus();
    } else if (e.key === 'Escape' && ae === input) {
      input.value = '';
      run();
      input.blur();
    }
  });
})();
