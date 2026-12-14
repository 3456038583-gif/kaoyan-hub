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

  /* 正文图片点击放大（Lightbox）：手势缩放 / 平移 / 分段定位 / 下载原图 */
  if (prose) {
    const imgs = [...prose.querySelectorAll('img')];
    if (imgs.length) {
      imgs.forEach(img => {
        img.classList.add('zoomable');
        if (!img.getAttribute('title')) img.setAttribute('title', '点击放大查看');
      });

      let lb = null, lbImg = null, lbCap = null, lbStage = null, lbFrame = null;
      let lbZoomBtn = null, lbDlBtn = null, lastFocus = null;
      const view = { scale: 1, x: 0, y: 0 };
      const pointers = new Map();
      let pinch = null, panStart = null, lastTap = 0, moved = false;

      function clampView() {
        if (!lbImg || !lbFrame) return;
        const fw = lbFrame.clientWidth, fh = lbFrame.clientHeight;
        const iw = lbImg.clientWidth * view.scale, ih = lbImg.clientHeight * view.scale;
        view.x = iw <= fw ? (fw - iw) / 2 : Math.min(0, Math.max(fw - iw, view.x));
        view.y = ih <= fh ? (fh - ih) / 2 : Math.min(0, Math.max(fh - ih, view.y));
      }
      function applyView() {
        clampView();
        lbImg.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
        lbZoomBtn.textContent = view.scale > 1.01 ? '适应屏幕' : '放大原图';
        lb.classList.toggle('is-zoomed', view.scale > 1.01);
      }
      function resetView() { view.scale = 1; view.x = 0; view.y = 0; applyView(); }
      function zoomAt(cx, cy, target) {
        const rect = lbFrame.getBoundingClientRect();
        const px = cx - rect.left, py = cy - rect.top;
        const next = Math.min(6, Math.max(1, target));
        const ratio = next / view.scale;
        view.x = px - (px - view.x) * ratio;
        view.y = py - (py - view.y) * ratio;
        view.scale = next;
        applyView();
      }
      function jumpSegment(col, row) {
        view.scale = 2.5;
        const fw = lbFrame.clientWidth, fh = lbFrame.clientHeight;
        const iw = lbImg.clientWidth * view.scale, ih = lbImg.clientHeight * view.scale;
        view.x = col === 0 ? 0 : col === 1 ? (fw - iw) / 2 : fw - iw;
        view.y = row === 0 ? 0 : row === 1 ? (fh - ih) / 2 : fh - ih;
        applyView();
      }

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
            '<span class="lb-hint">双击或双指缩放 · 拖动平移 · 点击空白或按 Esc 关闭</span>' +
            '<div class="lb-actions">' +
              '<button type="button" class="lb-btn" data-act="zoom">放大原图</button>' +
              '<a class="lb-btn" data-act="download" download>下载原图</a>' +
              '<button type="button" class="lb-btn lb-close" data-act="close" aria-label="关闭预览">×</button>' +
            '</div>' +
          '</div>' +
          '<div class="lb-stage">' +
            '<div class="lb-frame"><img alt="" draggable="false"></div>' +
          '</div>' +
          '<div class="lb-segs" role="group" aria-label="分段定位">' +
            '<button type="button" class="lb-seg-btn" data-seg="0,0">左上</button>' +
            '<button type="button" class="lb-seg-btn" data-seg="1,0">上中</button>' +
            '<button type="button" class="lb-seg-btn" data-seg="2,0">右上</button>' +
            '<button type="button" class="lb-seg-btn" data-seg="0,1">左中</button>' +
            '<button type="button" class="lb-seg-btn" data-seg="1,1">正中</button>' +
            '<button type="button" class="lb-seg-btn" data-seg="2,1">右中</button>' +
            '<button type="button" class="lb-seg-btn" data-seg="0,2">左下</button>' +
            '<button type="button" class="lb-seg-btn" data-seg="1,2">下中</button>' +
            '<button type="button" class="lb-seg-btn" data-seg="2,2">右下</button>' +
          '</div>' +
          '<div class="lb-cap"></div>';
        document.body.appendChild(lb);
        lbImg = lb.querySelector('.lb-frame img');
        lbCap = lb.querySelector('.lb-cap');
        lbStage = lb.querySelector('.lb-stage');
        lbFrame = lb.querySelector('.lb-frame');
        lbZoomBtn = lb.querySelector('[data-act="zoom"]');
        lbDlBtn = lb.querySelector('[data-act="download"]');
        lbImg.addEventListener('load', resetView);

        const closeLb = () => {
          if (!lb || lb.hidden) return;
          lb.hidden = true;
          resetView();
          document.body.classList.remove('lb-open');
          if (lastFocus && typeof lastFocus.focus === 'function') {
            try { lastFocus.focus(); } catch (e) {}
          }
        };

        lb.addEventListener('click', e => {
          const seg = e.target.closest('[data-seg]');
          if (seg) {
            const [c, r] = seg.dataset.seg.split(',').map(Number);
            lb.querySelectorAll('[data-seg]').forEach(b => b.classList.toggle('on', b === seg));
            jumpSegment(c, r);
            return;
          }
          const btn = e.target.closest('[data-act]');
          if (btn) {
            if (btn.dataset.act === 'close') closeLb();
            else if (btn.dataset.act === 'zoom') {
              const rect = lbFrame.getBoundingClientRect();
              zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, view.scale > 1.01 ? 1 : 2.5);
            }
            return;
          }
          if (!e.target.closest('.lb-frame') && !e.target.closest('.lb-bar') && !e.target.closest('.lb-segs')) {
            closeLb();
          }
        });

        lbFrame.addEventListener('pointerdown', e => {
          lbFrame.setPointerCapture(e.pointerId);
          pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          moved = false;
          if (pointers.size === 1) {
            panStart = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
            lbImg.classList.add('dragging');
          } else if (pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            pinch = {
              dist: Math.hypot(a.x - b.x, a.y - b.y),
              scale: view.scale,
              cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2
            };
            panStart = null;
          }
        });
        lbFrame.addEventListener('pointermove', e => {
          if (!pointers.has(e.pointerId)) return;
          pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinch && pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (dist > 0) {
              zoomAt(pinch.cx, pinch.cy, pinch.scale * (dist / pinch.dist));
              moved = true;
            }
          } else if (panStart && view.scale > 1.01) {
            const dx = e.clientX - panStart.x, dy = e.clientY - panStart.y;
            if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
            view.x = panStart.vx + dx;
            view.y = panStart.vy + dy;
            applyView();
          }
        });
        const endPointer = e => {
          pointers.delete(e.pointerId);
          if (pointers.size < 2) pinch = null;
          if (pointers.size === 0) {
            lbImg.classList.remove('dragging');
            const now = Date.now();
            if (!moved && now - lastTap < 320) {
              zoomAt(e.clientX, e.clientY, view.scale > 1.01 ? 1 : 2.5);
              lastTap = 0;
            } else if (!moved) {
              lastTap = now;
            }
            panStart = null;
          }
        };
        lbFrame.addEventListener('pointerup', endPointer);
        lbFrame.addEventListener('pointercancel', endPointer);
        lbFrame.addEventListener('dblclick', e => {
          e.preventDefault();
          zoomAt(e.clientX, e.clientY, view.scale > 1.01 ? 1 : 2.5);
        });
        lbFrame.addEventListener('wheel', e => {
          e.preventDefault();
          zoomAt(e.clientX, e.clientY, view.scale * (e.deltaY < 0 ? 1.12 : 0.89));
        }, { passive: false });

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
        lbDlBtn.href = img.currentSrc || img.src;
        const fig = img.closest('figure');
        const figcap = fig ? fig.querySelector('figcaption') : null;
        const capText = figcap ? figcap.textContent.trim() : (img.alt || '').trim();
        lbCap.textContent = capText;
        lbCap.hidden = !capText;
        lb.querySelectorAll('[data-seg]').forEach(b => b.classList.remove('on'));
        resetView();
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

/* 笔记增强：导出速览工具条、432 徽章、导图分段折叠、打印直达 */
(function () {
  const prose = document.getElementById('prose');
  const head = document.querySelector('.note-head');
  if (!prose || !head) return;

  const decode = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const path = decode(location.pathname);
  const title = (head.querySelector('h1') || {}).textContent || '';
  const badgeText = (head.querySelector('.badge') || {}).textContent || '';
  const isMindMap = title.includes('思维导图') || badgeText.includes('思维导图');
  const isProbability = path.includes('/3-概率论/');

  /* 432 徽章（概率论笔记） */
  if (isProbability) {
    const a = document.createElement('a');
    a.className = 'badge-432';
    a.href = '/library/432.html';
    a.textContent = '432 也考 · 专题';
    a.title = '本篇属于 432 统计学（浙工商）考查范围，点击查看大纲对照';
    const meta = head.querySelector('.note-meta');
    if (meta) meta.appendChild(a); else head.appendChild(a);
  }

  /* 导图分段折叠：h3 小节 + 嵌套列表分支 */
  const foldables = [];
  if (isMindMap) {
    const heads = [...prose.querySelectorAll('h3')];
    heads.forEach(h => {
      const body = document.createElement('div');
      body.className = 'fold-body';
      let n = h.nextSibling;
      const nodes = [];
      while (n && !(n.nodeType === 1 && /^H[23]$/.test(n.tagName))) {
        nodes.push(n);
        n = n.nextSibling;
      }
      if (!nodes.length) return;
      h.parentNode.insertBefore(body, nodes[0]);
      nodes.forEach(x => body.appendChild(x));
      const sec = document.createElement('div');
      sec.className = 'fold-sec';
      h.parentNode.insertBefore(sec, h);
      sec.appendChild(h);
      sec.appendChild(body);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fold-toggle';
      btn.textContent = '−';
      btn.setAttribute('aria-label', '收起或展开本节');
      h.prepend(btn);
      btn.addEventListener('click', () => {
        const folded = sec.classList.toggle('folded');
        btn.textContent = folded ? '+' : '−';
      });
      foldables.push({ el: sec, btn });
    });
    prose.querySelectorAll('li').forEach(li => {
      const sub = [...li.children].find(c => c.tagName === 'UL' || c.tagName === 'OL');
      if (!sub) return;
      sub.classList.add('fold-body');
      li.classList.add('fold-li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fold-toggle';
      btn.textContent = '−';
      btn.setAttribute('aria-label', '收起或展开分支');
      li.prepend(btn);
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const folded = li.classList.toggle('folded');
        btn.textContent = folded ? '+' : '−';
      });
      foldables.push({ el: li, btn });
    });
  }
  const setAllFolds = folded => {
    foldables.forEach(({ el, btn }) => {
      el.classList.toggle('folded', folded);
      btn.textContent = folded ? '+' : '−';
    });
  };

  /* 工具条 */
  const tools = document.createElement('div');
  tools.className = 'note-tools';
  const printBtn = document.createElement('button');
  printBtn.type = 'button';
  printBtn.className = 'tool-btn primary';
  printBtn.textContent = '导出速览（打印 / 存 PDF）';
  printBtn.addEventListener('click', () => window.print());
  tools.appendChild(printBtn);

  if (foldables.length) {
    const foldBtn = document.createElement('button');
    foldBtn.type = 'button';
    foldBtn.className = 'tool-btn';
    foldBtn.textContent = '全部收起';
    let allFolded = false;
    foldBtn.addEventListener('click', () => {
      allFolded = !allFolded;
      setAllFolds(allFolded);
      foldBtn.textContent = allFolded ? '全部展开' : '全部收起';
    });
    tools.appendChild(foldBtn);
  }

  const mapImg = [...prose.querySelectorAll('img')].find(img =>
    decode(img.getAttribute('src') || '').includes('思维导图'));
  if (mapImg) {
    const dl = document.createElement('a');
    dl.className = 'tool-btn';
    dl.href = mapImg.currentSrc || mapImg.src;
    dl.setAttribute('download', '');
    dl.textContent = '下载导图原图';
    tools.appendChild(dl);
  }

  if (isProbability) {
    const link = document.createElement('a');
    link.className = 'tool-btn';
    link.href = '/library/432.html';
    link.textContent = '432 大纲对照';
    tools.appendChild(link);
  }
  head.insertAdjacentElement('afterend', tools);

  /* 打印页脚：来源与日期（仅打印时显示） */
  const foot = document.createElement('div');
  foot.className = 'print-foot';
  const d = new Date();
  foot.textContent = `来源：考研资料总库 · ${title.trim()} · ${location.origin}${path} · 导出日期 ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  prose.insertAdjacentElement('afterend', foot);

  /* ?print=1 直达打印（考前速览页使用） */
  if (new URLSearchParams(location.search).get('print') === '1') {
    setAllFolds(false);
    setTimeout(() => window.print(), 400);
  }
})();
