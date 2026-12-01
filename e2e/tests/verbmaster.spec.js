const { test, expect } = require('@playwright/test');

const SAMPLE_VERBS = [
  { idVerb: 1, nameVerb: 'be', present: 'be', past: 'was/were', participle: 'been', future: 'will be', translation: 'ser, estar', irregular: true, level: 'comun' },
  { idVerb: 2, nameVerb: 'go', present: 'go', past: 'went', participle: 'gone', future: 'will go', translation: 'ir', irregular: true, level: 'comun' },
  { idVerb: 3, nameVerb: 'work', present: 'work', past: 'worked', participle: 'worked', future: 'will work', translation: 'trabajar', irregular: false, level: 'comun' },
  { idVerb: 4, nameVerb: 'speak', present: 'speak', past: 'spoke', participle: 'spoken', future: 'will speak', translation: 'hablar', irregular: true, level: 'intermedio' },
  { idVerb: 5, nameVerb: 'write', present: 'write', past: 'wrote', participle: 'written', future: 'will write', translation: 'escribir', irregular: true, level: 'intermedio' },
];

async function stubBackendApis(page, { delayVerbsMs = 0 } = {}) {
  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/api/Verbs')) {
      if (delayVerbsMs > 0) await new Promise((r) => setTimeout(r, delayVerbsMs));
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SAMPLE_VERBS),
      });
    }
    if (url.includes('/api/Sentences')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 1, verbId: 2, verbName: 'go', sentence: 'We [GAP] to school.', correctWord: 'go', translation: 'Vamos a la escuela.' },
        ]),
      });
    }
    if (url.includes('/api/dictionary/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    }
    if (url.includes('/api/learning-events')) {
      return route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}' });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
}

function encodeUser(userObj) {
  return Buffer.from(encodeURIComponent(JSON.stringify(userObj)), 'utf8').toString('base64');
}

test.describe('VerbMaster Frontend E2E', () => {
  test('PWA manifest, Service Worker, and PNG icons are valid and served', async ({ request, page }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.short_name).toBe('VerbMaster');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

    for (const icon of manifest.icons) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status()).toBe(200);
    }

    const swRes = await request.get('/sw.js');
    expect(swRes.status()).toBe(200);

    await stubBackendApis(page);
    await page.goto('/index.html');
    const swRegistered = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      await navigator.serviceWorker.ready;
      return Boolean(await navigator.serviceWorker.getRegistration('/'));
    });
    expect(swRegistered).toBe(true);

    // Reload under active Service Worker and verify Font Awesome icons render cleanly
    await page.reload({ waitUntil: 'load' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const iconCheck = await page.evaluate(() => {
      const isMobile = window.innerWidth <= 768;
      const topIcon = document.querySelector('#darkModeToggle i');
      const navIcon = document.querySelector(isMobile ? '#vmTabHomeBtn i' : '#openDictNavBtn i');
      return {
        topFont: topIcon ? getComputedStyle(topIcon).fontFamily : '',
        topWidth: topIcon ? topIcon.getBoundingClientRect().width : 0,
        navFont: navIcon ? getComputedStyle(navIcon).fontFamily : '',
        navWidth: navIcon ? navIcon.getBoundingClientRect().width : 0,
      };
    });
    expect(iconCheck.topFont).toMatch(/Font Awesome/i);
    expect(iconCheck.topWidth).toBeGreaterThan(4);
    expect(iconCheck.navFont).toMatch(/Font Awesome/i);
    expect(iconCheck.navWidth).toBeGreaterThan(4);
  });

  test('Catalog renders skeleton loaders during initial API fetch and styles dark-mode learned button cleanly', async ({ page }) => {
    let releaseVerbs;
    const verbsGate = new Promise((resolve) => { releaseVerbs = resolve; });

    await page.route('**/api/**', async (route) => {
      const url = route.request().url();
      const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
      };
      if (route.request().method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: corsHeaders });
      }
      if (url.includes('/api/Verbs')) {
        await verbsGate;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: corsHeaders,
          body: JSON.stringify(SAMPLE_VERBS),
        });
      }
      if (url.includes('/api/Sentences')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: corsHeaders,
          body: JSON.stringify([
            { id: 1, verbId: 3, verbName: 'work', sentence: 'We [GAP] hard.', correctWord: 'work', translation: 'Trabajamos duro.' },
          ]),
        });
      }
      if (url.toLowerCase().includes('/api/dictionary/')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: corsHeaders,
          body: JSON.stringify({
            word: 'work',
            phonetic: '/wɜːrk/',
            audioUrl: 'https://api.dictionaryapi.dev/media/pronunciations/en/work-us.mp3',
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', headers: corsHeaders, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('darkMode', 'true');
      localStorage.removeItem('verbmaster_verbs_cache_v1');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    // Skeleton should appear while /api/Verbs is still pending without plain "Cargando verbos..." text
    await expect(page.locator('#verbsGrid .vm-skeleton-card').first()).toBeVisible();
    await expect(page.locator('#resultsCount')).not.toContainText('Cargando verbos');

    // Release /api/Verbs response and verify cards replace skeletons
    releaseVerbs();
    await expect(page.locator('#verbsGrid .verb-card:not(.vm-skeleton-card)').first()).toBeVisible();
    await expect(page.locator('#verbsGrid .vm-skeleton-card')).toHaveCount(0);

    // Open verb detail and verify dark-mode contrast on "Marcar como aprendido"
    await page.locator('#verbsGrid .verb-card').first().click();
    const learnedBtn = page.locator('#verbLearnedBtn');
    await expect(learnedBtn).toBeVisible();

    const colors = await learnedBtn.evaluate((el) => {
      const st = getComputedStyle(el);
      return { bg: st.backgroundColor, fg: st.color };
    });
    expect(colors.bg).not.toBe(colors.fg);
    expect(colors.bg).not.toBe('rgb(255, 255, 255)');

    // Also verify IPA phonetic pill contrast in dark mode
    const ipaPill = page.locator('#verbDetailPhoneticArea .phonetic-pill');
    await expect(ipaPill).toBeVisible();
    const ipaColors = await ipaPill.evaluate((el) => {
      const st = getComputedStyle(el);
      const spanSt = getComputedStyle(el.querySelector('span'));
      return { bg: st.backgroundColor, spanColor: spanSt.color };
    });
    expect(ipaColors.bg).not.toBe('rgb(235, 248, 255)');
    expect(ipaColors.spanColor).not.toBe(ipaColors.bg);

    // Close modal and ensure scroll is at top before checking resting navbar geometry
    await page.locator('#verbDetailModal .dict-close-btn').click();
    const isMobile = await page.evaluate(() => window.innerWidth <= 768);
    if (isMobile) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect.poll(async () => {
        return await page.locator('#vmMobileTabBar').evaluate((el) => window.innerHeight - el.getBoundingClientRect().bottom);
      }, { timeout: 2000 }).toBeGreaterThanOrEqual(8);
      const navStyle = await page.locator('#vmMobileTabBar').evaluate((el) => {
        const st = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          borderRadius: st.borderRadius,
          left: r.left,
          top: r.top,
          rightGap: window.innerWidth - r.right,
          bottomGap: window.innerHeight - r.bottom,
          bodyTransform: getComputedStyle(document.body).transform,
        };
      });
      expect(navStyle.borderRadius).toBe('999px');
      expect(navStyle.bodyTransform).toBe('none');
      expect(navStyle.top).toBeGreaterThan(600);
      expect(navStyle.top).toBeLessThan(844);
      expect(navStyle.left).toBeGreaterThanOrEqual(8);
      expect(navStyle.rightGap).toBeGreaterThanOrEqual(8);
      expect(navStyle.bottomGap).toBeGreaterThanOrEqual(8);

      const headerCrisp = await page.evaluate(() => {
        const pill = document.querySelector('.header #darkModeToggle');
        const mishi = document.getElementById('catAiWrap');
        const pSt = pill ? getComputedStyle(pill) : null;
        const mRect = mishi ? mishi.getBoundingClientRect() : null;
        return {
          backdropFilter: pSt ? (pSt.backdropFilter || pSt.webkitBackdropFilter || 'none') : '',
          mishiTop: mRect ? mRect.top : -1,
          pillTop: pill ? pill.getBoundingClientRect().top : -1,
        };
      });
      expect(headerCrisp.backdropFilter).toBe('none');
      expect(headerCrisp.mishiTop).toBeGreaterThanOrEqual(14);
      expect(headerCrisp.pillTop).toBeGreaterThanOrEqual(14);

      // Scroll down hides navbar; scroll up reveals it again
      await page.evaluate(() => window.scrollTo(0, 320));
      await page.waitForTimeout(120);
      await expect(page.locator('#vmMobileTabBar')).toHaveClass(/is-hidden/);
      await page.evaluate(() => window.scrollTo(0, 120));
      await page.waitForTimeout(120);
      await expect(page.locator('#vmMobileTabBar')).not.toHaveClass(/is-hidden/);
      await page.evaluate(() => window.scrollTo(0, 0));

      // Verify sliding navbar indicator and idle document prefetch links
      await expect(page.locator('#vmTabIndicator')).toHaveClass(/is-ready/);
      const navAnim = await page.evaluate(() => {
        const ind = document.getElementById('vmTabIndicator');
        const st = ind ? getComputedStyle(ind) : null;
        return {
          width: ind ? ind.getBoundingClientRect().width : 0,
          transition: st ? st.transitionProperty : '',
          prefetchCount: document.querySelectorAll('link[rel="prefetch"][as="document"]').length,
        };
      });
      expect(navAnim.width).toBeGreaterThan(30);
      expect(navAnim.transition).toContain('transform');
      expect(navAnim.prefetchCount).toBeGreaterThanOrEqual(2);

      // Opening Dictionary via mobile navbar keeps navbar visible above the modal and sits cleanly above it
      await page.locator('#vmTabDictBtn').click();
      await expect(page.locator('#dictionaryModal')).toHaveClass(/show/);
      await page.waitForTimeout(350);
      const dictAboveNav = await page.evaluate(() => {
        const modal = document.getElementById('dictionaryModal');
        const content = modal?.querySelector('.dict-modal-content');
        const bar = document.getElementById('vmMobileTabBar');
        const cRect = content?.getBoundingClientRect();
        const bRect = bar?.getBoundingClientRect();
        return {
          modalZ: Number(getComputedStyle(modal).zIndex),
          barZ: Number(getComputedStyle(bar).zIndex),
          contentBottom: cRect ? cRect.bottom : 9999,
          barTop: bRect ? bRect.top : 0,
        };
      });
      expect(dictAboveNav.barZ).toBeGreaterThan(dictAboveNav.modalZ);
      expect(dictAboveNav.contentBottom).toBeLessThanOrEqual(dictAboveNav.barTop + 2);
      await page.locator('#vmTabHomeBtn').click();
      await expect(page.locator('#dictionaryModal')).toBeHidden();

      // Navigate via navbar to Clips and Quizzes without getting stuck
      await page.evaluate(() => {
        localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify({ Id: 42, Name: 'Student', Email: 's@test.com', Token: 't' }))));
      });
      await page.locator('#vmTabClipsBtn').click();
      await page.waitForURL('**/pages/clips.html');
      await expect(page.locator('#vmTabClipsBtn')).toHaveClass(/is-active/);
      await expect(page.locator('#vmTabIndicator')).toHaveClass(/is-ready/);
      const clipsTop = await page.locator('#vmMobileTabBar').evaluate((el) => el.getBoundingClientRect().top);
      expect(clipsTop).toBeGreaterThan(600);
      expect(clipsTop).toBeLessThan(844);

      // Simulate iOS Home Screen standalone status bar safe area (59px) and verify top bar clears it completely
      const safeClearance = await page.evaluate(() => {
        document.documentElement.style.setProperty('--vm-safe-top', '59px');
        const nav = document.querySelector('.nav-header-slim');
        const backPill = nav?.querySelector('a.glass-pill');
        return {
          navHeight: nav?.getBoundingClientRect().height || 0,
          pillTop: backPill?.getBoundingClientRect().top || 0,
        };
      });
      expect(safeClearance.navHeight).toBeGreaterThanOrEqual(110);
      expect(safeClearance.pillTop).toBeGreaterThanOrEqual(65);

      await page.locator('#vmTabQuizBtn').click();
      await page.waitForURL('**/pages/quizz.html');
      await expect(page.locator('#vmTabQuizBtn')).toHaveClass(/is-active/);
      const quizTop = await page.locator('#vmMobileTabBar').evaluate((el) => el.getBoundingClientRect().top);
      expect(quizTop).toBeGreaterThan(600);
      expect(quizTop).toBeLessThan(844);
    }
  });

  test('XSS payloads in user profile & API helpers are sanitized cleanly', async ({ page }) => {
    await stubBackendApis(page);

    const xssUser = encodeUser({
      Id: 99,
      Name: '<img src=x onerror="window.__xssTriggered=1">Hacker',
      Email: 'test@example.com',
      Role: 'User',
      Token: 'fake-token',
      ProfilePicture: 'javascript:alert(1)',
    });

    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
    }, xssUser);

    await page.goto('/index.html');
    await expect(page.locator('#userStatus')).toBeVisible();

    const safety = await page.evaluate(() => {
      const statusEl = document.getElementById('userStatus');
      const imgs = Array.from(document.querySelectorAll('#userStatus img'));
      const esc = window.VERBMASTER_API.escapeHtml('<script>1</script>');
      const badAv = window.VERBMASTER_API.sanitizeAvatarUrl('javascript:alert(1)');
      const goodAv = window.VERBMASTER_API.sanitizeAvatarUrl('data:image/png;base64,iVBORw0KGgo=');
      return {
        xssTriggered: Boolean(window.__xssTriggered),
        imgCount: imgs.length,
        statusText: (statusEl?.textContent || '').trim(),
        statusTitle: statusEl?.getAttribute('title') || '',
        isCircularPill: Boolean(statusEl?.classList.contains('glass-pill-icon')),
        esc,
        badAv,
        goodAv,
      };
    });

    expect(safety.xssTriggered).toBe(false);
    expect(safety.imgCount).toBe(0);
    expect(safety.statusText).toBe('');
    expect(safety.statusTitle).toContain('Hacker');
    expect(safety.isCircularPill).toBe(true);
    expect(safety.esc).toBe('&lt;script&gt;1&lt;/script&gt;');
    expect(safety.badAv).toBe('');
    expect(safety.goodAv).toBe('data:image/png;base64,iVBORw0KGgo=');
  });

  test('Mishi AI blocks unregistered visitors and prompts account registration', async ({ page }) => {
    await stubBackendApis(page);
    await page.addInitScript(() => localStorage.removeItem('verbmaster_user'));
    await page.goto('/index.html');

    await page.locator('#catAiLauncher').click();
    await expect(page.locator('#catAuthAlertOverlay')).toBeVisible();
    await expect(page.locator('#catAuthRegisterBtn')).toBeVisible();
    await expect(page.locator('#catAiPopover')).toBeHidden();
  });

  test('Clips page requires login for visitors and renders all 81 clips cleanly when authenticated', async ({ page }) => {
    await stubBackendApis(page);
    await page.addInitScript(() => localStorage.removeItem('verbmaster_user'));
    await page.goto('/pages/clips.html');
    await page.waitForURL('**/pages/login.html');

    const loggedStudent = encodeUser({
      Id: 42,
      Name: 'Alumno Clips',
      Email: 'clips@example.com',
      Role: 'User',
      Token: 'fake-token',
    });
    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
    }, loggedStudent);
    await page.goto('/pages/clips.html');

    await expect(page.locator('#clipsProgressCount')).toHaveText('0 / 81');
    const pillText = await page.locator('.clips-hero-header .pill-badge').textContent();
    expect(pillText).toContain('Caricaturas, Series y Películas');
    expect(pillText).not.toContain('23');

    await expect(page.locator('#clipPlaylist .clip-list-item')).toHaveCount(81);
    await expect(page.locator('#clipExerciseForm')).toBeVisible();
    await expect(page.locator('#clipSpeakWordSlowBtn')).toHaveCount(0);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(overflow).toBe(false);
  });

  test('Quizzes Arrastrar y Soltar supports tap-to-match cleanly on desktop and mobile', async ({ page }) => {
    await stubBackendApis(page);
    const loggedStudent = encodeUser({
      Id: 42,
      Name: 'Alumno Prueba',
      Email: 'student@example.com',
      Role: 'User',
      Token: 'fake-token',
    });

    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
    }, loggedStudent);

    await page.goto('/pages/quizz.html');

    // Choose Arrastrar mode card
    await page.locator('.quiz-option-card.theme-matching').click();
    await expect(page.locator('#quizInterface')).toBeVisible();

    const draggables = page.locator('#dragSource .draggable-item');
    const slots = page.locator('#dropTarget .drag-target-slot');
    await expect(draggables).toHaveCount(4);
    await expect(slots).toHaveCount(4);

    // Exercise smooth touch drag (translate3d ghost via rAF) on the first chip -> first slot
    const dragCheck = await page.evaluate(async () => {
      const chip = document.querySelector('#dragSource .draggable-item');
      const slot = document.querySelector('#dropTarget .drag-target-slot');
      if (!chip || !slot) return { ok: false, reason: 'missing elements' };
      const cr = chip.getBoundingClientRect();
      const sr = slot.getBoundingClientRect();
      const mkTouch = (x, y, target) =>
        new Touch({ identifier: 1, target, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y });

      chip.dispatchEvent(new TouchEvent('touchstart', {
        bubbles: true, cancelable: true,
        touches: [mkTouch(cr.left + cr.width / 2, cr.top + cr.height / 2, chip)]
      }));
      const midX = (cr.left + sr.left + sr.width / 2) / 2;
      const midY = (cr.top + sr.top + sr.height / 2) / 2;
      chip.dispatchEvent(new TouchEvent('touchmove', {
        bubbles: true, cancelable: true,
        touches: [mkTouch(midX, midY, chip)]
      }));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const ghost = document.querySelector('.drag-touch-ghost');
      const ghostStyle = ghost ? getComputedStyle(ghost) : null;
      const usesTransform = Boolean(ghost && ghost.style.transform && ghost.style.transform.includes('translate3d'));
      const noTransitionLag = ghostStyle ? ghostStyle.transitionDuration === '0s' : false;

      const endX = sr.left + sr.width / 2;
      const endY = sr.top + sr.height / 2;
      chip.dispatchEvent(new TouchEvent('touchend', {
        bubbles: true, cancelable: true,
        changedTouches: [mkTouch(endX, endY, chip)]
      }));
      return {
        ok: slot.dataset.filled === 'true',
        usesTransform,
        noTransitionLag,
        ghostRemoved: !document.querySelector('.drag-touch-ghost')
      };
    });
    expect(dragCheck.ok).toBe(true);
    expect(dragCheck.usesTransform).toBe(true);
    expect(dragCheck.noTransitionLag).toBe(true);
    expect(dragCheck.ghostRemoved).toBe(true);

    // Wait past post-touch click suppression, return dragged item (first tap selects, second returns), then tap-to-match all 4 slots
    await page.waitForTimeout(280);
    await slots.first().click();
    await slots.first().click();
    await expect(slots.first()).toHaveAttribute('data-filled', 'false');

    // Tap-to-match all 4 items into the 4 slots
    for (let i = 0; i < 4; i++) {
      await page.locator('#dragSource .draggable-item').first().click();
      await slots.nth(i).click();
    }

    await expect(page.locator('#checkArrastrarBtn')).toBeVisible();

    const layoutCheck = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
      slotTouchAction: getComputedStyle(document.querySelector('.drag-target-slot')).touchAction,
    }));
    expect(layoutCheck.overflow).toBe(false);

    // Check that answering triggers full-screen edge glow without emoji feedback
    await page.locator('#checkArrastrarBtn').click();
    await expect(page.locator('#quizScreenEdgeFlash')).toHaveClass(/is-correct|is-incorrect/);
    const fbText = await page.locator('#feedback').textContent();
    expect(fbText).not.toContain('✨');
    expect(fbText).not.toContain('❌');
  });

  test('Strict CSP enforces zero inline violations across primary pages and modals', async ({ page }) => {
    await stubBackendApis(page);
    const loggedStudent = encodeUser({
      Id: 42,
      Name: 'Alumno CSP',
      Email: 'csp@example.com',
      Role: 'User',
      Token: 'fake-token',
    });

    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (ev) => {
        window.__cspViolations.push(`${ev.violatedDirective}:${ev.blockedURI}`);
      });
    }, loggedStudent);

    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/index.html');
    await expect(page).toHaveTitle('VerbMaster');
    await expect(page.locator('.hero-title')).toHaveText('VerbMaster');
    // Default filters show all 5 SAMPLE_VERBS ("Todos" / "Todos" / "Todos los niveles")
    await expect(page.locator('#tenseLabel')).toHaveText(/Todos/i);
    await expect(page.locator('#typeLabel')).toHaveText(/Todos/i);
    await expect(page.locator('#levelLabel')).toHaveText(/Todos los niveles/i);
    await expect(page.locator('#verbsGrid .verb-card')).toHaveCount(5);

    // Switch type filter to "regulares" (1 regular verb in SAMPLE_VERBS: work) and back to "todos"
    await page.locator('#typeMainBtn').click();
    await expect(page.locator('#typeDropdown')).toHaveClass(/show/);
    await page.locator('#typeDropdown [data-type="regulares"]').click();
    await expect(page.locator('#verbsGrid .verb-card')).toHaveCount(1);
    await page.locator('#typeMainBtn').click();
    await page.locator('#typeDropdown [data-type="todos"]').click();
    await expect(page.locator('#verbsGrid .verb-card')).toHaveCount(5);

    // Exercise extracted index-page & mai handlers under strict CSP
    await page.locator('#tenseMainBtn').click();
    await expect(page.locator('#tenseDropdown')).toHaveClass(/show/);
    if (await page.locator('#openDictNavBtn').isVisible()) {
      await page.locator('#openDictNavBtn').click();
    } else {
      await page.locator('#vmTabDictBtn').click();
    }
    await expect(page.locator('#dictionaryModal')).toBeVisible();
    await page.locator('#closeDictModalBtn').click();
    await expect(page.locator('#dictionaryModal')).toBeHidden();
    await page.locator('#verbsGrid .verb-card .verb-header').first().click();
    await expect(page.locator('#verbDetailModal')).toBeVisible();
    await page.locator('#closeVerbDetailModalBtn').click();

    const indexViolations = await page.evaluate(() => window.__cspViolations || []);
    expect(indexViolations).toEqual([]);

    for (const p of ['/pages/clips.html', '/pages/quizz.html', '/pages/profile.html', '/pages/faq.html', '/pages/contacto.html', '/pages/login.html', '/pages/register.html', '/pages/cursos.html']) {
      await page.goto(p);
      await page.waitForLoadState('domcontentloaded');
      const v = await page.evaluate(() => window.__cspViolations || []);
      expect(v).toEqual([]);
    }
    expect(pageErrors).toEqual([]);
  });

  test('Repasar mis errores quiz mode launches with weak verbs and reduces count when answered right', async ({ page }) => {
    await stubBackendApis(page);
    const loggedStudent = encodeUser({
      Id: 42,
      Name: 'Alumno Weak',
      Email: 'weak@example.com',
      Role: 'User',
      Token: 'fake-token',
    });

    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
      localStorage.setItem('failedVerbs_42', JSON.stringify({ '2': 2 }));
      localStorage.removeItem('verbmaster_quiz_state_repasar');
    }, loggedStudent);

    await page.goto('/pages/quizz.html');
    await expect(page.locator('#weakVerbsCountBadge')).toContainText('1 pendiente');

    await page.goto('/pages/quizz.html?mode=repasar');
    await expect(page.locator('#quizInterface')).toBeVisible();
    await expect(page.locator('#questionContainer')).toContainText('go');

    // Fill correct conjugate based on the target tense (last <strong> in .q-prompt)
    const targetLabel = (await page.locator('#questionContainer .q-prompt strong').last().textContent()) || '';
    let ans = 'went';
    if (targetLabel.includes('Presente')) ans = 'go';
    else if (targetLabel.includes('Participio')) ans = 'gone';
    else if (targetLabel.includes('Futuro')) ans = 'will go';

    await page.locator('#answerInput').fill(ans);
    await page.locator('#checkBtn').click();

    await expect.poll(async () => {
      return await page.evaluate(() => {
        const f = JSON.parse(localStorage.getItem('failedVerbs_42') || '{}');
        return f['2'] || 0;
      });
    }).toBe(1);
  });

  test('Clips page merges cloud progress on load and PUTs updates on completion', async ({ page }) => {
    const loggedStudent = encodeUser({
      Id: 42,
      Name: 'Alumno Clips',
      Email: 'clips@example.com',
      Role: 'User',
      Token: 'real-looking-token',
    });

    let putPayload = null;
    await page.route('**/api/**', async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.includes('/api/clips-progress/user/42')) {
        if (req.method() === 'PUT') {
          putPayload = JSON.parse(req.postData() || '{}');
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(putPayload) });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ usuarioId: 42, completedIds: ['ww-1941-pantry-run'] }),
        });
      }
      if (url.includes('/api/learning-events')) {
        return route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}' });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
      localStorage.removeItem('verbmaster_clips_done_v1');
    }, loggedStudent);

    await page.goto('/pages/clips.html');
    await expect(page.locator('#clipsProgressCount')).toHaveText('1 / 81');
    const clipsAvatarCheck = await page.evaluate(() => {
      const el = document.getElementById('clipsProfileLink');
      return {
        visible: Boolean(el && getComputedStyle(el).display !== 'none'),
        isCircular: Boolean(el?.classList.contains('glass-pill-icon')),
        text: (el?.textContent || '').trim(),
      };
    });
    expect(clipsAvatarCheck.visible).toBe(true);
    expect(clipsAvatarCheck.isCircular).toBe(true);
    expect(clipsAvatarCheck.text).toBe('');

    // Select second clip and complete it with its targetVerb via hint + check or quick choice
    const secondItem = page.locator('#clipPlaylist .clip-list-item').nth(1);
    await secondItem.click();
    const targetVerb = await page.evaluate(() => {
      const hintBtn = document.getElementById('clipHintBtn');
      return document.querySelector('.clip-choice-pill')?.getAttribute('data-clip-opt') || '';
    });
    expect(targetVerb.length).toBeGreaterThan(0);

    // Solve all choices until we hit the right one (max 4 quick clicks)
    const pills = page.locator('#clipQuickChoices .clip-choice-pill');
    const count = await pills.count();
    for (let i = 0; i < count; i++) {
      await pills.nth(i).click();
      const cls = await page.locator('#clipExerciseFeedback').getAttribute('class');
      if (cls && cls.includes('clip-feedback-ok')) break;
    }

    await expect(page.locator('#clipsProgressCount')).toHaveText('2 / 81');
    await expect.poll(() => (putPayload && Array.isArray(putPayload.completedIds) ? putPayload.completedIds.length : 0)).toBe(2);
  });

  test('Friendly PWA install prompt renders on beforeinstallprompt and persists dismissal', async ({ page }) => {
    await stubBackendApis(page);
    await page.addInitScript(() => localStorage.removeItem('verbmaster_install_dismissed_at'));
    await page.goto('/index.html');

    await page.evaluate(() => {
      const ev = new Event('beforeinstallprompt', { cancelable: true });
      ev.prompt = async () => {};
      ev.userChoice = Promise.resolve({ outcome: 'dismissed' });
      window.dispatchEvent(ev);
    });

    await expect(page.locator('#vmInstallBanner')).toBeVisible();
    await page.locator('#vmInstallCloseBtn').click();
    await expect(page.locator('#vmInstallBanner')).toHaveCount(0);
    const dismissedAt = await page.evaluate(() => localStorage.getItem('verbmaster_install_dismissed_at'));
    expect(Number(dismissedAt)).toBeGreaterThan(0);
  });

  test('Login form calls POST /api/Auth/login cleanly without AUTH_API_URL ReferenceError', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    let loginBody = null;
    await page.route('**/api/**', async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.includes('/api/Auth/login') && req.method() === 'POST') {
        loginBody = JSON.parse(req.postData() || '{}');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 42,
            name: 'Usuario Login',
            email: loginBody.email,
            role: 'User',
            token: 'jwt-ok',
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.goto('/pages/login.html');
    await page.fill('#email', 'usuario@test.com');
    await page.fill('#password', 'Secret123');
    await Promise.all([
      page.waitForURL('**/pages/profile.html'),
      page.click('.btn-auth'),
    ]);

    expect(pageErrors).toEqual([]);
    expect(loginBody).toEqual({ email: 'usuario@test.com', password: 'Secret123' });
  });

  test('Admin header renders circular avatar-only profile pill cleanly', async ({ page }) => {
    await stubBackendApis(page);
    const adminUser = encodeUser({
      Id: 1,
      Name: 'Jesus Admin',
      Email: 'jesus@verbmaster.com',
      Role: 'Admin',
      Token: 'admin-token',
      ProfilePicture: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
    });
    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
    }, adminUser);

    await page.goto('/pages/admin.html');
    await expect(page.locator('#adminProfileLink')).toBeVisible();
    const check = await page.evaluate(() => {
      const link = document.getElementById('adminProfileLink');
      const img = document.querySelector('#adminAvatarContainer img');
      return {
        isCircular: Boolean(link?.classList.contains('glass-pill-icon')),
        text: (link?.textContent || '').trim(),
        title: link?.getAttribute('title') || '',
        hasImg: Boolean(img),
      };
    });
    expect(check.isCircular).toBe(true);
    expect(check.text).toBe('');
    expect(check.title).toBe('Jesus Admin');
    expect(check.hasImg).toBe(true);
  });

  test('Password recovery flow requests reset email and submits new password cleanly', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    let forgotPayload = null;
    let resetPayload = null;
    await page.route('**/api/**', async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.includes('/api/Auth/forgot-password') && req.method() === 'POST') {
        forgotPayload = JSON.parse(req.postData() || '{}');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            message: 'Si existe una cuenta asociada a ese correo, recibirás instrucciones para restablecer tu contraseña.',
          }),
        });
      }
      if (url.includes('/api/Auth/reset-password') && req.method() === 'POST') {
        resetPayload = JSON.parse(req.postData() || '{}');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            message: 'Contraseña restablecida correctamente. Ya puedes iniciar sesión.',
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (ev) => {
        window.__cspViolations.push(`${ev.violatedDirective}:${ev.blockedURI}`);
      });
    });

    await page.goto('/pages/login.html');
    await page.locator('#openForgotPasswordBtn').click();
    await expect(page.locator('#forgotPasswordPanel')).toBeVisible();

    await page.fill('#forgotEmail', 'recover@test.com');
    await page.click('#forgotSubmitBtn');
    await expect(page.locator('#forgot-success')).toBeVisible();
    expect(forgotPayload).toEqual({ email: 'recover@test.com' });

    await page.goto('/pages/login.html?resetEmail=recover%40test.com&resetToken=abc123def456');
    await expect(page.locator('#resetPasswordPanel')).toBeVisible();
    await expect(page.locator('#resetEmail')).toHaveValue('recover@test.com');
    await expect(page.locator('#resetToken')).toHaveValue('abc123def456');

    await page.fill('#resetNewPassword', 'Recovered123');
    await page.fill('#resetConfirmPassword', 'Recovered123');
    await page.click('#resetSubmitBtn');

    await expect(page.locator('#loginPanel')).toBeVisible();
    await expect(page.locator('#login-success-banner')).toBeVisible();
    expect(resetPayload).toEqual({
      email: 'recover@test.com',
      token: 'abc123def456',
      newPassword: 'Recovered123',
    });

    const violations = await page.evaluate(() => window.__cspViolations || []);
    expect(violations).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('Login-based streak syncs on page entry and displays in profile without requiring exams', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    let meCalls = 0;
    const yesterdayIso = new Date(Date.now() - 86400000).toISOString();
    const todayIso = new Date().toISOString();

    await page.route('**/api/**', async (route) => {
      const url = route.request().url();
      if (url.includes('/api/Auth/me')) {
        meCalls++;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 42,
            name: 'Alumno Racha',
            email: 'racha@test.com',
            role: 'User',
            streak: 4,
            verbsLearned: 12,
            examsTaken: 0,
            lastLoginStreakUtc: todayIso,
          }),
        });
      }
      if (url.includes('/api/History/user/42')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.includes('/api/UserVerbs/user/42')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.includes('/api/Verbs')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(SAMPLE_VERBS) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    const staleSessionUser = encodeUser({
      Id: 42,
      Name: 'Alumno Racha',
      Email: 'racha@test.com',
      Role: 'User',
      Token: 'jwt-valid-token',
      Streak: 3,
      LastLoginStreakUtc: yesterdayIso,
    });

    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
      localStorage.setItem('quizHistory_42', '[]');
    }, staleSessionUser);

    await page.goto('/pages/profile.html');
    await expect(page.locator('#statsStreak')).toHaveText('4');
    expect(meCalls).toBeGreaterThanOrEqual(1);
    expect(pageErrors).toEqual([]);
  });

  test('UI improvements: retry on API failure, guest notifications, Presente/Participio filter, semantic HTML, SEO & modal/dropdown accessibility', async ({ page }) => {
    let shouldFailVerbs = true;
    await page.route('**/api/**', async (route) => {
      const url = route.request().url();
      if (url.includes('/api/Verbs')) {
        if (shouldFailVerbs) {
          return route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"Server error"}' });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(SAMPLE_VERBS) });
      }
      if (url.includes('/api/Sentences')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.toLowerCase().includes('/api/dictionary/')) {
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'No se encontraron resultados.' }) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.removeItem('verbmaster_user');
      localStorage.removeItem('verbmaster_verbs_cache_v1');
    });

    await page.goto('/index.html');

    // 1. Error state with Retry button when /api/Verbs fails and no cache exists
    await expect(page.locator('#verbsGrid .vm-error-state')).toBeVisible();
    await expect(page.locator('#retryVerbsBtn')).toBeVisible();

    shouldFailVerbs = false;
    await page.locator('#retryVerbsBtn').click();
    await expect(page.locator('#verbsGrid .verb-card:not(.vm-skeleton-card)')).toHaveCount(5);

    // 2. Guest notifications state should not stay in "Cargando..." or show "Marcar leídas" / "Ver todas en Mi Perfil"
    const notifInfo = await page.evaluate(() => ({
      listText: document.getElementById('headerNotifList')?.textContent || '',
      markBtnText: document.getElementById('markAllHeaderNotifsBtn')?.textContent?.trim() || '',
      markBtnHidden: document.getElementById('markAllHeaderNotifsBtn')?.hidden ?? false,
      footerText: document.querySelector('#headerNotifDropdown .hnd-footer')?.textContent?.trim() || '',
      footerHidden: document.querySelector('#headerNotifDropdown .hnd-footer')?.hidden ?? false,
      resultsCountText: document.getElementById('resultsCount')?.textContent || '',
    }));
    expect(notifInfo.listText).toContain('Inicia sesión para ver tus notificaciones');
    expect(notifInfo.listText).not.toContain('Cargando');
    expect(notifInfo.markBtnText).toBe('');
    expect(notifInfo.markBtnHidden).toBe(true);
    expect(notifInfo.footerText).toBe('');
    expect(notifInfo.footerHidden).toBe(true);
    expect(notifInfo.resultsCountText).not.toContain('Cargando verbos');

    // 3. Semantic <button> tags in header, unified Spanish text, and SEO meta tags
    const semanticAndSeo = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      dictTag: document.getElementById('openDictNavBtn')?.tagName,
      quizTag: document.getElementById('openQuizNavBtn')?.tagName,
      quizText: document.getElementById('openQuizNavBtn')?.textContent?.trim(),
      dictTitle: document.getElementById('dictModalTitle')?.textContent?.trim(),
      closeDictAria: document.getElementById('closeDictModalBtn')?.getAttribute('aria-label'),
      closeDetailAria: document.getElementById('closeVerbDetailModalBtn')?.getAttribute('aria-label'),
      metaDesc: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
      ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '',
      ogDesc: document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '',
      ogImg: document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '',
    }));
    expect(semanticAndSeo.lang).toBe('es');
    expect(semanticAndSeo.dictTag).toBe('BUTTON');
    expect(semanticAndSeo.quizTag).toBe('BUTTON');
    expect(semanticAndSeo.quizText).not.toContain('?');
    expect(semanticAndSeo.dictTitle).toBe('Diccionario');
    expect(semanticAndSeo.closeDictAria).toBe('Cerrar');
    expect(semanticAndSeo.closeDetailAria).toBe('Cerrar');
    expect(semanticAndSeo.metaDesc.length).toBeGreaterThan(20);
    expect(semanticAndSeo.ogTitle).toContain('VerbMaster');
    expect(semanticAndSeo.ogDesc.length).toBeGreaterThan(20);
    expect(semanticAndSeo.ogImg).toContain('icon-512.png');

    // 4. Tense filter has Presente and Participio and keyboard navigation works
    await expect(page.locator('#tenseDropdown [data-tense="presente"]')).toHaveText('Presente');
    await expect(page.locator('#tenseDropdown [data-tense="participio"]')).toHaveText('Participio');

    await page.locator('#tenseMainBtn').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#tenseDropdown')).toHaveClass(/show/);
    await expect(page.locator('#tenseMainBtn')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#tenseDropdown [data-tense="presente"]').click();
    await expect(page.locator('#tenseLabel')).toHaveText('Presente');
    await expect(page.locator('#verbsGrid .verb-card').first().locator('.form-item:not(.vm-d-none)')).toHaveCount(1);

    // 4b. Reset filters & clear search UX controls
    await expect(page.locator('#clearFiltersBtn')).toBeVisible();
    await page.locator('#clearFiltersBtn').click();
    await expect(page.locator('#tenseLabel')).toHaveText('Todos');
    await expect(page.locator('#clearFiltersBtn')).toBeHidden();

    // 5. Dictionary & Verb Detail modals close on Escape and backdrop click and slow audio is present
    const isMobile = await page.evaluate(() => window.innerWidth <= 768);
    if (isMobile) {
      await page.locator('#vmTabDictBtn').click();
    } else {
      await page.locator('#openDictNavBtn').click();
    }
    await expect(page.locator('#dictionaryModal')).toHaveClass(/show/);

    // Whitespace-only query shows friendly message
    await page.locator('#dictInput').fill('   ');
    await page.locator('#dictForm button[type="submit"]').click();
    await expect(page.locator('#dictError')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator('#dictionaryModal')).not.toHaveClass(/show/);

    await page.locator('#verbsGrid .verb-card').first().click();
    await expect(page.locator('#verbDetailModal')).toHaveClass(/show/);
    await expect(page.locator('#verbDetailModal .audio-btn-slow')).toHaveCount(4);
    await page.keyboard.press('Escape');
    await expect(page.locator('#verbDetailModal')).not.toHaveClass(/show/);

    // No horizontal overflow
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(overflow).toBe(false);
  });

  test('Google Sign-In widget renders cleanly, respects CSP, and posts credential to /api/Auth/google', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    let googlePayload = null;
    await page.route('**/api/**', async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.includes('/api/Auth/google-config') && req.method() === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ enabled: true, clientId: 'test-client.apps.googleusercontent.com' }),
        });
      }
      if (url.includes('/api/Auth/google') && req.method() === 'POST') {
        googlePayload = JSON.parse(req.postData() || '{}');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 77,
            name: 'Google Alumno',
            email: 'galumno@gmail.com',
            role: 'User',
            schoolRole: googlePayload.schoolRole || 'Student',
            authProvider: 'Google',
            hasPassword: false,
            token: 'jwt-google-ok',
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.route('https://accounts.google.com/gsi/client', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: `
          window.google = {
            accounts: {
              id: {
                initialize(opts) { window.__gsiInit = opts; },
                renderButton(el) {
                  const btn = document.createElement('button');
                  btn.type = 'button';
                  btn.id = 'mockGsiBtn';
                  btn.textContent = 'Sign in with Google';
                  btn.addEventListener('click', () => {
                    window.__gsiInit.callback({ credential: 'fake-google-id-token' });
                  });
                  el.appendChild(btn);
                },
                prompt() {}
              }
            }
          };
        `,
      });
    });

    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (ev) => {
        window.__cspViolations.push(`${ev.violatedDirective}:${ev.blockedURI}`);
      });
    });

    await page.goto('/pages/login.html');
    await expect(page.locator('#googleAuthSection')).toBeVisible();
    await expect(page.locator('#googleSignInButton')).toHaveClass(/is-loaded/);
    await expect(page.locator('#mockGsiBtn')).toBeVisible();
    await expect(page.locator('#googleFallbackBtn')).toHaveClass(/auth-hidden/);

    await Promise.all([
      page.waitForURL('**/pages/profile.html'),
      page.locator('#mockGsiBtn').click(),
    ]);

    expect(googlePayload).toEqual({ credential: 'fake-google-id-token' });

    // On profile.html, open Settings tab and verify Google-only user sees badge and hidden currentPasswordGroup
    await page.locator('#profileHeaderSettingsBtn').click();
    await expect(page.locator('#authProviderBadge')).toBeVisible();
    await expect(page.locator('#authProviderBadge')).toHaveText('Cuenta Google');
    await expect(page.locator('#currentPasswordGroup')).toHaveClass(/auth-hidden/);

    const violations = await page.evaluate(() => window.__cspViolations || []);
    expect(violations).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('Profile settings allows deleting account after alert confirmation and password verification', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => {
      if (!/Transition was skipped/i.test(err.message || '')) {
        pageErrors.push(err.message);
      }
    });

    let deletePayload = null;
    await page.route('**/api/**', async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.includes('/api/Auth/delete-account') && req.method() === 'POST') {
        deletePayload = JSON.parse(req.postData() || '{}');
        if (deletePayload.password !== 'ValidPass123') {
          return route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({ message: 'La contraseña ingresada es incorrecta.' }),
          });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Tu perfil y todos tus datos han sido eliminados permanentemente.' }),
        });
      }
      if (url.includes('/api/Auth/google-config')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '{"enabled":false,"clientId":null}' });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    const loggedUser = encodeUser({
      Id: 55,
      Name: 'Usuario Eliminar',
      Email: 'eliminar@test.com',
      Role: 'User',
      Token: 'jwt-delete-55',
      AuthProvider: 'Local',
      HasPassword: true,
    });
    await page.addInitScript((encoded) => {
      if (!sessionStorage.getItem('vm_e2e_seeded')) {
        sessionStorage.setItem('vm_e2e_seeded', '1');
        localStorage.setItem('verbmaster_user', encoded);
      }
    }, loggedUser);

    await page.goto('/pages/profile.html?tab=settings');
    await page.locator('#openDeleteAccountModalBtn').click();
    await expect(page.locator('#deleteAccountModal')).toBeVisible();
    await expect(page.locator('#deleteAccountModal .danger-alert-banner')).toContainText('Acción permanente e irreversible');

    // Wrong password displays error and stays on profile
    await page.fill('#deleteAccountPassword', 'WrongPass');
    await page.click('#confirmDeleteAccountBtn');
    await expect(page.locator('#deleteAccountFeedback')).toBeVisible();
    await expect(page.locator('#deleteAccountFeedback')).toContainText('incorrecta');

    // Valid password deletes profile, clears localStorage, and redirects to login?deleted=1
    await page.fill('#deleteAccountPassword', 'ValidPass123');
    await Promise.all([
      page.waitForURL('**/pages/login.html*'),
      page.click('#confirmDeleteAccountBtn'),
    ]);

    expect(deletePayload).toEqual({ password: 'ValidPass123', confirmationText: '' });
    await expect(page.locator('#login-success-banner')).toBeVisible();
    await expect(page.locator('#login-success-banner')).toContainText('eliminados');
    const remainingUser = await page.evaluate(() => localStorage.getItem('verbmaster_user'));
    expect(remainingUser).toBeNull();
    expect(pageErrors).toEqual([]);
  });

  test('Mobile navbar pill follows horizontal scrub drag smoothly and navigates on release', async ({ page }) => {
    await stubBackendApis(page);
    const loggedStudent = encodeUser({
      Id: 42,
      Name: 'Alumno Scrub',
      Email: 'scrub@example.com',
      Role: 'User',
      Token: 'fake-token',
    });
    await page.addInitScript((encoded) => {
      localStorage.setItem('verbmaster_user', encoded);
    }, loggedStudent);
    await page.goto('/index.html');

    const isMobile = await page.evaluate(() => window.innerWidth <= 768);
    if (!isMobile) return;

    const bar = page.locator('#vmMobileTabBar');
    await expect(bar).toBeVisible();
    await expect(page.locator('#vmTabIndicator')).toHaveClass(/is-ready/);

    const coords = await page.evaluate(() => {
      const home = document.getElementById('vmTabHomeBtn')?.getBoundingClientRect();
      const clips = document.getElementById('vmTabClipsBtn')?.getBoundingClientRect();
      return {
        startX: home ? home.left + home.width / 2 : 0,
        startY: home ? home.top + home.height / 2 : 0,
        endX: clips ? clips.left + clips.width / 2 : 0,
        endY: clips ? clips.top + clips.height / 2 : 0,
      };
    });

    await page.mouse.move(coords.startX, coords.startY);
    await page.mouse.down();
    await page.mouse.move((coords.startX + coords.endX) / 2, coords.startY, { steps: 5 });
    await expect(page.locator('#vmTabIndicator')).toHaveClass(/is-dragging/);

    await page.mouse.move(coords.endX, coords.endY, { steps: 5 });
    await expect(page.locator('#vmTabClipsBtn')).toHaveClass(/is-active/);

    await Promise.all([
      page.waitForURL('**/pages/clips.html'),
      page.mouse.up(),
    ]);
    await expect(page.locator('#vmTabClipsBtn')).toHaveClass(/is-active/);
  });
});
