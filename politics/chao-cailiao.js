(function () {
  'use strict';

  var toastEl = document.getElementById('ccToast');
  var toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('on');
    }, 1800);
  }

  function copyText(text, okMsg) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okMsg || '已复制到剪贴板');
      }).catch(function () {
        fallbackCopy(text, okMsg);
      });
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(okMsg || '已复制到剪贴板');
    } catch (e) {
      showToast('复制失败，请手动选中复制');
    }
  }

  /* 1. 点击活字印刷帽子直接复制 */
  document.addEventListener('click', function (e) {
    var chip = e.target.closest('.cc-hat-chip');
    if (chip) {
      var txt = chip.textContent.trim();
      copyText(txt, '已复制帽子词：「' + txt + '」');
      return;
    }

    var copyHats = e.target.closest('#ccCopyHats');
    if (copyHats) {
      var hats = [].map.call(document.querySelectorAll('.cc-hat-chip'), function (el) {
        return el.textContent.trim();
      });
      copyText(hats.join('、'), '已复制全部活字印刷帽子词');
      return;
    }

    var copyTpl = e.target.closest('#ccCopyTpl');
    if (copyTpl) {
      var paras = [].map.call(document.querySelectorAll('#ccTplBody p'), function (p) {
        return p.textContent.trim();
      });
      copyText(paras.join('\n'), '已复制万能模版（4 段）');
      return;
    }

    /* 单卡复制 */
    var cardCopy = e.target.closest('.cc-card-copy');
    if (cardCopy) {
      var card = cardCopy.closest('.cc-dim-card');
      if (!card) return;
      var title = (card.querySelector('h3') || {}).textContent || '';
      var lines = [].map.call(card.querySelectorAll('.cc-dim-list li'), function (li) {
        return li.textContent.trim();
      });
      copyText(lines.join('\n'), '已复制「' + title.trim() + '」表述');
      return;
    }

    /* 挖空词点击显隐 */
    var kw = e.target.closest('.cc-kw');
    if (kw && document.getElementById('ccDimGrid').classList.contains('cc-cloze-on')) {
      kw.classList.toggle('rev');
      return;
    }
  });

  /* 2. 导图节点点击跳转对应角度卡片 */
  function jumpToDim(id) {
    if (!id) return;
    var activeFilter = document.querySelector('.cc-pill-btn.on');
    var target = document.getElementById(id);
    if (!target) return;
    if (target.hidden && activeFilter) {
      setFilter('all');
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.remove('is-flash');
    void target.offsetWidth;
    target.classList.add('is-flash');
  }

  [].forEach.call(document.querySelectorAll('[data-jump-dim]'), function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      jumpToDim(el.getAttribute('data-jump-dim'));
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        jumpToDim(el.getAttribute('data-jump-dim'));
      }
    });
  });

  /* 3. 13 维分层筛选 */
  var filterBtns = [].slice.call(document.querySelectorAll('.cc-pill-btn[data-filter]'));
  var dimCards = [].slice.call(document.querySelectorAll('.cc-dim-card'));

  function setFilter(tier) {
    filterBtns.forEach(function (b) {
      var on = b.getAttribute('data-filter') === tier;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    dimCards.forEach(function (c) {
      var ct = c.getAttribute('data-tier');
      if (tier === 'all') {
        c.hidden = false;
      } else if (ct === 'slate') {
        c.hidden = false;
      } else {
        c.hidden = ct !== tier;
      }
    });
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setFilter(btn.getAttribute('data-filter'));
    });
  });

  /* 4. 关键词挖空自测 */
  var clozeBtn = document.getElementById('ccClozeToggle');
  var dimGrid = document.getElementById('ccDimGrid');
  if (clozeBtn && dimGrid) {
    clozeBtn.addEventListener('click', function () {
      var on = dimGrid.classList.toggle('cc-cloze-on');
      clozeBtn.classList.toggle('on', on);
      clozeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      clozeBtn.textContent = on ? '退出挖空自测' : '关键词挖空自测';
      if (!on) {
        [].forEach.call(dimGrid.querySelectorAll('.cc-kw.rev'), function (k) {
          k.classList.remove('rev');
        });
      } else {
        showToast('已隐藏核心关键词，点击任意空白处可逐个翻看');
      }
    });
  }

  /* 5. 任选 2~3 个角度快速拼段（严格按 先定性质 → 历史与条件 → 落到需要 排序） */
  var pickedOrder = [];
  var composer = document.getElementById('ccComposer');
  var compOut = document.getElementById('ccCompOut');
  var compTopic = document.getElementById('ccCompTopic');
  var compCopy = document.getElementById('ccCompCopy');
  var compClear = document.getElementById('ccCompClear');
  var compCount = document.getElementById('ccCompCount');

  var TIER_WEIGHT = { blue: 1, green: 2, amber: 3 };

  function renderComposer() {
    if (!composer || !compOut) return;
    if (!pickedOrder.length) {
      composer.hidden = true;
      return;
    }
    composer.hidden = false;
    var cards = pickedOrder.map(function (id) {
      return document.getElementById(id);
    }).filter(Boolean);

    cards.sort(function (a, b) {
      var wa = TIER_WEIGHT[a.getAttribute('data-tier')] || 9;
      var wb = TIER_WEIGHT[b.getAttribute('data-tier')] || 9;
      if (wa !== wb) return wa - wb;
      return Number(a.getAttribute('data-idx') || 0) - Number(b.getAttribute('data-idx') || 0);
    });

    if (compCount) {
      compCount.textContent = '已选 ' + cards.length + ' 个角度（已按「先定性质 → 历史与条件 → 落到需要」自动排序）';
    }

    var topic = (compTopic && compTopic.value.trim()) || '';
    var paras = [];
    cards.forEach(function (c, idx) {
      var firstLi = c.querySelector('.cc-dim-list li');
      var sentence = firstLi ? firstLi.textContent.trim() : '';
      if (idx === 0 && topic) {
        paras.push('坚持' + topic + '具有重要意义。' + sentence);
      } else {
        paras.push(sentence);
      }
    });
    if (topic) {
      paras.push('因此，必须立足实际、结合材料，持续推进' + topic + '，不断开创事业发展新局面。');
    }
    compOut.textContent = paras.join('\n\n');
  }

  document.addEventListener('click', function (e) {
    var pickBtn = e.target.closest('.cc-card-pick');
    if (!pickBtn) return;
    var card = pickBtn.closest('.cc-dim-card');
    if (!card || !card.id) return;
    var idx = pickedOrder.indexOf(card.id);
    if (idx >= 0) {
      pickedOrder.splice(idx, 1);
      card.classList.remove('is-picked');
      pickBtn.classList.remove('on');
      pickBtn.textContent = '+ 拼段';
    } else {
      pickedOrder.push(card.id);
      card.classList.add('is-picked');
      pickBtn.classList.add('on');
      pickBtn.textContent = '✓ 已选';
    }
    renderComposer();
  });

  if (compTopic) {
    compTopic.addEventListener('input', renderComposer);
  }
  if (compCopy) {
    compCopy.addEventListener('click', function () {
      if (compOut && compOut.textContent.trim()) {
        copyText(compOut.textContent.trim(), '已复制组合段落（段间无序号）');
      }
    });
  }
  if (compClear) {
    compClear.addEventListener('click', function () {
      pickedOrder.slice().forEach(function (id) {
        var c = document.getElementById(id);
        if (!c) return;
        c.classList.remove('is-picked');
        var b = c.querySelector('.cc-card-pick');
        if (b) { b.classList.remove('on'); b.textContent = '+ 拼段'; }
      });
      pickedOrder = [];
      renderComposer();
    });
  }

  /* 6. 二级吸顶条章节定位高亮（scroll-spy） */
  var navLinks = [].slice.call(document.querySelectorAll('.pyear[data-sec]'));
  var sections = navLinks.map(function (a) {
    return document.getElementById(a.getAttribute('data-sec'));
  }).filter(Boolean);

  function setActiveNav(id) {
    navLinks.forEach(function (a) {
      var on = a.getAttribute('data-sec') === id;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  navLinks.forEach(function (a) {
    a.addEventListener('click', function () {
      setActiveNav(a.getAttribute('data-sec'));
    });
  });

  if (sections.length) {
    var ticking = false;
    function syncActiveByScroll() {
      ticking = false;
      if (window.scrollY < 80) {
        setActiveNav(sections[0].id);
        return;
      }
      var cur = sections[0].id;
      var offset = 180;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= offset) {
          cur = sections[i].id;
        }
      }
      setActiveNav(cur);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(syncActiveByScroll);
      }
    }, { passive: true });
  }
})();
