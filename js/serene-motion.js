(() => {
  'use strict';

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopFineQuery = window.matchMedia('(pointer: fine) and (min-width: 1024px)');

  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const hasLenis = typeof window.Lenis === 'function';

  let lenisInstance = null;
  let lenisTickerFn = null;
  let scrollPauseDepth = 0;
  let initialized = false;
  let gsapMatchMedia = null;

  const isReducedMotion = () => reducedMotionQuery.matches;
  const shouldUseLenis = () => hasLenis && !isReducedMotion() && desktopFineQuery.matches;

  const revealAllImmediately = () => {
    document.querySelectorAll('.reveal-on-scroll').forEach((el) => {
      el.classList.add('is-visible');
      el.style.opacity = '';
      el.style.transform = '';
    });
  };

  const destroyLenis = () => {
    if (lenisTickerFn && hasGsap) {
      window.gsap.ticker.remove(lenisTickerFn);
      lenisTickerFn = null;
    }
    if (lenisInstance) {
      lenisInstance.destroy();
      lenisInstance = null;
    }
    document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped', 'lenis-scrolling');
  };

  const initLenis = () => {
    if (!shouldUseLenis()) {
      destroyLenis();
      return;
    }
    if (lenisInstance) return;

    lenisInstance = new window.Lenis({
      lerp: 0.1,
      duration: 1.05,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1,
      anchors: false,
    });

    if (hasGsap) {
      lenisInstance.on('scroll', window.ScrollTrigger.update);
      lenisTickerFn = (time) => {
        if (lenisInstance) lenisInstance.raf(time * 1000);
      };
      window.gsap.ticker.add(lenisTickerFn);
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const rafLoop = (time) => {
        if (!lenisInstance) return;
        lenisInstance.raf(time);
        window.requestAnimationFrame(rafLoop);
      };
      window.requestAnimationFrame(rafLoop);
    }

    if (scrollPauseDepth > 0) {
      lenisInstance.stop();
    }
  };

  const pauseScroll = () => {
    scrollPauseDepth += 1;
    if (lenisInstance) lenisInstance.stop();
  };

  const resumeScroll = () => {
    scrollPauseDepth = Math.max(0, scrollPauseDepth - 1);
    if (scrollPauseDepth === 0 && lenisInstance) {
      lenisInstance.start();
    }
  };

  const scrollTo = (target, options = {}) => {
    const offset = typeof options.offset === 'number' ? options.offset : -88;
    const immediate = isReducedMotion() || Boolean(options.immediate);

    if (lenisInstance && !immediate) {
      lenisInstance.scrollTo(target, {
        offset: target === 0 ? 0 : offset,
        duration: typeof options.duration === 'number' ? options.duration : 0.95,
      });
      return;
    }

    if (target === 0) {
      window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
      return;
    }

    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (el && typeof el.getBoundingClientRect === 'function') {
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY + offset);
      window.scrollTo({ top, behavior: immediate ? 'auto' : 'smooth' });
    }
  };

  const refresh = () => {
    if (hasGsap && !isReducedMotion()) {
      window.ScrollTrigger.refresh();
    }
  };

  const animateBatch = (container, options = {}) => {
    if (!container) return;
    const selector = options.selector || ':scope > *';
    const targets = Array.from(container.querySelectorAll(selector)).filter((el) => {
      if (el.hidden || el.classList.contains('hidden')) return false;
      return true;
    });
    if (!targets.length) return;

    if (!hasGsap || isReducedMotion()) {
      targets.forEach((el) => {
        el.style.opacity = '';
        el.style.transform = '';
      });
      return;
    }

    const gsap = window.gsap;
    const isFast = Boolean(options.fast);
    // Keep large filter results snappy by capping total stagger spread.
    const maxSpread = isFast ? 0.22 : 0.35;
    const perItem = isFast ? 0.032 : 0.06;
    const staggerAmount = Math.min(maxSpread, Math.max(0.06, targets.length * perItem));

    gsap.killTweensOf(targets);
    gsap.fromTo(
      targets,
      { autoAlpha: 0, y: isFast ? 12 : 18 },
      {
        autoAlpha: 1,
        y: 0,
        duration: isFast ? 0.32 : 0.52,
        ease: 'power3.out',
        stagger: targets.length > 1 ? { amount: staggerAmount, from: 'start' } : 0,
        overwrite: 'auto',
        clearProps: 'transform,opacity,visibility',
      }
    );

    window.requestAnimationFrame(() => refresh());
  };

  const bindAnchorLinks = () => {
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.querySelector(hash);
      if (!target) return;
      event.preventDefault();
      scrollTo(target, { offset: -88 });
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', hash);
      }
    });
  };

  const bindDialogScrollSync = () => {
    const syncDialogState = () => {
      const openNativeDialog = document.querySelector('dialog[open]');
      const openCityModal = document.querySelector('#selected-city-modal:not(.hidden)');
      const hasOpenModal = Boolean(openNativeDialog || openCityModal);
      if (hasOpenModal && scrollPauseDepth === 0) {
        pauseScroll();
      } else if (!hasOpenModal && scrollPauseDepth > 0) {
        scrollPauseDepth = 0;
        if (lenisInstance) lenisInstance.start();
      }
    };

    const observer = new MutationObserver(syncDialogState);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open', 'class'],
    });
  };

  const setupStickyHeader = () => {
    const header = document.querySelector('body > header');
    if (!header) return;

    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 36);
    };

    if (hasGsap) {
      window.ScrollTrigger.create({
        start: 36,
        end: 'max',
        onEnter: () => header.classList.add('is-scrolled'),
        onLeaveBack: () => header.classList.remove('is-scrolled'),
      });
    } else {
      window.addEventListener('scroll', updateHeader, { passive: true });
    }
    updateHeader();
  };

  const setupGsapChoreography = () => {
    if (!hasGsap || isReducedMotion()) {
      revealAllImmediately();
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add('motion-gsap-ready');

    // 1. Hero entrance choreography (keep LCP hero image immediately visible).
    document.querySelectorAll('[data-motion-hero]').forEach((heroGroup) => {
      const items = Array.from(heroGroup.children).filter(
        (el) => !el.classList.contains('hidden') && !el.hasAttribute('hidden')
      );
      if (!items.length) return;
      gsap.fromTo(
        items,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.56,
          stagger: 0.065,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    });

    // 2. Staggered card grids via ScrollTrigger.batch.
    document.querySelectorAll('[data-motion-stagger]').forEach((grid) => {
      const cards = Array.from(grid.children).filter(
        (el) => !el.classList.contains('hidden') && !el.hasAttribute('hidden')
      );
      if (!cards.length) return;

      // Ensure parent reveal container does not mask staggered children.
      const parentReveal = grid.closest('.reveal-on-scroll');
      if (parentReveal) {
        parentReveal.classList.add('is-visible');
      }

      gsap.set(cards, { opacity: 0, y: 18 });
      ScrollTrigger.batch(cards, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.52,
            stagger: 0.065,
            ease: 'power3.out',
            overwrite: 'auto',
            clearProps: 'transform,opacity',
          });
        },
      });
    });

    // 3. Remaining section reveals (.reveal-on-scroll).
    document.querySelectorAll('.reveal-on-scroll').forEach((section) => {
      if (section.classList.contains('is-visible')) return;
      const rect = section.getBoundingClientRect();
      const alreadyInView = rect.top < window.innerHeight * 0.92;
      if (alreadyInView) {
        section.classList.add('is-visible');
        gsap.fromTo(
          section,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
        return;
      }

      gsap.fromTo(
        section,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.58,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          onStart: () => section.classList.add('is-visible'),
          onComplete: () => section.classList.add('is-visible'),
          scrollTrigger: {
            trigger: section,
            start: 'top 92%',
            once: true,
            fastScrollEnd: true,
            onEnter: () => section.classList.add('is-visible'),
          },
        }
      );
    });

    // 4. Subtle desktop micro-parallax (10-24px, GPU transform only).
    gsapMatchMedia = gsap.matchMedia();
    gsapMatchMedia.add('(min-width: 1024px) and (pointer: fine)', () => {
      document.querySelectorAll('[data-parallax]').forEach((el) => {
        const rawOffset = Number.parseFloat(el.getAttribute('data-parallax') || '0');
        if (!Number.isFinite(rawOffset) || rawOffset === 0) return;

        const isImage = el.tagName === 'IMG';
        const isHeroBadge = el.hasAttribute('data-parallax-hero');
        const triggerEl = isHeroBadge
          ? el.closest('section') || el.parentElement
          : el.parentElement || el;

        if (isImage) {
          // Slight overscan keeps edges covered while parallax shifts inside overflow-hidden frame.
          gsap.fromTo(
            el,
            { y: -rawOffset * 0.5, scale: 1.07 },
            {
              y: rawOffset * 0.5,
              scale: 1.07,
              ease: 'none',
              scrollTrigger: {
                trigger: triggerEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.65,
              },
            }
          );
        } else {
          gsap.fromTo(
            el,
            { y: 0 },
            {
              y: rawOffset,
              ease: 'none',
              scrollTrigger: {
                trigger: triggerEl,
                start: isHeroBadge ? 'top top' : 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        }
      });

      document.querySelectorAll('.ambient-orb').forEach((orb, idx) => {
        const host = orb.closest('section') || orb.parentElement;
        if (!host) return;
        const shift = idx % 2 === 0 ? -22 : 18;
        gsap.to(orb, {
          y: shift,
          ease: 'none',
          scrollTrigger: {
            trigger: host,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.9,
          },
        });
      });

      return () => {
        document.querySelectorAll('[data-parallax]').forEach((el) => {
          gsap.set(el, { clearProps: 'transform' });
        });
      };
    });

    window.addEventListener('load', () => refresh(), { once: true });
  };

  const handleMediaChange = () => {
    if (isReducedMotion()) {
      destroyLenis();
      if (gsapMatchMedia) {
        gsapMatchMedia.revert();
        gsapMatchMedia = null;
      }
      if (hasGsap) {
        window.ScrollTrigger.getAll().forEach((st) => st.kill());
      }
      document.documentElement.classList.remove('motion-gsap-ready');
      revealAllImmediately();
      return;
    }
    initLenis();
    refresh();
  };

  const init = () => {
    if (initialized) return;
    initialized = true;

    bindAnchorLinks();
    bindDialogScrollSync();
    setupStickyHeader();

    if (isReducedMotion()) {
      revealAllImmediately();
    } else {
      initLenis();
      setupGsapChoreography();
    }

    reducedMotionQuery.addEventListener('change', handleMediaChange);
    desktopFineQuery.addEventListener('change', handleMediaChange);
  };

  window.AnantaliaMotion = Object.freeze({
    init,
    refresh,
    animateBatch,
    scrollTo,
    pauseScroll,
    resumeScroll,
    isLenisActive: () => Boolean(lenisInstance),
    isActive: () => hasGsap && !isReducedMotion(),
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
