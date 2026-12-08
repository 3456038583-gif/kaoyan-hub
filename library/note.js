/* 知识库阅读页：侧边目录（nav.json）、本篇目录、移动端抽屉 */
(function () {
  const decode = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const current = decode(location.pathname)
    .replace(/^\/library\//, '')
    .replace(/\.html$/, '')
    .replace(/\/$/, '');

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isUnder = (node, path) => path === node.p || path.startsWith(node.p + '/');

  function renderNode(node, depth) {
    let html = '<ul>';
    for (const d of node.d || []) {
      const open = isUnder(d, current) ? ' open' : '';
      html += `<li class="side-group"><details${open}><summary>${esc(d.n)}</summary>${renderNode(d, depth + 1)}</details></li>`;
    }
    for (const f of node.f || []) {
      const on = f.p === current ? ' on' : '';
      html += `<li><a class="leaf${on}" href="${esc(f.u)}">${esc(f.t)}</a></li>`;
    }
    return html + '</ul>';
  }

  const side = document.getElementById('libSide');
  const treeEl = document.getElementById('sideTree');
  if (treeEl) {
    fetch('/library/nav.json?v=20261203k')
      .then(r => r.json())
      .then(tree => { treeEl.innerHTML = renderNode(tree, 0); })
      .catch(() => {});
  }

  const toggle = document.getElementById('sideToggle');
  if (toggle && side) {
    let backdrop = null;
    const close = () => {
      side.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      if (backdrop) { backdrop.remove(); backdrop = null; }
    };
    toggle.addEventListener('click', () => {
      const open = side.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      if (open && !backdrop) {
        backdrop = document.createElement('div');
        backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.25);z-index:20';
        backdrop.addEventListener('click', close);
        document.body.appendChild(backdrop);
      } else if (!open) {
        close();
      }
    });
    side.addEventListener('click', e => {
      if (e.target.closest('a')) close();
    });
  }

  /* 本篇目录 */
  const prose = document.getElementById('prose');
  const toc = document.getElementById('toc');
  const layout = document.querySelector('.lib-layout');
  const tocAside = toc ? toc.closest('.note-toc') : null;
  let hasToc = false;
  if (prose && toc) {
    const heads = [...prose.querySelectorAll('h2[id], h3[id]')];
    if (!heads.length) {
      /* 整篇没有小节标题时把右栏整个收掉，比留一个「—」干净 */
      if (tocAside) tocAside.style.display = 'none';
      if (layout) layout.classList.add('no-toc');
    } else {
      hasToc = true;
      toc.innerHTML = heads.map(h =>
        `<a class="${h.tagName === 'H3' ? 'h3' : 'h2'}" href="#${encodeURIComponent(decodeURIComponent(h.id))}">${esc(h.textContent.trim())}</a>`
      ).join('');
      const links = [...toc.querySelectorAll('a')];
      const map = new Map();
      links.forEach((a, i) => {
        const id = decodeURIComponent(a.getAttribute('href').slice(1));
        map.set(heads[i].id, a);
      });
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => {
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            links.forEach(a => a.classList.remove('on'));
            const a = map.get(en.target.id);
            if (a) a.classList.add('on');
          }
        }, { rootMargin: '-10% 0px -75% 0px' });
        heads.forEach(h => io.observe(h));
      }
    }
  }

  /* 左右边栏拖拽调节宽度（持久化到 localStorage，双击恢复默认） */
  if (layout && side) {
    const STORE_KEY = 'kaoyan.lib.widths.v1';
    const DEF_SIDE = 270;
    const DEF_TOC = 250;
    const MIN_PANE = 170;
    const MAX_PANE = 480;
    const MIN_MAIN = 420;

    let widths = { side: DEF_SIDE, toc: DEF_TOC };
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        if (Number.isFinite(saved.side)) widths.side = Math.min(MAX_PANE, Math.max(MIN_PANE, saved.side));
        if (Number.isFinite(saved.toc)) widths.toc = Math.min(MAX_PANE, Math.max(MIN_PANE, saved.toc));
      }
    } catch (e) {}

    const applyWidths = () => {
      layout.style.setProperty('--side-w', Math.round(widths.side) + 'px');
      layout.style.setProperty('--toc-w', Math.round(widths.toc) + 'px');
    };
    const saveWidths = () => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(widths)); } catch (e) {}
    };
    applyWidths();

    const makeResizer = (pane, label) => {
      const el = document.createElement('div');
      el.className = 'lib-resizer';
      el.dataset.pane = pane;
      el.setAttribute('role', 'separator');
      el.setAttribute('aria-orientation', 'vertical');
      el.setAttribute('aria-label', label);
      el.setAttribute('title', '左右拖动调节宽度，双击恢复默认');
      return el;
    };

    const mainEl = layout.querySelector('.note-main');
    if (mainEl) {
      const leftResizer = makeResizer('side', '拖动调节左侧目录宽度');
      side.insertAdjacentElement('afterend', leftResizer);

      let rightResizer = null;
      if (hasToc && tocAside) {
        rightResizer = makeResizer('toc', '拖动调节右侧本篇目录宽度');
        mainEl.insertAdjacentElement('afterend', rightResizer);
      }
      layout.classList.add('has-resizers');

      const attachDrag = (resizer, pane) => {
        resizer.addEventListener('dblclick', () => {
          widths[pane] = pane === 'side' ? DEF_SIDE : DEF_TOC;
          applyWidths();
          saveWidths();
        });
        resizer.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          e.preventDefault();
          const startX = e.clientX;
          const startW = widths[pane];
          const rect = layout.getBoundingClientRect();
          const otherW = pane === 'side'
            ? (hasToc && window.innerWidth > 1120 ? widths.toc : 0)
            : widths.side;
          const maxAvail = Math.max(MIN_PANE, Math.min(MAX_PANE, rect.width - otherW - MIN_MAIN - 60));

          resizer.classList.add('dragging');
          document.body.classList.add('lib-resizing');
          try { resizer.setPointerCapture(e.pointerId); } catch (err) {}

          const onMove = ev => {
            const dx = ev.clientX - startX;
            const next = pane === 'side' ? startW + dx : startW - dx;
            widths[pane] = Math.min(maxAvail, Math.max(MIN_PANE, next));
            applyWidths();
          };
          const onUp = () => {
            resizer.classList.remove('dragging');
            document.body.classList.remove('lib-resizing');
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            saveWidths();
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        });
      };

      attachDrag(leftResizer, 'side');
      if (rightResizer) attachDrag(rightResizer, 'toc');
    }
  }

  /* 正文图片点击放大（Lightbox） */
  if (prose) {
    const imgs = [...prose.querySelectorAll('img')];
    if (imgs.length) {
      imgs.forEach(img => {
        img.classList.add('zoomable');
        if (!img.getAttribute('title')) img.setAttribute('title', '点击放大查看');
      });

      let lb = null;
      let lbImg = null;
      let lbCap = null;
      let lbZoomBtn = null;
      let lastFocus = null;

      function ensureLightbox() {
        if (lb) return;
        lb = document.createElement('div');
        lb.className = 'img-lightbox';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        lb.setAttribute('aria-label', '图片放大预览');
        lb.hidden = true;
        lb.innerHTML =
          '<div class="lb-bar">' +
            '<span class="lb-hint">点击图片可切换原图大小 · 点击空白或按 Esc 关闭</span>' +
            '<div class="lb-actions">' +
              '<button type="button" class="lb-btn" data-act="zoom">放大原图</button>' +
              '<button type="button" class="lb-btn lb-close" data-act="close" aria-label="关闭预览">×</button>' +
            '</div>' +
          '</div>' +
          '<div class="lb-stage">' +
            '<div class="lb-frame"><img alt=""></div>' +
          '</div>' +
          '<div class="lb-cap"></div>';
        document.body.appendChild(lb);
        lbImg = lb.querySelector('.lb-frame img');
        lbCap = lb.querySelector('.lb-cap');
        lbZoomBtn = lb.querySelector('[data-act="zoom"]');

        const toggleZoom = () => {
          const on = lb.classList.toggle('is-zoomed');
          lbZoomBtn.textContent = on ? '适应屏幕' : '放大原图';
        };
        const closeLb = () => {
          if (!lb || lb.hidden) return;
          lb.hidden = true;
          lb.classList.remove('is-zoomed');
          lbZoomBtn.textContent = '放大原图';
          document.body.classList.remove('lb-open');
          if (lastFocus && typeof lastFocus.focus === 'function') {
            try { lastFocus.focus(); } catch (e) {}
          }
        };

        lb.addEventListener('click', e => {
          const btn = e.target.closest('button[data-act]');
          if (btn) {
            if (btn.dataset.act === 'close') closeLb();
            else if (btn.dataset.act === 'zoom') toggleZoom();
            return;
          }
          if (e.target === lbImg) {
            toggleZoom();
            return;
          }
          if (!e.target.closest('.lb-frame') && !e.target.closest('.lb-bar')) {
            closeLb();
          }
        });
        document.addEventListener('keydown', e => {
          if (e.key === 'Escape' && lb && !lb.hidden) {
            e.preventDefault();
            closeLb();
          }
        });
      }

      prose.addEventListener('click', e => {
        const img = e.target.closest('img.zoomable');
        if (!img || !prose.contains(img)) return;
        if (img.closest('a')) return;
        e.preventDefault();
        ensureLightbox();
        lastFocus = document.activeElement;
        lbImg.src = img.currentSrc || img.src;
        lbImg.alt = img.alt || '';
        const fig = img.closest('figure');
        const figcap = fig ? fig.querySelector('figcaption') : null;
        const capText = figcap ? figcap.textContent.trim() : (img.alt || '').trim();
        lbCap.textContent = capText;
        lbCap.hidden = !capText;
        lb.classList.remove('is-zoomed');
        lbZoomBtn.textContent = '放大原图';
        lb.hidden = false;
        document.body.classList.add('lb-open');
      });
    }
  }

  /* 空白自测卷在线练笔框（实时英文词数 + localStorage 自动保存） */
  if (prose) {
    const pads = [...prose.querySelectorAll('.blank-pad[data-pad]')];
    if (pads.length) {
      const PAD_KEY = 'kaoyan.essay.blank.v1';
      let store = {};
      try {
        const raw = JSON.parse(localStorage.getItem(PAD_KEY) || '{}');
        if (raw && typeof raw === 'object') store = raw;
      } catch (e) {}
      const saveStore = () => {
        try { localStorage.setItem(PAD_KEY, JSON.stringify(store)); } catch (e) {}
      };
      const countWords = s => {
        const m = String(s || '').trim().match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
        return m ? m.length : 0;
      };

      pads.forEach(box => {
        const id = box.dataset.pad;
        const minW = Number(box.dataset.min) || 100;
        const maxW = Number(box.dataset.max) || 200;
        box.innerHTML =
          '<div class="bp-bar">' +
            '<span>盲写练笔区 · 词数：<span class="bp-count">0</span> 词（建议 ' + minW + '–' + maxW + ' 词 · 自动保存）</span>' +
            '<button type="button" class="bp-clear">清空</button>' +
          '</div>' +
          '<textarea spellcheck="false" placeholder="在此盲写英文作文（或对照题面在纸质答题卡上手写练习）…"></textarea>';
        const ta = box.querySelector('textarea');
        const cntEl = box.querySelector('.bp-count');
        const clrBtn = box.querySelector('.bp-clear');

        const syncCount = () => {
          const n = countWords(ta.value);
          cntEl.textContent = String(n);
          cntEl.classList.toggle('ok', n >= minW && n <= maxW);
          cntEl.classList.toggle('over', n > maxW);
        };

        if (typeof store[id] === 'string' && store[id]) {
          ta.value = store[id];
        }
        syncCount();

        let t = 0;
        ta.addEventListener('input', () => {
          syncCount();
          clearTimeout(t);
          t = setTimeout(() => {
            if (ta.value.trim()) store[id] = ta.value;
            else delete store[id];
            saveStore();
          }, 250);
        });
        clrBtn.addEventListener('click', () => {
          if (!ta.value) return;
          if (!window.confirm('确认清空当前这篇作文练习的已写内容？此操作不可撤销。')) return;
          ta.value = '';
          delete store[id];
          saveStore();
          syncCount();
          ta.focus();
        });
      });
    }
  }
})();
