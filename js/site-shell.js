(() => {
  const defaultWaPhone = '6281383333707';
  const legacyPlaceholderPhones = new Set(['6281234567890', '081234567890']);

  const normalizeWaPhone = (raw) => {
    const digits = String(raw || '').replace(/[^\d]/g, '');
    if (digits.length < 8) return '';
    const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    if (legacyPlaceholderPhones.has(normalized)) return '';
    return normalized;
  };

  const getActiveWaPhone = () => normalizeWaPhone(window.__anantaliaWaPhone) || defaultWaPhone;

  const buildWaUrl = (message = '') => {
    const phone = getActiveWaPhone();
    const trimmed = String(message || '').trim();
    return trimmed
      ? `https://wa.me/${phone}?text=${encodeURIComponent(trimmed)}`
      : `https://wa.me/${phone}`;
  };

  const getDefaultWaMessage = (link) => {
    const explicitMsg = link?.getAttribute('data-wa-message');
    if (explicitMsg && explicitMsg.trim()) return explicitMsg.trim();
    const context = (link?.getAttribute('data-wa-context') || '').toLowerCase();
    const path = (window.location?.pathname || '').toLowerCase();
    if (context === 'contact' || link?.closest('footer') || path.includes('pusat-bantuan')) {
      return 'Halo Anatalia, saya ingin menghubungi layanan pelanggan.';
    }
    return 'Halo Anatalia, saya ingin mengetahui informasi layanan Anda.';
  };

  const applyWhatsAppNumberToDom = (phoneInput) => {
    const waPhone = normalizeWaPhone(phoneInput) || getActiveWaPhone();
    window.__anantaliaWaPhone = waPhone;
    document.querySelectorAll('a[href*="wa.me"], a[href*="api.whatsapp.com"]').forEach((link) => {
      const rawHref = link.getAttribute('href') || '';
      let textParam = '';
      try {
        const parsed = new URL(rawHref, window.location.origin);
        textParam = (parsed.searchParams.get('text') || '').trim();
      } catch {
        textParam = '';
      }
      const message = textParam || getDefaultWaMessage(link);
      link.setAttribute('href', buildWaUrl(message));
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
      link.hidden = false;
      link.removeAttribute('aria-disabled');
    });
  };

  window.AnantaliaWhatsApp = Object.freeze({
    defaultPhone: defaultWaPhone,
    normalizePhone: normalizeWaPhone,
    getPhone: getActiveWaPhone,
    buildUrl: buildWaUrl,
    syncDom: applyWhatsAppNumberToDom,
  });

  applyWhatsAppNumberToDom(defaultWaPhone);

  const scrollToTopButton = document.getElementById('scrollToTopBtn');
  if (scrollToTopButton) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) {
        scrollToTopButton.classList.remove('opacity-0', 'translate-y-3', 'pointer-events-none');
        scrollToTopButton.classList.add('opacity-100', 'translate-y-0');
      } else {
        scrollToTopButton.classList.add('opacity-0', 'translate-y-3', 'pointer-events-none');
        scrollToTopButton.classList.remove('opacity-100', 'translate-y-0');
      }
    }, { passive: true });

    scrollToTopButton.addEventListener('click', () => {
      if (window.AnantaliaMotion?.scrollTo) {
        window.AnantaliaMotion.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  const initRevealAnimations = () => {
    if (window.AnantaliaMotion?.isActive?.()) return;
    const reveals = document.querySelectorAll('.reveal-on-scroll');
    if (!reveals.length) return;
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            currentObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
      reveals.forEach((element) => observer.observe(element));
    } else {
      reveals.forEach((element) => element.classList.add('is-visible'));
    }
  };
  initRevealAnimations();

  const desktopNavigation = document.querySelector('[data-site-navigation]') ||
    document.querySelector('header nav:not(#mobile-navigation)');
  const mobileNavigation = document.getElementById('mobile-navigation');
  const toggle = document.querySelector('[data-mobile-nav-toggle]');

  if (!desktopNavigation || !mobileNavigation || !toggle || toggle.dataset.initialized) {
    return;
  }

  toggle.dataset.initialized = 'true';
  const links = Array.from(desktopNavigation.querySelectorAll('a'), (sourceLink) => {
    const link = sourceLink.cloneNode(true);
    const isActive = sourceLink.getAttribute('aria-current') === 'page';
    link.className = isActive
      ? 'block rounded-lg px-space-md py-space-sm text-body-default bg-surface-mint text-primary font-body-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
      : 'block rounded-lg px-space-md py-space-sm text-body-default text-on-surface-variant hover:bg-surface-mint hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
    return link;
  });
  mobileNavigation.replaceChildren(...links);

  const icon = toggle.querySelector('[data-mobile-nav-icon]');
  const setOpen = (open, returnFocus = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    mobileNavigation.classList.toggle('hidden', !open);
    mobileNavigation.classList.toggle('flex', open);
    mobileNavigation.setAttribute('aria-hidden', String(!open));
    if (icon) icon.textContent = open ? 'close' : 'menu';
    if (returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  mobileNavigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });

  document.addEventListener('click', (event) => {
    if (toggle.getAttribute('aria-expanded') === 'true' &&
        !toggle.contains(event.target) &&
        !mobileNavigation.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false, true);
    }
  });

  const desktopBreakpoint = window.matchMedia('(min-width: 1024px)');
  desktopBreakpoint.addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });

  const CMS_SECTION_LABELS = Object.freeze({
    general: 'Informasi',
    hero: 'Sorotan Utama',
    services: 'Layanan',
    promo: 'Promo & Pengumuman',
    article: 'Artikel & Berita',
    faq: 'FAQ',
    testimonial: 'Testimoni',
    legal: 'Legal & Syarat',
  });

  const CMS_ALLOWED_TAGS = new Set([
    'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H3', 'H4', 'SPAN', 'DIV', 'A',
  ]);
  const CMS_DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'SVG', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE', 'IFRAME']);

  const appendSanitizedCmsBody = (container, rawBody) => {
    const input = String(rawBody || '').trim();
    if (!input) return;
    if (typeof DOMParser === 'undefined' || !/<[a-z][\s\S]*>/i.test(input)) {
      const lines = input.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (idx > 0) container.appendChild(document.createElement('br'));
        container.appendChild(document.createTextNode(line));
      });
      return;
    }
    const doc = new DOMParser().parseFromString(input, 'text/html');
    const cleanNode = (node) => {
      if (node.nodeType === 3) return document.createTextNode(node.textContent || '');
      if (node.nodeType !== 1) return null;
      const tag = node.tagName.toUpperCase();
      if (CMS_DROP_TAGS.has(tag) || tag.endsWith('FRAME')) return null;
      if (!CMS_ALLOWED_TAGS.has(tag)) {
        const frag = document.createDocumentFragment();
        for (const child of node.childNodes) {
          const cleaned = cleanNode(child);
          if (cleaned) frag.appendChild(cleaned);
        }
        return frag;
      }
      const el = document.createElement(tag.toLowerCase());
      if (tag === 'A') {
        const href = (node.getAttribute('href') || '').trim();
        if (/^(https?:\/\/|\/|#)/i.test(href)) {
          el.setAttribute('href', href);
          if (/^https?:\/\//i.test(href)) {
            el.setAttribute('target', '_blank');
            el.setAttribute('rel', 'noopener noreferrer');
          }
          el.style.cssText = 'color:#006764;text-decoration:underline;font-weight:600;';
        }
      }
      for (const child of node.childNodes) {
        const cleaned = cleanNode(child);
        if (cleaned) el.appendChild(cleaned);
      }
      return el;
    };
    for (const child of doc.body.childNodes) {
      const cleaned = cleanNode(child);
      if (cleaned) container.appendChild(cleaned);
    }
  };

  const resolveCmsCta = (item) => {
    const rawLabel = typeof item?.meta?.ctaLabel === 'string' ? item.meta.ctaLabel.trim() : '';
    const rawUrl = typeof item?.meta?.ctaUrl === 'string' ? item.meta.ctaUrl.trim() : '';
    const safeUrl = /^(https?:\/\/|\/|#)/i.test(rawUrl) ? rawUrl : '';
    if (!rawLabel && !safeUrl) return null;
    const label = rawLabel || 'Selengkapnya';
    const href = safeUrl || buildWaUrl(`Halo Anantalia Trans, saya ingin mengetahui informasi mengenai ${item.title || 'layanan ini'}.`);
    const isExternal = /^https?:\/\//i.test(href);
    return { label, href, isExternal };
  };

  const formatCmsDate = (iso) => {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
    } catch {
      return String(iso).slice(0, 10);
    }
  };

  const buildCmsCard = (item, { featured = false } = {}) => {
    const card = document.createElement('article');
    card.dataset.cmsId = item.id || '';
    card.dataset.cmsSection = item.section || 'general';
    card.style.cssText = featured
      ? 'display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));background:#ffffff;border:1px solid #DCE5E2;border-radius:18px;overflow:hidden;box-shadow:0 4px 20px rgba(2,32,31,0.06);'
      : 'display:flex;flex-direction:column;background:#ffffff;border:1px solid #DCE5E2;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(2,32,31,0.05);';

    const resolvedImg = window.AnantaliaApi?.resolveMediaUrl
      ? window.AnantaliaApi.resolveMediaUrl(item.meta?.imageUrl)
      : null;

    if (resolvedImg) {
      const mediaWrap = document.createElement('div');
      mediaWrap.style.cssText = featured
        ? 'position:relative;min-height:220px;max-height:340px;background:#EAF6F4;overflow:hidden;'
        : 'position:relative;height:200px;background:#EAF6F4;overflow:hidden;';
      const img = document.createElement('img');
      img.src = resolvedImg;
      img.alt = item.meta?.altText || item.title || 'Gambar konten Anantalia Trans';
      img.loading = 'lazy';
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      img.addEventListener('error', () => {
        mediaWrap.remove();
      }, { once: true });
      mediaWrap.appendChild(img);
      card.appendChild(mediaWrap);
    }

    const bodyWrap = document.createElement('div');
    bodyWrap.style.cssText = 'padding:1.25rem 1.4rem;display:flex;flex-direction:column;gap:0.65rem;flex:1;justify-content:space-between;';

    const topGroup = document.createElement('div');
    topGroup.style.cssText = 'display:flex;flex-direction:column;gap:0.5rem;';

    const metaRow = document.createElement('div');
    metaRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;';
    const badge = document.createElement('span');
    badge.textContent = item.meta?.promoCode || CMS_SECTION_LABELS[item.section] || 'Informasi';
    badge.style.cssText = 'display:inline-flex;align-items:center;padding:0.2rem 0.65rem;border-radius:9999px;background:#EAF6F4;color:#006764;font-size:0.72rem;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;';
    metaRow.appendChild(badge);

    const formattedDate = formatCmsDate(item.updatedAt);
    if (formattedDate) {
      const dateEl = document.createElement('span');
      dateEl.textContent = formattedDate;
      dateEl.style.cssText = 'font-size:0.75rem;color:#526765;';
      metaRow.appendChild(dateEl);
    }

    const title = document.createElement('h3');
    title.textContent = item.title || 'Informasi Terbaru';
    title.style.cssText = 'margin:0;font-size:1.15rem;line-height:1.35;font-weight:700;color:#02201f;';

    const bodyEl = document.createElement('div');
    bodyEl.style.cssText = 'font-size:0.9rem;line-height:1.6;color:#3d4948;word-break:break-word;';
    appendSanitizedCmsBody(bodyEl, item.body);

    topGroup.append(metaRow, title, bodyEl);
    bodyWrap.appendChild(topGroup);

    const cta = resolveCmsCta(item) || {
      label: 'Tanya via WhatsApp',
      href: buildWaUrl(`Halo Anantalia Trans, saya ingin bertanya mengenai ${item.title || 'informasi di website'}.`),
      isExternal: true,
    };
    const actionWrap = document.createElement('div');
    actionWrap.style.cssText = 'padding-top:0.5rem;display:flex;align-items:center;gap:0.5rem;';
    const link = document.createElement('a');
    link.href = cta.href;
    if (cta.isExternal) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    link.textContent = cta.label;
    link.style.cssText = 'display:inline-flex;align-items:center;gap:0.4rem;padding:0.55rem 1.05rem;border-radius:10px;background:#006764;color:#ffffff;font-size:0.84rem;font-weight:700;text-decoration:none;';
    actionWrap.appendChild(link);
    bodyWrap.appendChild(actionWrap);

    card.appendChild(bodyWrap);
    return card;
  };

  const buildCmsSectionContainer = ({ id, kicker, heading, subtitle, items, bg = '#FAF9F6' }) => {
    const section = document.createElement('section');
    section.id = id;
    section.dataset.cmsRendered = 'true';
    section.style.cssText = `width:100%;padding:3.25rem 1.5rem;background:${bg};border-top:1px solid rgba(220,229,226,0.7);border-bottom:1px solid rgba(220,229,226,0.7);`;

    const inner = document.createElement('div');
    inner.style.cssText = 'max-width:80rem;margin:0 auto;display:flex;flex-direction:column;gap:1.5rem;';

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;flex-direction:column;gap:0.35rem;max-width:44rem;';
    const kickerEl = document.createElement('span');
    kickerEl.textContent = kicker;
    kickerEl.style.cssText = 'font-size:0.75rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#006764;';
    const h2 = document.createElement('h2');
    h2.textContent = heading;
    h2.style.cssText = 'margin:0;font-size:clamp(1.35rem,2.4vw,1.85rem);line-height:1.25;font-weight:700;color:#02201f;';
    header.append(kickerEl, h2);
    if (subtitle) {
      const sub = document.createElement('p');
      sub.textContent = subtitle;
      sub.style.cssText = 'margin:0;font-size:0.92rem;line-height:1.55;color:#526765;';
      header.appendChild(sub);
    }

    const grid = document.createElement('div');
    if (items.length === 1) {
      grid.style.cssText = 'display:grid;grid-template-columns:1fr;gap:1.25rem;';
      grid.appendChild(buildCmsCard(items[0], { featured: true }));
    } else {
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:1.25rem;';
      items.forEach((item) => grid.appendChild(buildCmsCard(item)));
    }

    inner.append(header, grid);
    section.appendChild(inner);
    return section;
  };

  const hydratePublicCmsContent = async () => {
    if (!window.AnantaliaApi?.getPublicContent) return;
    try {
      const { items = [] } = await window.AnantaliaApi.getPublicContent({ limit: 50 });
      if (!Array.isArray(items) || !items.length) return;

      const pathname = window.location.pathname || '/';
      const pathSlug = pathname
        .split('/')
        .pop()
        .replace(/\.html$/i, '') || 'beranda';
      const isHome = !pathname.includes('/pages/') || pathSlug === 'index' || pathSlug === 'beranda';
      const isServices = pathname.includes('layanan');
      const isAbout = pathname.includes('tentang-kami');
      const isHelp = pathname.includes('pusat-bantuan');

      const pageMatch = items.find((i) => i.slug === pathSlug);
      if (pageMatch?.meta?.metaTitle) {
        document.title = pageMatch.meta.metaTitle;
      }
      if (pageMatch?.meta?.metaDescription) {
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement('meta');
          metaDesc.name = 'description';
          document.head.appendChild(metaDesc);
        }
        metaDesc.content = pageMatch.meta.metaDescription;
      }

      const mainEl = document.querySelector('main');
      const promo = items.find((i) => i.section === 'promo');
      if (promo && !document.getElementById('cms-live-promo-bar')) {
        const bar = document.createElement('div');
        bar.id = 'cms-live-promo-bar';
        bar.style.cssText = 'background:#153B3A;color:#ffffff;font-size:0.84rem;padding:0.6rem 1rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0.65rem;border-bottom:1px solid rgba(196,164,108,0.45);';
        const badge = document.createElement('span');
        badge.style.cssText = 'border-radius:9999px;background:#C4A46C;color:#153B3A;font-weight:700;padding:0.15rem 0.65rem;font-size:0.7rem;text-transform:uppercase;letter-spacing:0.04em;';
        badge.textContent = promo.meta?.promoCode || 'Promo';
        const title = document.createElement('span');
        title.style.cssText = 'font-weight:600;';
        title.textContent = promo.title;
        bar.append(badge, title);
        const promoCta = resolveCmsCta(promo);
        if (promoCta) {
          const cta = document.createElement('a');
          cta.href = promoCta.href;
          if (promoCta.isExternal) {
            cta.target = '_blank';
            cta.rel = 'noopener noreferrer';
          }
          cta.style.cssText = 'text-decoration:underline;font-weight:700;color:#E4EFEB;';
          cta.textContent = promoCta.label;
          bar.appendChild(cta);
        }
        if (mainEl) mainEl.prepend(bar);
        else document.body.prepend(bar);
      }

      // 1. Hero Banner & Slider (Beranda)
      const heroItems = items.filter((i) => i.section === 'hero');
      if (isHome && heroItems.length && mainEl && !document.getElementById('cms-live-hero-section')) {
        const heroSection = buildCmsSectionContainer({
          id: 'cms-live-hero-section',
          kicker: 'Sorotan Utama',
          heading: heroItems.length === 1 ? heroItems[0].title : 'Sorotan & Banner Terbaru',
          subtitle: '',
          items: heroItems,
          bg: '#EAF6F4',
        });
        const promoBar = document.getElementById('cms-live-promo-bar');
        if (promoBar && promoBar.parentElement === mainEl) promoBar.after(heroSection);
        else mainEl.prepend(heroSection);
      }

      // 2. Beranda Showcase (General, Promo, Article, Services)
      const homeShowcaseItems = items.filter((i) => ['general', 'promo', 'article', 'services'].includes(i.section));
      if (isHome && homeShowcaseItems.length && mainEl && !document.getElementById('cms-live-showcase')) {
        const showcaseSection = buildCmsSectionContainer({
          id: 'cms-live-showcase',
          kicker: 'Informasi & Promo Resmi',
          heading: 'Pembaruan & Penawaran Terbaru',
          subtitle: 'Informasi terbaru, promo spesial, dan pembaruan layanan resmi langsung dari Anantalia Trans.',
          items: homeShowcaseItems,
          bg: '#FFFFFF',
        });
        const homeInner = mainEl.firstElementChild;
        const armadaSection = document.getElementById('armada-unggulan');
        if (armadaSection && armadaSection.parentElement) {
          armadaSection.parentElement.insertBefore(showcaseSection, armadaSection);
        } else if (homeInner) {
          homeInner.appendChild(showcaseSection);
        } else {
          mainEl.appendChild(showcaseSection);
        }
      }

      // 3. Layanan Page (Services)
      const serviceItems = items.filter((i) => i.section === 'services');
      if (isServices && serviceItems.length && mainEl && !document.getElementById('cms-live-services-section')) {
        const servicesSection = buildCmsSectionContainer({
          id: 'cms-live-services-section',
          kicker: 'Pembaruan Layanan',
          heading: 'Informasi & Paket Layanan Terbaru',
          subtitle: 'Detail tambahan layanan perjalanan dan ketentuan operasional terbaru.',
          items: serviceItems,
          bg: '#FFFFFF',
        });
        mainEl.appendChild(servicesSection);
      }

      // 4. Tentang Kami Page (General & Article)
      const aboutItems = items.filter((i) => ['general', 'article'].includes(i.section));
      if (isAbout && aboutItems.length && mainEl && !document.getElementById('cms-live-about-section')) {
        const aboutSection = buildCmsSectionContainer({
          id: 'cms-live-about-section',
          kicker: 'Informasi & Berita',
          heading: 'Informasi Terbaru dari Anantalia Trans',
          subtitle: '',
          items: aboutItems,
          bg: '#FFFFFF',
        });
        mainEl.appendChild(aboutSection);
      }

      // 5. Testimonials (Beranda & Tentang Kami)
      const testimonialItems = items.filter((i) => i.section === 'testimonial');
      if ((isHome || isAbout) && testimonialItems.length && mainEl && !document.getElementById('cms-live-testimonials-section')) {
        const testiSection = document.createElement('section');
        testiSection.id = 'cms-live-testimonials-section';
        testiSection.dataset.cmsRendered = 'true';
        testiSection.style.cssText = 'width:100%;padding:3.25rem 1.5rem;background:#EAF6F4;';
        const inner = document.createElement('div');
        inner.style.cssText = 'max-width:80rem;margin:0 auto;display:flex;flex-direction:column;gap:1.5rem;';
        const headingWrap = document.createElement('div');
        const kicker = document.createElement('span');
        kicker.textContent = 'Testimoni Pelanggan';
        kicker.style.cssText = 'font-size:0.75rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#006764;';
        const h2 = document.createElement('h2');
        h2.textContent = 'Pengalaman Perjalanan Bersama Kami';
        h2.style.cssText = 'margin:0.25rem 0 0;font-size:clamp(1.35rem,2.4vw,1.85rem);font-weight:700;color:#02201f;';
        headingWrap.append(kicker, h2);
        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1.25rem;';
        testimonialItems.forEach((item) => {
          const card = document.createElement('article');
          card.style.cssText = 'background:#ffffff;border:1px solid #DCE5E2;border-radius:16px;padding:1.25rem;display:flex;flex-direction:column;gap:0.65rem;box-shadow:0 2px 10px rgba(2,32,31,0.04);';
          const rating = Number(item.meta?.rating);
          if (Number.isFinite(rating) && rating >= 1) {
            const stars = document.createElement('div');
            stars.textContent = '★'.repeat(Math.min(5, Math.round(rating))) + '☆'.repeat(Math.max(0, 5 - Math.round(rating)));
            stars.style.cssText = 'color:#C4A46C;font-size:0.95rem;letter-spacing:0.08em;';
            card.appendChild(stars);
          }
          const quote = document.createElement('div');
          quote.style.cssText = 'font-size:0.9rem;line-height:1.6;color:#3d4948;';
          appendSanitizedCmsBody(quote, item.body);
          const author = document.createElement('p');
          author.textContent = item.meta?.authorName || item.title || 'Pelanggan Anantalia Trans';
          author.style.cssText = 'margin:auto 0 0;font-size:0.85rem;font-weight:700;color:#02201f;padding-top:0.5rem;border-top:1px solid #EAF6F4;';
          card.append(quote, author);
          grid.appendChild(card);
        });
        if (typeof window.Splide === 'function' && testimonialItems.length >= 2) {
          const splideRoot = document.createElement('div');
          splideRoot.className = 'splide anantalia-splide';
          splideRoot.setAttribute('aria-label', 'Carousel testimoni pelanggan');
          const track = document.createElement('div');
          track.className = 'splide__track';
          const list = document.createElement('ul');
          list.className = 'splide__list';
          Array.from(grid.children).forEach((cardEl) => {
            const slide = document.createElement('li');
            slide.className = 'splide__slide';
            slide.appendChild(cardEl);
            list.appendChild(slide);
          });
          track.appendChild(list);
          const controls = document.createElement('div');
          controls.className = 'anantalia-splide-controls';
          const pagination = document.createElement('ul');
          pagination.className = 'splide__pagination';
          const arrows = document.createElement('div');
          arrows.className = 'splide__arrows anantalia-splide-arrows';
          arrows.innerHTML =
            '<button type="button" class="splide__arrow splide__arrow--prev" aria-label="Testimoni sebelumnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6"/></svg></button>' +
            '<button type="button" class="splide__arrow splide__arrow--next" aria-label="Testimoni berikutnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 18l6-6-6-6"/></svg></button>';
          controls.append(pagination, arrows);
          splideRoot.append(track, controls);
          inner.append(headingWrap, splideRoot);
          testiSection.appendChild(inner);
          mainEl.appendChild(testiSection);
          const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          new window.Splide(splideRoot, {
            type: 'slide',
            perPage: 3,
            perMove: 1,
            gap: '1.25rem',
            speed: reducedMotion ? 0 : 480,
            pagination: true,
            arrows: true,
            breakpoints: {
              1023: { perPage: 2, gap: '1rem' },
              639: { perPage: 1, gap: '0.875rem', padding: { right: '12%' } },
            },
          }).mount();
        } else {
          inner.append(headingWrap, grid);
          testiSection.appendChild(inner);
          mainEl.appendChild(testiSection);
        }
      }

      // 6. FAQ (Pusat Bantuan)
      const faqItems = items.filter((i) => i.section === 'faq');
      const faqList = document.querySelector('#faq-accordion-group, .faq-list, [data-cms-faq]');
      if (faqItems.length && faqList) {
        faqItems.forEach((item) => {
          if (faqList.querySelector(`[data-cms-faq-id="${item.id}"]`)) return;
          const card = document.createElement('div');
          card.className = 'faq-item motion-card rounded-xl bg-surface-card shadow-sm overflow-hidden border border-transparent hover:border-surface-variant';
          card.dataset.state = 'closed';
          card.dataset.cmsFaqId = item.id || '';

          const trigger = document.createElement('button');
          trigger.type = 'button';
          trigger.className = 'faq-trigger w-full flex items-center justify-between p-5 text-left select-none gap-4 transition-colors hover:bg-surface-page/60 focus:outline-none focus:bg-surface-mint/40';
          const qSpan = document.createElement('span');
          qSpan.className = 'font-headline-sm text-body-medium text-on-surface font-semibold transition-colors duration-150';
          qSpan.textContent = item.title;
          const iconWrap = document.createElement('span');
          iconWrap.className = 'faq-icon flex items-center justify-center w-8 h-8 rounded-full bg-surface-mint text-primary shrink-0';
          const icon = document.createElement('span');
          icon.className = 'material-symbols-outlined text-[20px]';
          icon.textContent = 'keyboard_arrow_down';
          iconWrap.appendChild(icon);
          trigger.append(qSpan, iconWrap);

          const answerWrap = document.createElement('div');
          answerWrap.className = 'faq-content px-5 pb-5 pt-0 overflow-hidden hidden';
          answerWrap.style.maxHeight = '0px';
          answerWrap.style.opacity = '0';
          const answerBody = document.createElement('div');
          answerBody.className = 'font-body-default text-body-sm text-text-secondary leading-relaxed';
          appendSanitizedCmsBody(answerBody, item.body);
          answerWrap.appendChild(answerBody);

          card.append(trigger, answerWrap);
          faqList.appendChild(card);
          if (window.AnantaliaFaq?.registerItem) {
            window.AnantaliaFaq.registerItem(card);
          } else {
            trigger.addEventListener('click', () => {
              const open = card.dataset.state === 'open';
              card.dataset.state = open ? 'closed' : 'open';
              answerWrap.classList.toggle('hidden', open);
              answerWrap.style.maxHeight = open ? '0px' : `${answerWrap.scrollHeight}px`;
              answerWrap.style.opacity = open ? '0' : '1';
              iconWrap.classList.toggle('rotate-180', !open);
            });
          }
        });
        const badgeEl = Array.from(document.querySelectorAll('span')).find((el) => /^\d+\s+Panduan$/i.test(el.textContent.trim()));
        if (badgeEl) {
          badgeEl.textContent = `${faqList.querySelectorAll('.faq-item').length} Panduan`;
        }
      }

      // 7. Legal & Syarat (Pusat Bantuan + Modal override)
      const legalItems = items.filter((i) => i.section === 'legal');
      if (legalItems.length) {
        window.__anantaliaLegalCms = legalItems;
        if (isHelp && mainEl && !document.getElementById('cms-live-legal-section')) {
          const legalSection = buildCmsSectionContainer({
            id: 'cms-live-legal-section',
            kicker: 'Ketentuan & Kebijakan',
            heading: 'Syarat, Ketentuan & Informasi Legal',
            subtitle: '',
            items: legalItems,
            bg: '#FFFFFF',
          });
          mainEl.appendChild(legalSection);
        }
      }
      window.AnantaliaMotion?.refresh?.();
    } catch {
      // Graceful fallback to static HTML when API is unavailable
    }
  };

  const mountPublicContactForm = () => {
    if (!window.location.pathname.includes('pusat-bantuan')) return;
    if (document.getElementById('public-contact-form')) return;
    const host = document.querySelector('main');
    if (!host || !window.AnantaliaApi?.submitContactMessage) return;

    const section = document.createElement('section');
    section.style.cssText = 'max-width:760px;margin:2rem auto;padding:1.5rem;border:1px solid #d1d5db;border-radius:14px;background:#ffffff;';
    section.innerHTML = `
      <h2 style="margin:0 0 0.35rem;font-size:1.25rem;color:#202A2B;">Kirim Pesan ke Tim Anatalia Trans</h2>
      <p style="margin:0 0 1rem;font-size:0.92rem;color:#4b5563;">Ada pertanyaan armada, sewa, atau kerja sama? Pesan Anda langsung masuk ke Inbox Admin.</p>
      <form id="public-contact-form" style="display:grid;gap:0.75rem;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0.75rem;">
          <input name="senderName" type="text" required placeholder="Nama Lengkap *" style="padding:0.6rem 0.75rem;border:1px solid #d1d5db;border-radius:8px;" />
          <input name="senderEmail" type="email" required placeholder="Email *" style="padding:0.6rem 0.75rem;border:1px solid #d1d5db;border-radius:8px;" />
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0.75rem;">
          <input name="phone" type="text" placeholder="Nomor WhatsApp / Telepon" style="padding:0.6rem 0.75rem;border:1px solid #d1d5db;border-radius:8px;" />
          <select name="category" style="padding:0.6rem 0.75rem;border:1px solid #d1d5db;border-radius:8px;background:#fff;">
            <option value="general">Pertanyaan Umum</option>
            <option value="booking">Pemesanan &amp; Armada</option>
            <option value="pricing">Penawaran Harga</option>
            <option value="complaint">Keluhan Layanan</option>
            <option value="partnership">Kerja Sama / Korporat</option>
          </select>
        </div>
        <input name="subject" type="text" required placeholder="Subjek Pesan *" style="padding:0.6rem 0.75rem;border:1px solid #d1d5db;border-radius:8px;" />
        <textarea name="content" rows="4" required minlength="10" placeholder="Tulis detail pesan Anda (minimal 10 karakter) *" style="padding:0.6rem 0.75rem;border:1px solid #d1d5db;border-radius:8px;"></textarea>
        <input name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0;" />
        <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;">
          <button type="submit" style="padding:0.65rem 1.25rem;border:none;border-radius:8px;background:#079E98;color:#fff;font-weight:600;cursor:pointer;">Kirim Pesan</button>
          <span id="public-contact-status" style="font-size:0.88rem;color:#374151;"></span>
        </div>
      </form>
    `;
    host.appendChild(section);

    const form = section.querySelector('#public-contact-form');
    const statusEl = section.querySelector('#public-contact-status');
    const submitBtn = section.querySelector('button[type="submit"]');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const fd = new FormData(form);
      const payload = {
        senderName: String(fd.get('senderName') || '').trim(),
        senderEmail: String(fd.get('senderEmail') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        category: String(fd.get('category') || 'general'),
        subject: String(fd.get('subject') || '').trim(),
        content: String(fd.get('content') || '').trim(),
        website: String(fd.get('website') || ''),
      };
      if (!payload.senderName || !payload.senderEmail || payload.content.length < 10) {
        statusEl.textContent = 'Lengkapi nama, email valid, dan pesan minimal 10 karakter.';
        statusEl.style.color = '#b91c1c';
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim...';
      statusEl.textContent = '';
      try {
        await window.AnantaliaApi.submitContactMessage(payload);
        form.reset();
        statusEl.textContent = 'Pesan berhasil dikirim dan tercatat di sistem kami.';
        statusEl.style.color = '#065f46';
      } catch (err) {
        statusEl.textContent = err?.message || 'Gagal mengirim pesan. Silakan coba lagi.';
        statusEl.style.color = '#b91c1c';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Kirim Pesan';
      }
    });
  };
  const hydratePublicSiteConfig = async () => {
    if (!window.AnantaliaApi?.getPublicSiteConfig) return;
    try {
      const cfg = await window.AnantaliaApi.getPublicSiteConfig();
      if (!cfg || typeof cfg !== 'object') return;
      if (cfg.websiteTitle && document.title && !document.title.includes(cfg.companyName)) {
        document.title = cfg.websiteTitle;
      }
      if (cfg.whatsappNumber) {
        applyWhatsAppNumberToDom(cfg.whatsappNumber);
      }
      const cleanAddress = typeof cfg.address === 'string' ? cfg.address.trim() : '';
      if (cleanAddress && cleanAddress.toLowerCase() !== 'sleman, d.i. yogyakarta') {
        document.querySelectorAll('[data-site-address]').forEach((el) => {
          el.textContent = cleanAddress;
        });
      }
      const cleanEmail = typeof cfg.supportEmail === 'string' ? cfg.supportEmail.trim() : '';
      if (cleanEmail && cleanEmail.toLowerCase() !== 'info@anantaliatrans.com' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        document.querySelectorAll('[data-site-email]').forEach((el) => {
          el.textContent = cleanEmail;
          if (el.tagName === 'A') el.setAttribute('href', `mailto:${cleanEmail}`);
        });
      }
      const cleanHours = typeof cfg.businessHours === 'string' ? cfg.businessHours.trim() : '';
      if (cleanHours) {
        document.querySelectorAll('[data-site-hours]').forEach((el) => {
          el.textContent = cleanHours;
        });
      }
      const cleanIg = typeof cfg.instagramUrl === 'string' ? cfg.instagramUrl.trim() : '';
      if (/^https:\/\/(?:www\.)?instagram\.com\//i.test(cleanIg)) {
        document.querySelectorAll('[data-site-instagram]').forEach((el) => {
          el.setAttribute('href', cleanIg);
        });
      }
      const cleanTikTok = typeof cfg.tiktokUrl === 'string' ? cfg.tiktokUrl.trim() : '';
      if (/^https:\/\/(?:www\.)?tiktok\.com\//i.test(cleanTikTok)) {
        document.querySelectorAll('[data-site-tiktok]').forEach((el) => {
          el.setAttribute('href', cleanTikTok);
        });
      }
      if (cfg.maintenanceMode === true && !document.getElementById('public-maintenance-banner')) {
        const banner = document.createElement('div');
        banner.id = 'public-maintenance-banner';
        banner.setAttribute('role', 'status');
        banner.style.cssText = 'background:#153B3A;color:#FFFFFF;padding:0.75rem 1rem;text-align:center;font-size:0.875rem;border-bottom:2px solid #C4A46C;';
        banner.textContent = cfg.maintenanceMessage || 'Website sedang dalam pemeliharaan terjadwal. Silakan hubungi WhatsApp resmi kami.';
        document.body.prepend(banner);
      }
    } catch {
      // Safe fallback to static site configuration when API is unavailable
    }
  };

  const bindLegalModals = () => {
    const triggers = document.querySelectorAll('[data-legal-modal]');
    if (!triggers.length) return;
    const legalContent = {
      terms: {
        title: 'Syarat & Ketentuan Layanan',
        paragraphs: [
          'Pemesanan armada Anatalia Trans Dan Travel dikonfirmasi melalui WhatsApp resmi (+62 813-8333-3707) atau formulir katalog website setelah pengecekan ketersediaan unit dan jadwal.',
          'Tarif sewa mengikuti kesepakatan rute, durasi, jenis layanan (dengan pengemudi atau lepas kunci), serta komponen operasional (BBM, tol, parkir, dan akomodasi pengemudi untuk perjalanan luar kota).',
          'Perubahan jadwal atau pembatalan wajib diinformasikan kepada tim operasional sesegera mungkin agar penyesuaian armada dapat diproses dengan baik.',
        ],
      },
      privacy: {
        title: 'Kebijakan Privasi',
        paragraphs: [
          'Data yang Anda kirimkan melalui formulir pemesanan atau formulir kontak (seperti nama, nomor WhatsApp, email, dan detail penjemputan) hanya digunakan untuk memproses permintaan layanan transportasi Anda.',
          'Anatalia Trans Dan Travel tidak menjual atau membagikan data pribadi pelanggan kepada pihak ketiga di luar keperluan operasional penjemputan dan layanan pelanggan.',
          'Untuk permintaan pembaruan atau penghapusan data kontak Anda, silakan hubungi kami melalui WhatsApp resmi (+62 813-8333-3707) atau email resmi yang tercantum di footer.',
        ],
      },
    };

    const openLegalDialog = (kind) => {
      const content = legalContent[kind];
      if (!content) return;
      const cmsLegalList = Array.isArray(window.__anantaliaLegalCms) ? window.__anantaliaLegalCms : [];
      const cmsMatch = cmsLegalList.find((item) => {
        const key = `${item.slug || ''} ${item.title || ''}`.toLowerCase();
        return kind === 'terms' ? /syarat|ketentuan|terms/.test(key) : /privasi|privacy/.test(key);
      });
      document.getElementById('anantalia-legal-dialog')?.remove();
      const dialog = document.createElement('dialog');
      dialog.id = 'anantalia-legal-dialog';
      dialog.setAttribute('data-lenis-prevent', '');
      dialog.style.cssText = 'max-width:560px;width:calc(100% - 2rem);border:1px solid #DCE5E2;border-radius:16px;padding:0;background:#ffffff;color:#02201f;box-shadow:0 20px 50px rgba(2,32,31,0.25);';
      const header = document.createElement('div');
      header.style.cssText = 'padding:1.25rem 1.5rem;border-bottom:1px solid #DCE5E2;display:flex;align-items:center;justify-content:space-between;gap:1rem;background:#EAF6F4;';
      const titleEl = document.createElement('h2');
      titleEl.style.cssText = 'margin:0;font-size:1.1rem;font-weight:700;color:#006764;';
      titleEl.textContent = cmsMatch?.title || content.title;
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.dataset.closeLegal = 'true';
      closeBtn.setAttribute('aria-label', 'Tutup dialog');
      closeBtn.style.cssText = 'border:1px solid #DCE5E2;background:#fff;color:#02201f;border-radius:8px;padding:0.3rem 0.65rem;font-weight:600;cursor:pointer;';
      closeBtn.textContent = 'Tutup';
      header.append(titleEl, closeBtn);

      const bodyContainer = document.createElement('div');
      bodyContainer.style.cssText = 'padding:1.25rem 1.5rem;font-size:0.9rem;line-height:1.6;color:#3d4948;';
      if (cmsMatch?.body) {
        appendSanitizedCmsBody(bodyContainer, cmsMatch.body);
      } else {
        content.paragraphs.forEach((p) => {
          const pEl = document.createElement('p');
          pEl.style.cssText = 'margin:0 0 0.75rem;';
          pEl.textContent = p;
          bodyContainer.appendChild(pEl);
        });
      }
      const foot = document.createElement('p');
      foot.style.cssText = 'margin:0.75rem 0 0;font-size:0.8rem;color:#526765;';
      foot.textContent = 'Pool & Kantor Pusat: Jl. Taman Cendana Indah No.09 Blok B, Pengasinan, Kec. Gunung Sindur, Kab. Bogor, Jawa Barat 16340.';
      bodyContainer.appendChild(foot);
      dialog.append(header, bodyContainer);
      document.body.appendChild(dialog);
      const close = () => {
        if (dialog.open) dialog.close();
        dialog.remove();
      };
      dialog.querySelector('[data-close-legal]')?.addEventListener('click', close);
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) close();
      });
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        close();
      });
      dialog.showModal();
    };

    triggers.forEach((btn) => {
      btn.addEventListener('click', () => openLegalDialog(btn.getAttribute('data-legal-modal')));
    });
  };

  const bindExternalImageFallbacks = () => {
    const isSubpage = (window.location?.pathname || '').includes('/pages/');
    const fallbackSrc = isSubpage ? '../assets/placeholder-vehicle.svg' : './assets/placeholder-vehicle.svg';
    document.querySelectorAll('img[src*="lh3.googleusercontent.com"]').forEach((img) => {
      img.addEventListener('error', () => {
        if (!img.dataset.fallbackApplied) {
          img.dataset.fallbackApplied = 'true';
          img.src = fallbackSrc;
        }
      }, { once: true });
    });
  };

  const trackPublicPageView = () => {
    if (!window.AnantaliaApi?.recordPageView) return;
    const dnt = navigator.doNotTrack === '1' || window.doNotTrack === '1';
    if (dnt) return;
    let visitorToken = '';
    try {
      visitorToken = window.sessionStorage.getItem('anantalia_visitor_session') || '';
      if (!visitorToken) {
        visitorToken = typeof crypto?.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        window.sessionStorage.setItem('anantalia_visitor_session', visitorToken);
      }
    } catch {
      visitorToken = '';
    }
    const pagePath = window.location?.pathname || '/';
    void window.AnantaliaApi.recordPageView({ path: pagePath, visitorToken, dnt: false });
  };

  const runPublicIntegrations = () => {
    bindLegalModals();
    bindExternalImageFallbacks();
    void hydratePublicSiteConfig();
    void hydratePublicCmsContent();
    mountPublicContactForm();
    trackPublicPageView();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runPublicIntegrations, { once: true });
  } else {
    runPublicIntegrations();
  }
})();
