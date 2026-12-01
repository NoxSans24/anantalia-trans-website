(() => {
  'use strict';

  const getImageDimensions = (img) => {
    const w = img?.naturalWidth || img?.width || 1200;
    const h = img?.naturalHeight || img?.height || 800;
    // Scale up small vector/thumbnail dimensions so PhotoSwipe zoom stays crisp.
    if (w < 600 && h < 600) {
      const ratio = h > 0 ? w / h : 1.5;
      return { width: 1200, height: Math.round(1200 / ratio) };
    }
    return { width: w, height: h };
  };

  const openLightbox = (items, index = 0) => {
    if (typeof window.PhotoSwipe !== 'function' || !Array.isArray(items) || !items.length) {
      return null;
    }

    const activeDialog = document.querySelector('dialog[open]');
    const appendToEl = activeDialog || document.body;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pswp = new window.PhotoSwipe({
      dataSource: items,
      index,
      appendToEl,
      bgOpacity: 0.9,
      showHideAnimationType: reducedMotion ? 'none' : 'fade',
      wheelToZoom: true,
      pinchToClose: true,
      closeOnVerticalDrag: true,
      padding: { top: 24, bottom: 24, left: 20, right: 20 },
    });

    // Prevent Escape from closing the underlying native <dialog> while PhotoSwipe is open.
    const preventDialogCancel = (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      pswp.close();
    };

    window.__anantaliaLightboxOpen = true;
    window.AnantaliaMotion?.pauseScroll?.();
    if (activeDialog) {
      activeDialog.addEventListener('cancel', preventDialogCancel, true);
    }

    pswp.on('destroy', () => {
      window.__anantaliaLightboxOpen = false;
      if (activeDialog) {
        activeDialog.removeEventListener('cancel', preventDialogCancel, true);
      }
      window.AnantaliaMotion?.resumeScroll?.();
    });

    pswp.init();
    return pswp;
  };

  const bindZoomImage = (img, getItemsFn) => {
    if (!img || img.dataset.lightboxBound === 'true') return;
    img.dataset.lightboxBound = 'true';
    img.setAttribute('data-zoomable-image', 'true');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    if (!img.getAttribute('aria-label')) {
      img.setAttribute('aria-label', `Perbesar foto: ${img.alt || 'gambar'}`);
    }

    const triggerOpen = (event) => {
      if (img.hidden) return;
      const src = img.currentSrc || img.getAttribute('src');
      if (!src) return;
      event.preventDefault();
      event.stopPropagation();
      const payload = typeof getItemsFn === 'function' ? getItemsFn(img) : null;
      if (payload?.items?.length) {
        openLightbox(payload.items, payload.index || 0);
        return;
      }
      const { width, height } = getImageDimensions(img);
      openLightbox([{ src, width, height, alt: img.alt || '' }], 0);
    };

    img.addEventListener('click', triggerOpen);
    img.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        triggerOpen(event);
      }
    });
  };

  const initPageLightboxes = () => {
    // 1. Single modal preview images (Armada & Layanan detail dialogs).
    ['vehicle-detail-image', 'service-detail-image'].forEach((id) => {
      const img = document.getElementById(id);
      if (img) bindZoomImage(img);
    });

    // 2. Gallery images explicitly marked with data-lightbox-gallery="<group>".
    const groups = new Map();
    document.querySelectorAll('img[data-lightbox-gallery]').forEach((img) => {
      const groupName = img.getAttribute('data-lightbox-gallery') || 'default';
      if (!groups.has(groupName)) groups.set(groupName, []);
      groups.get(groupName).push(img);
    });

    groups.forEach((imgs) => {
      imgs.forEach((img, index) => {
        bindZoomImage(img, () => ({
          index,
          items: imgs
            .filter((el) => !el.hidden && (el.currentSrc || el.getAttribute('src')))
            .map((el) => {
              const { width, height } = getImageDimensions(el);
              return {
                src: el.currentSrc || el.getAttribute('src'),
                width,
                height,
                alt: el.alt || '',
              };
            }),
        }));
      });
    });
  };

  window.AnantaliaLightbox = Object.freeze({
    open: openLightbox,
    init: initPageLightboxes,
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPageLightboxes, { once: true });
  } else {
    initPageLightboxes();
  }
})();
