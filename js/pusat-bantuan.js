(() => {
  const getItems = () => Array.from(document.querySelectorAll('.faq-item'));
  const pendingClosures = new WeakMap();
  const faqSearchInput = document.getElementById('faq-search-input');
  const faqToggleAllBtn = document.getElementById('faq-toggle-all-btn');
  const faqEmptyState = document.getElementById('faq-empty-state');

  const closeItem = (item) => {
    const trigger = item.querySelector('.faq-trigger');
    const content = item.querySelector('.faq-content');
    const icon = item.querySelector('.faq-icon');
    if (!trigger || !content) return;

    item.setAttribute('data-state', 'closed');
    trigger.setAttribute('aria-expanded', 'false');
    content.style.maxHeight = '0px';
    content.style.opacity = '0';
    icon?.classList.remove('rotate-180');

    const previousTimer = pendingClosures.get(content);
    if (previousTimer) clearTimeout(previousTimer);
    pendingClosures.set(content, setTimeout(() => {
      if (item.getAttribute('data-state') === 'closed') content.classList.add('hidden');
      pendingClosures.delete(content);
    }, 280));
  };

  const openItem = (item) => {
    const trigger = item.querySelector('.faq-trigger');
    const content = item.querySelector('.faq-content');
    const icon = item.querySelector('.faq-icon');
    if (!trigger || !content) return;

    const previousTimer = pendingClosures.get(content);
    if (previousTimer) clearTimeout(previousTimer);
    pendingClosures.delete(content);
    item.setAttribute('data-state', 'open');
    trigger.setAttribute('aria-expanded', 'true');
    content.classList.remove('hidden');
    content.style.maxHeight = '0px';
    content.style.opacity = '0';
    requestAnimationFrame(() => {
      if (item.getAttribute('data-state') !== 'open') return;
      content.style.maxHeight = `${content.scrollHeight}px`;
      content.style.opacity = '1';
    });
    icon?.classList.add('rotate-180');
  };

  const syncToggleAllButton = () => {
    if (!faqToggleAllBtn) return;
    const visibleItems = getItems().filter((item) => !item.hidden);
    const allOpen = visibleItems.length > 0 && visibleItems.every((item) => item.getAttribute('data-state') === 'open');
    faqToggleAllBtn.setAttribute('aria-pressed', String(allOpen));
    const labelSpan = faqToggleAllBtn.querySelector('[data-faq-toggle-label]');
    const iconSpan = faqToggleAllBtn.querySelector('.material-symbols-outlined');
    if (labelSpan) labelSpan.textContent = allOpen ? 'Tutup Semua' : 'Buka Semua';
    if (iconSpan) iconSpan.textContent = allOpen ? 'unfold_less' : 'unfold_more';
  };

  const bindFaqItem = (item, index) => {
    if (!item || item.dataset.faqBound === 'true') return;
    const trigger = item.querySelector('.faq-trigger');
    const content = item.querySelector('.faq-content');
    if (!trigger || !content) return;
    item.dataset.faqBound = 'true';

    const questionId = `faq-question-${index + 1}`;
    const contentId = `faq-answer-${index + 1}`;
    trigger.id = questionId;
    trigger.setAttribute('aria-controls', contentId);
    content.id = contentId;
    content.setAttribute('role', 'region');
    content.setAttribute('aria-labelledby', questionId);

    if (item.getAttribute('data-state') === 'open') {
      content.classList.remove('hidden');
      content.style.maxHeight = `${content.scrollHeight}px`;
      content.style.opacity = '1';
      trigger.setAttribute('aria-expanded', 'true');
      item.querySelector('.faq-icon')?.classList.add('rotate-180');
    } else {
      content.classList.add('hidden');
      content.style.maxHeight = '0px';
      content.style.opacity = '0';
      trigger.setAttribute('aria-expanded', 'false');
      item.querySelector('.faq-icon')?.classList.remove('rotate-180');
    }

    trigger.addEventListener('click', () => {
      const isOpen = item.getAttribute('data-state') === 'open';
      getItems().forEach((other) => {
        if (other !== item) closeItem(other);
      });
      if (isOpen) closeItem(item);
      else openItem(item);
      syncToggleAllButton();
      window.setTimeout(() => window.AnantaliaMotion?.refresh?.(), 300);
    });
  };

  getItems().forEach((item, index) => bindFaqItem(item, index));

  let faqFuse = null;
  const getFaqFuse = () => {
    if (typeof window.Fuse !== 'function') return null;
    if (faqFuse) return faqFuse;
    const docs = getItems().map((item) => ({
      item,
      question: item.querySelector('.faq-trigger')?.textContent?.trim() || '',
      answer: item.querySelector('.faq-content')?.textContent?.trim() || '',
    }));
    faqFuse = new window.Fuse(docs, {
      keys: [
        { name: 'question', weight: 0.7 },
        { name: 'answer', weight: 0.3 },
      ],
      threshold: 0.38,
      ignoreLocation: true,
      minMatchCharLength: 2,
    });
    return faqFuse;
  };

  window.AnantaliaFaq = Object.freeze({
    registerItem: (item) => {
      bindFaqItem(item, getItems().length);
      faqFuse = null;
      syncToggleAllButton();
    },
  });

  faqToggleAllBtn?.addEventListener('click', () => {
    const visibleItems = getItems().filter((item) => !item.hidden);
    const allOpen = visibleItems.length > 0 && visibleItems.every((item) => item.getAttribute('data-state') === 'open');
    visibleItems.forEach((item) => {
      if (allOpen) closeItem(item);
      else openItem(item);
    });
    syncToggleAllButton();
  });

  faqSearchInput?.addEventListener('input', () => {
    const q = faqSearchInput.value.trim().toLocaleLowerCase('id');
    const fuse = q ? getFaqFuse() : null;
    const fuzzyItems = fuse ? new Set(fuse.search(q).map((r) => r.item?.item).filter(Boolean)) : null;
    let visibleCount = 0;
    getItems().forEach((item) => {
      const text = (item.textContent || '').toLocaleLowerCase('id');
      const matches = !q || text.includes(q) || Boolean(fuzzyItems && fuzzyItems.has(item));
      item.hidden = !matches;
      if (matches) {
        visibleCount += 1;
        if (q) openItem(item);
      }
    });
    if (faqEmptyState) faqEmptyState.hidden = visibleCount > 0;
    syncToggleAllButton();
  });

  if (!window.AnantaliaMotion?.isActive?.()) {
    const reveals = document.querySelectorAll('.reveal-on-scroll');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            currentObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      reveals.forEach((element) => observer.observe(element));
    } else {
      reveals.forEach((element) => element.classList.add('is-visible'));
    }
  }
})();
