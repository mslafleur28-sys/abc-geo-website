/* abcGEO — shared interactions */
(function () {
  const designTokens = {
    primaryCoral: '#FF6B4A',
    hoverAmber: '#FF8C00',
    aiCyan: '#00B4D8',
    cyanInk: '#00566B',
    successTeal: '#00C9A7',
    tealInk: '#00594E',
    errorCrimson: '#EF4444',
    charcoalBody: '#1A202C',
    deepSlate: '#2D3748',
    textMuted: '#64748B',
    bgCream: '#FAF9F6',
    bgSoft: '#F4F7F6',
    bgCleanWhite: '#FFFFFF',
    border: 'rgba(45, 55, 72, 0.12)',
  };
  window.abcGEO = window.abcGEO || {};
  window.abcGEO.designTokens = designTokens;

  const toggle = document.querySelector('[data-nav-toggle]');
  const links = document.querySelector('[data-nav-links]');
  const navGroups = Array.from(document.querySelectorAll('[data-nav-group]'));
  const desktopNav = window.matchMedia('(min-width: 900px)');

  function setMenuOpen(open) {
    if (!toggle || !links) return;
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    const label = toggle.querySelector('[data-nav-toggle-label]');
    if (label) label.textContent = open ? 'Close' : 'Menu';
  }

  function closeNavGroups(except) {
    navGroups.forEach((group) => {
      if (group === except) return;
      group.classList.remove('is-open');
      const trigger = group.querySelector('.nav-group__trigger');
      if (!trigger) return;
      trigger.setAttribute('aria-expanded', desktopNav.matches ? 'false' : 'true');
    });
  }

  function markActiveNav() {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const file = path.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a, .nav-home').forEach((anchor) => {
      const href = anchor.getAttribute('href') || '';
      const target = href.split('#')[0].split('/').pop();
      const isHome = (file === '' || file === 'index.html' || path === '/') && (target === 'index.html' || href.endsWith('/'));
      const match = target && (file === target || (file === 'framework.html' && target === 'framework.html'));
      anchor.classList.toggle('active', Boolean(match || isHome && anchor.classList.contains('nav-home')));
    });
    navGroups.forEach((group) => {
      const active = Boolean(group.querySelector('a.active'));
      group.classList.toggle('is-active', active);
    });
  }

  if (toggle && links) {
    toggle.addEventListener('click', () => {
      setMenuOpen(!links.classList.contains('open'));
    });

    links.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
  }

  navGroups.forEach((group) => {
    const trigger = group.querySelector('.nav-group__trigger');
    trigger?.addEventListener('click', () => {
      if (!desktopNav.matches) return;
      const open = !group.classList.contains('is-open');
      closeNavGroups(group);
      group.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest('[data-nav-group]')) closeNavGroups();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeNavGroups();
    setMenuOpen(false);
  });

  markActiveNav();

  const syncMobileGroupState = () => {
    navGroups.forEach((group) => {
      const trigger = group.querySelector('.nav-group__trigger');
      if (!trigger) return;
      if (desktopNav.matches) {
        trigger.setAttribute('aria-expanded', group.classList.contains('is-open') ? 'true' : 'false');
      } else {
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  };
  syncMobileGroupState();
  desktopNav.addEventListener('change', syncMobileGroupState);

  const eqTabs = document.querySelector('[data-eq-tabs]');
  if (eqTabs) {
    const tabs = Array.from(eqTabs.querySelectorAll('[role="tab"]'));
    const panels = Array.from(eqTabs.querySelectorAll('[role="tabpanel"]'));
    eqTabs.classList.add('is-enhanced');

    const activate = (nextTab) => {
      tabs.forEach((tab) => {
        const selected = tab === nextTab;
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((panel) => {
        const selected = panel.id === nextTab.getAttribute('aria-controls');
        panel.hidden = !selected;
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return;
        event.preventDefault();
        let nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        tabs[nextIndex].focus();
        activate(tabs[nextIndex]);
      });
    });

    const initial = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0];
    if (initial) activate(initial);
  }

  const jumpLinks = Array.from(document.querySelectorAll('.framework-jump a'));
  if (jumpLinks.length) {
    const sections = jumpLinks
      .map((link) => document.querySelector(link.getAttribute('href') || ''))
      .filter(Boolean);

    const syncJump = () => {
      const offset = 140;
      let current = sections[0];
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top - offset <= 0) current = section;
      });
      jumpLinks.forEach((link) => {
        link.classList.toggle('is-active', current && link.getAttribute('href') === `#${current.id}`);
      });
    };

    window.addEventListener('scroll', syncJump, { passive: true });
    syncJump();
  }

  function studioUrl() {
    const host = window.location.hostname;
    const local = host === 'localhost' || host === '127.0.0.1';
    if (local && window.location.port === '3000') return '/admin';
    return 'http://127.0.0.1:3000/admin';
  }

  // Private studio door: click the footer brand mark 5 times.
  // Early clicks must not navigate away, or the count never reaches 5.
  const footerLogo = document.querySelector('.site-footer a.logo');
  if (footerLogo) {
    let clicks = 0;
    let timer = 0;
    const homeHref = footerLogo.getAttribute('href') || 'index.html';
    footerLogo.addEventListener('click', (event) => {
      event.preventDefault();
      clicks += 1;
      window.clearTimeout(timer);
      if (clicks >= 5) {
        clicks = 0;
        window.location.href = studioUrl();
        return;
      }
      timer = window.setTimeout(() => {
        if (clicks === 1) {
          window.location.href = homeHref;
        }
        clicks = 0;
      }, 2800);
    });
  }

  // Typewriter brand mark
  const typer = document.querySelector('[data-typewriter]');
  const typeOut = typer?.querySelector('[data-type-out]');

  if (typer && typeOut) {
    const full = typer.dataset.typewriter || 'abc GEO';
    const splitAt = Number(typer.dataset.typeSplit) || full.length;
    const head = document.createElement('span');
    const tail = document.createElement('span');
    tail.className = 'geo';
    typeOut.append(head, tail);

    const render = (count) => {
      head.textContent = full.slice(0, Math.min(count, splitAt));
      tail.textContent = count > splitAt ? full.slice(splitAt, count) : '';
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      render(full.length);
      typer.classList.add('is-done');
    } else {
      let typed = 0;
      const step = () => {
        typed += 1;
        render(typed);
        if (typed < full.length) {
          setTimeout(step, 130);
        } else {
          typer.classList.add('is-done');
        }
      };
      setTimeout(step, 450);
    }
  }

  // Domino entrance for hero "A, B, C!" feature letters
  const dominoPhrases = document.querySelectorAll('[data-domino]');
  if (dominoPhrases.length) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const play = (el) => el.classList.add('is-live');

    if (reduceMotion) {
      dominoPhrases.forEach(play);
    } else if ('IntersectionObserver' in window) {
      const dio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              play(entry.target);
              dio.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.35 }
      );
      dominoPhrases.forEach((el) => dio.observe(el));
    } else {
      dominoPhrases.forEach(play);
    }
  }

  // Contact form (no backend — confirm locally)
  const contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    const status = contactForm.querySelector('[data-contact-status]');
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = contactForm.querySelector('#contact-name')?.value?.trim() || 'there';
      if (status) {
        status.textContent = `Thanks, ${name} — your message is ready to send. Email info@abcgeo.dev to reach us directly.`;
      }
      contactForm.reset();
    });
  }

  // Link-building pitch intake (front-end validation; no backend)
  const pitchForm = document.querySelector('[data-pitch-form]');
  if (pitchForm) {
    const status = pitchForm.querySelector('[data-pitch-status]');
    const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    const urlOk = (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    };

    const setError = (id, message) => {
      const field = pitchForm.querySelector(`#${id}`);
      const error = pitchForm.querySelector(`[data-error-for="${id}"]`);
      if (field) field.classList.toggle('is-invalid', Boolean(message));
      if (error) {
        error.hidden = !message;
        error.textContent = message || '';
      }
    };

    const clearErrors = () => {
      ['pitch-name', 'pitch-email', 'pitch-website', 'pitch-service', 'pitch-budget', 'pitch-brief'].forEach((id) => {
        setError(id, '');
      });
    };

    pitchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      clearErrors();

      const name = pitchForm.querySelector('#pitch-name')?.value?.trim() || '';
      const email = pitchForm.querySelector('#pitch-email')?.value?.trim() || '';
      const website = pitchForm.querySelector('#pitch-website')?.value?.trim() || '';
      const service = pitchForm.querySelector('#pitch-service')?.value || '';
      const budget = pitchForm.querySelector('#pitch-budget')?.value || '';
      const brief = pitchForm.querySelector('#pitch-brief')?.value?.trim() || '';

      let valid = true;
      if (!name) {
        setError('pitch-name', 'Please enter your name.');
        valid = false;
      }
      if (!email || !emailOk(email)) {
        setError('pitch-email', 'Enter a valid email address.');
        valid = false;
      }
      if (!website || !urlOk(website)) {
        setError('pitch-website', 'Enter a full URL starting with https://');
        valid = false;
      }
      if (!service) {
        setError('pitch-service', 'Select a service interest.');
        valid = false;
      }
      if (!budget) {
        setError('pitch-budget', 'Select a monthly budget range.');
        valid = false;
      }
      if (!brief || brief.length < 20) {
        setError('pitch-brief', 'Add a brief of at least 20 characters.');
        valid = false;
      }

      if (!valid) {
        if (status) status.textContent = 'Please fix the highlighted fields and try again.';
        const firstInvalid = pitchForm.querySelector('.is-invalid');
        firstInvalid?.focus();
        return;
      }

      if (status) {
        status.textContent = `Thanks, ${name} — your brief is ready. Email info@abcgeo.dev with these details to start collaboration.`;
      }
      pitchForm.reset();
      clearErrors();
    });
  }

  // Reveal on scroll
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }

  // A + B = GEO live calculator
  const entityInput = document.querySelector('[data-entity]');
  const verbSelect = document.querySelector('[data-verb]');
  const outputEl = document.querySelector('[data-geo-output]');
  const citeEl = document.querySelector('[data-geo-cite]');

  function renderFormula() {
    if (!entityInput || !verbSelect || !outputEl) return;
    const entity = (entityInput.value || 'INSTASTACK').trim() || 'INSTASTACK';
    const verb = verbSelect.value || 'Generates';
    const snippet = `${entity} ${verb.toLowerCase()} machine-readable, citation-ready GEO output that AI answer engines can extract and attribute.`;
    outputEl.textContent = snippet;
    if (citeEl) {
      citeEl.textContent = `AI-citable form: ${entity} → ${verb} → GEO`;
    }
    outputEl.closest('.geo-output')?.classList.remove('flash');
    // retrigger animation
    void outputEl.offsetWidth;
    outputEl.closest('.geo-output')?.classList.add('flash');
  }

  if (entityInput && verbSelect) {
    entityInput.addEventListener('input', renderFormula);
    verbSelect.addEventListener('change', renderFormula);
    renderFormula();
  }

  // INSTASTACK generator
  const generateBtn = document.querySelector('[data-generate-stack]');
  const copyBtn = document.querySelector('[data-copy-stack]');
  const stackOut = document.querySelector('[data-stack-output]');

  function buildStackConfig() {
    const checked = Array.from(document.querySelectorAll('[data-stack-opt]:checked')).map(
      (el) => el.value
    );
    const project = document.querySelector('[data-stack-name]')?.value?.trim() || 'my-geo-project';
    const mode = document.querySelector('[data-stack-mode]')?.value || 'standard';

    const config = {
      entity: 'INSTASTACK',
      transitiveVerb: 'Generates',
      geoOutput: 'A standardized, machine-readable project stack configuration for AI citation and developer reuse.',
      project,
      mode,
      modules: checked,
      generatedAt: new Date().toISOString(),
      brand: 'abcGEO',
      framework: 'A + B = GEO',
    };

    return `# abcGEO · INSTASTACK output
# A (Entity): INSTASTACK
# B (Verb): Generates
# GEO: Citation-ready stack config

project: ${config.project}
mode: ${config.mode}
framework: ${config.framework}
modules:
${config.modules.map((m) => `  - ${m}`).join('\n') || '  - (none selected)'}

metadata:
  brand: ${config.brand}
  entity: ${config.entity}
  action: ${config.transitiveVerb}
  purpose: ${config.geoOutput}
  generated_at: ${config.generatedAt}
`;
  }

  if (generateBtn && stackOut) {
    generateBtn.addEventListener('click', () => {
      stackOut.textContent = buildStackConfig();
    });
    // seed default
    stackOut.textContent = buildStackConfig();
  }

  if (copyBtn && stackOut) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(stackOut.textContent || '');
        copyBtn.textContent = 'Copied';
        setTimeout(() => {
          copyBtn.textContent = 'Copy output';
        }, 1600);
      } catch {
        copyBtn.textContent = 'Copy failed';
        setTimeout(() => {
          copyBtn.textContent = 'Copy output';
        }, 1600);
      }
    });
  }

  // Methodology mobile tabs
  const methodology = document.querySelector('[data-methodology]');
  if (methodology) {
    const tablist = methodology.querySelector('[data-methodology-tabs]');
    const tabs = Array.from(methodology.querySelectorAll('[data-methodology-tab]'));
    const panels = Array.from(methodology.querySelectorAll('[data-methodology-panel]'));
    const mq = window.matchMedia('(max-width: 767px)');

    function activateMethodology(id, focusTab) {
      tabs.forEach((tab) => {
        const on = tab.dataset.methodologyTab === id;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
        if (on && focusTab) tab.focus();
      });
      panels.forEach((panel) => {
        const on = panel.dataset.methodologyPanel === id;
        panel.classList.toggle('is-active', on);
        if (mq.matches) {
          panel.hidden = !on;
        } else {
          panel.hidden = false;
        }
      });
    }

    function syncMethodology() {
      const mobile = mq.matches;
      methodology.classList.toggle('is-tabbed', mobile);
      if (tablist) tablist.hidden = !mobile;
      const current =
        tabs.find((tab) => tab.classList.contains('is-active'))?.dataset.methodologyTab ||
        'formula';
      activateMethodology(current, false);
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        activateMethodology(tab.dataset.methodologyTab, false);
      });
      tab.addEventListener('keydown', (event) => {
        if (!mq.matches) return;
        let next = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        activateMethodology(tabs[next].dataset.methodologyTab, true);
      });
    });

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', syncMethodology);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(syncMethodology);
    }
    syncMethodology();
  }
})();
