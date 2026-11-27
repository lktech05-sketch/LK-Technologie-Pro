(() => {
  const languageButtons = [...document.querySelectorAll('#language [data-lang]')];
  const defaultLanguage = document.documentElement.lang;
  const storageKey = 'nova-site-lang';
  const description = document.querySelector('meta[name="description"]');
  const defaultTitle = document.title;
  const defaultDescription = description?.content;

  const translatedText = [...document.querySelectorAll('[data-i18n]')].map(element => ({
    element,
    key: element.dataset.i18n,
    original: element.textContent
  }));
  const translatedAttributes = [
    ['data-i18n-label', 'aria-label'],
    ['data-i18n-alt', 'alt']
  ].flatMap(([dataAttribute, attribute]) =>
    [...document.querySelectorAll(`[${dataAttribute}]`)].map(element => ({
      element,
      attribute,
      key: element.getAttribute(dataAttribute),
      original: element.getAttribute(attribute)
    }))
  );
  const whatsappLinks = [...document.querySelectorAll('a[data-whatsapp]')].map(element => ({
    element,
    key: element.dataset.whatsapp === 'purchase' ? 'waPurchase' : 'waInquiry',
    original: element.getAttribute('href')
  }));

  const tutorialPlayer = document.querySelector('#tutorial-player');
  const tutorialTitle = document.querySelector('#tutorial-title');
  const tutorialLinks = [...document.querySelectorAll('a[data-tutorial]')];
  let currentTutorial = tutorialLinks.find(link => link.getAttribute('aria-current') === 'true');
  const updateTutorialTitle = () => {
    const label = currentTutorial?.querySelector('[data-tutorial-label]');
    if (tutorialTitle && label) {
      tutorialTitle.textContent = label.textContent.trim();
    }
  };

  const gallery = document.querySelector('#gallery-dialog');
  const galleryImage = gallery?.querySelector('img');
  let galleryTrigger;
  const updateGalleryImageLabel = () => {
    if (galleryImage && galleryTrigger) {
      galleryImage.alt = galleryTrigger.querySelector('.screen-label span')?.textContent.trim() ?? '';
    }
  };

  function selectLanguage(language) {
    if (!languageButtons.some(button => button.dataset.lang === language)) return false;

    const copy = window.NOVA_COPY?.[language];
    if (!copy && language !== defaultLanguage) return false;

    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = copy?.pageTitle ?? defaultTitle;
    if (description) description.content = copy?.pageDescription ?? defaultDescription;

    for (const { element, key, original } of translatedText) {
      element.textContent = copy?.[key] ?? original;
    }
    for (const { element, attribute, key, original } of translatedAttributes) {
      const value = copy?.[key] ?? original;
      if (value === null) element.removeAttribute(attribute);
      else element.setAttribute(attribute, value);
    }
    for (const { element, key, original } of whatsappLinks) {
      const message = copy?.[key];
      const destination = message
        ? `https://wa.me/213672477480?text=${encodeURIComponent(message)}`
        : original;
      if (destination) element.setAttribute('href', destination);
    }
    for (const button of languageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === language));
    }
    updateTutorialTitle();
    updateGalleryImageLabel();
    return true;
  }

  let storedLanguage;
  try {
    storedLanguage = localStorage.getItem(storageKey);
  } catch {
    // The language controls still work when storage is unavailable.
  }
  if (!selectLanguage(storedLanguage)) selectLanguage(defaultLanguage);

  for (const button of languageButtons) {
    button.addEventListener('click', () => {
      const language = button.dataset.lang;
      if (!selectLanguage(language)) return;
      try {
        localStorage.setItem(storageKey, language);
      } catch {
        // The current selection applies for the rest of the page visit.
      }
    });
  }

  if (galleryImage && typeof gallery.showModal === 'function') {
    for (const button of document.querySelectorAll('button[data-gallery-image]')) {
      button.addEventListener('click', () => {
        galleryTrigger = button;
        updateGalleryImageLabel();
        galleryImage.src = button.dataset.galleryImage;
        gallery.showModal();
      });
    }
    gallery.querySelector('[data-close-gallery]')?.addEventListener('click', () => gallery.close());
    gallery.addEventListener('click', event => {
      if (event.target === gallery) gallery.close();
    });
    gallery.addEventListener('close', () => {
      galleryImage.removeAttribute('src');
      galleryTrigger?.focus();
      galleryTrigger = null;
    });
  }

  if (tutorialPlayer instanceof HTMLVideoElement) {
    for (const link of tutorialLinks) {
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 ||
            event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        event.preventDefault();
        if (currentTutorial !== link) {
          currentTutorial?.removeAttribute('aria-current');
          currentTutorial = link;
          link.setAttribute('aria-current', 'true');
          tutorialPlayer.poster = link.dataset.poster ?? '';
          tutorialPlayer.src = link.href;
          updateTutorialTitle();
        }
        if (event.detail > 0) tutorialPlayer.scrollIntoView({ block: 'nearest' });
        tutorialPlayer.play().catch(() => {
          // The video controls remain available when the browser denies playback.
        });
      });
    }
  }
})();
