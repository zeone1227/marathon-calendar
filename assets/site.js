(() => {
  function byId(id) {
    return document.getElementById(id);
  }

  function parseInlineJson(id) {
    const node = byId(id);
    if (!node) {
      return null;
    }
    try {
      return JSON.parse(node.textContent || '{}');
    } catch (error) {
      console.error('Failed to parse inline JSON', id, error);
      return null;
    }
  }

  function serializeState(state) {
    const params = new URLSearchParams();
    const mapping = {
      q: state.keyword,
      city: state.city,
      type: state.type,
      status: state.status,
      month: state.month,
      fee: state.feeBand,
      lottery: state.lottery,
      official: state.official,
      certified: state.certified,
    };

    Object.entries(mapping).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      }
    });
    return params;
  }

  function hydrateStateFromQuery() {
    const params = new URLSearchParams(window.location.search);
    return {
      keyword: params.get('q') || '',
      city: params.get('city') || '',
      type: params.get('type') || '',
      status: params.get('status') || '',
      month: params.get('month') || '',
      feeBand: params.get('fee') || '',
      lottery: params.get('lottery') || '',
      official: params.get('official') || '',
      certified: params.get('certified') || '',
    };
  }

  function updateUrl(state) {
    const params = serializeState(state);
    const query = params.toString();
    const target = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    window.history.replaceState({}, '', target);
  }

  function selectedCount(state) {
    return Object.values(state).filter(Boolean).length;
  }

  function normalizeText(value) {
    return String(value || '').trim().toLowerCase();
  }

  function initIndex() {
    const payload = parseInlineJson('site-data') || {};
    if (!payload.events) {
      return;
    }

    const cards = Array.from(document.querySelectorAll('.event-card'));
    const sections = Array.from(document.querySelectorAll('.month-section'));
    const monthChips = Array.from(document.querySelectorAll('.month-chip'));
    const activeFilters = byId('active-filters');
    const resultMeta = byId('results-meta');
    const emptyState = byId('empty-state');
    const filterTrigger = byId('filter-trigger');
    const backdrop = byId('filter-backdrop');
    const drawer = byId('filter-drawer');
    const closeDrawerButton = byId('filter-close');
    const resetDrawerButton = byId('filter-reset');
    const resetEmptyButton = byId('empty-reset');
    const applyDrawerButton = byId('filter-apply');

    const controls = {
      keyword: byId('filter-keyword'),
      city: byId('filter-city'),
      type: byId('filter-type'),
      status: byId('filter-status'),
      month: byId('filter-month'),
      feeBand: byId('filter-fee'),
      lottery: byId('filter-lottery'),
      official: byId('filter-official'),
      certified: byId('filter-certified'),
    };

    const initialState = hydrateStateFromQuery();

    Object.entries(controls).forEach(([key, control]) => {
      if (control) {
        control.value = initialState[key] || '';
      }
    });

    function currentState() {
      return {
        keyword: controls.keyword ? controls.keyword.value.trim() : '',
        city: controls.city ? controls.city.value : '',
        type: controls.type ? controls.type.value : '',
        status: controls.status ? controls.status.value : '',
        month: controls.month ? controls.month.value : '',
        feeBand: controls.feeBand ? controls.feeBand.value : '',
        lottery: controls.lottery ? controls.lottery.value : '',
        official: controls.official ? controls.official.value : '',
        certified: controls.certified ? controls.certified.value : '',
      };
    }

    function openDrawer() {
      if (drawer) {
        drawer.hidden = false;
      }
      if (backdrop) {
        backdrop.hidden = false;
      }
    }

    function closeDrawer() {
      if (drawer) {
        drawer.hidden = true;
      }
      if (backdrop) {
        backdrop.hidden = true;
      }
    }

    function renderActiveFilters(state) {
      if (!activeFilters) {
        return;
      }

      activeFilters.innerHTML = '';
      const chips = [];

      if (state.keyword) chips.push(`关键词：${state.keyword}`);
      if (state.city) chips.push(`城市：${state.city}`);
      if (state.type) chips.push(`类型：${state.type}`);
      if (state.status) chips.push(`状态：${state.status}`);
      if (state.month) {
        const option = controls.month ? controls.month.selectedOptions[0] : null;
        chips.push(`月份：${option ? option.textContent : state.month}`);
      }
      if (state.feeBand) {
        const option = controls.feeBand ? controls.feeBand.selectedOptions[0] : null;
        chips.push(`费用：${option ? option.textContent : state.feeBand}`);
      }
      if (state.lottery) {
        chips.push(`抽签：${state.lottery === 'yes' ? '是' : '否'}`);
      }
      if (state.official) {
        chips.push(`官方源：${state.official === 'yes' ? '是' : '否'}`);
      }
      if (state.certified) {
        chips.push(`认证：${state.certified === 'yes' ? '是' : '否'}`);
      }

      if (!chips.length) {
        activeFilters.hidden = true;
        return;
      }

      chips.forEach((label) => {
        const span = document.createElement('span');
        span.className = 'active-filter';
        span.textContent = label;
        activeFilters.appendChild(span);
      });

      const clearButton = document.createElement('button');
      clearButton.type = 'button';
      clearButton.className = 'active-filter active-filter--clear';
      clearButton.textContent = '清空筛选';
      clearButton.addEventListener('click', resetFilters);
      activeFilters.appendChild(clearButton);
      activeFilters.hidden = false;
    }

    function matchesCard(card, state) {
      const keyword = normalizeText(state.keyword);
      if (keyword && !normalizeText(card.dataset.search).includes(keyword)) {
        return false;
      }
      if (state.city && card.dataset.city !== state.city) {
        return false;
      }
      if (state.type && card.dataset.type !== state.type) {
        return false;
      }
      if (state.status && card.dataset.status !== state.status) {
        return false;
      }
      if (state.month && card.dataset.month !== state.month) {
        return false;
      }
      if (state.feeBand && card.dataset.feeBand !== state.feeBand) {
        return false;
      }
      if (state.lottery && card.dataset.lottery !== state.lottery) {
        return false;
      }
      if (state.official && card.dataset.official !== state.official) {
        return false;
      }
      if (state.certified && card.dataset.certified !== state.certified) {
        return false;
      }
      return true;
    }

    function updateMonthChips(state) {
      monthChips.forEach((chip) => {
        const monthKey = chip.dataset.month || '';
        const hasVisible = document.querySelectorAll(
          `.month-section[data-month-group="${monthKey}"] .event-card:not([hidden])`
        ).length > 0;
        chip.classList.toggle('is-active', monthKey === state.month);
        chip.classList.toggle('is-empty', !hasVisible);
      });
    }

    function applyFilters() {
      const state = currentState();
      let visibleCount = 0;

      cards.forEach((card) => {
        const visible = matchesCard(card, state);
        card.hidden = !visible;
        if (visible) {
          visibleCount += 1;
        }
      });

      sections.forEach((section) => {
        const visibleCards = section.querySelectorAll('.event-card:not([hidden])').length;
        section.hidden = visibleCards === 0;
        const countLabel = section.querySelector('[data-count-label]');
        if (countLabel) {
          countLabel.textContent = `${visibleCards} 场`;
        }
      });

      if (resultMeta) {
        resultMeta.textContent = visibleCount
          ? `当前筛选下共 ${visibleCount} 场赛事`
          : '当前筛选下暂无赛事，请尝试放宽筛选条件。';
      }

      if (emptyState) {
        emptyState.hidden = visibleCount !== 0;
      }

      renderActiveFilters(state);
      updateMonthChips(state);
      updateUrl(state);

      const count = selectedCount(state);
      if (filterTrigger) {
        filterTrigger.textContent = count ? `筛选 (${count})` : '筛选';
      }
    }

    function resetFilters() {
      Object.values(controls).forEach((control) => {
        if (control) {
          control.value = '';
        }
      });
      applyFilters();
      closeDrawer();
    }

    Object.values(controls).forEach((control) => {
      if (!control) {
        return;
      }
      const eventName = control.tagName === 'INPUT' ? 'input' : 'change';
      control.addEventListener(eventName, applyFilters);
    });

    monthChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        if (!controls.month) {
          return;
        }
        const targetMonth = chip.dataset.month || '';
        controls.month.value = controls.month.value === targetMonth ? '' : targetMonth;
        applyFilters();
      });
    });

    if (filterTrigger) {
      filterTrigger.addEventListener('click', openDrawer);
    }
    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }
    if (closeDrawerButton) {
      closeDrawerButton.addEventListener('click', closeDrawer);
    }
    if (resetDrawerButton) {
      resetDrawerButton.addEventListener('click', resetFilters);
    }
    if (applyDrawerButton) {
      applyDrawerButton.addEventListener('click', closeDrawer);
    }
    if (resetEmptyButton) {
      resetEmptyButton.addEventListener('click', resetFilters);
    }

    applyFilters();
  }

  function initDetail() {
    const backLink = byId('detail-back');
    if (!backLink) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const from = params.get('from');
    backLink.setAttribute('href', from ? `../index.html?${from}` : '../index.html');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page;
    if (page === 'index') {
      initIndex();
    } else if (page === 'detail') {
      initDetail();
    }
  });
})();