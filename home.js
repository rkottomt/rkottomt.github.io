/* ============================================================
   home.js — one-page GSAP scroll experience for index.html
   Pins, horizontal scroll, and line-reveal patterns are adapted
   (not copied verbatim) from Antoine Wodniack's open-source
   portfolio, used with permission for this personal site.
   ============================================================ */
(function () {
  'use strict';

  if (!window.gsap) {
    // Without GSAP, leave the page fully visible (no hidden reveal targets).
    return;
  }

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText, ScrollToPlugin);
  if (window.ScrambleTextPlugin) gsap.registerPlugin(ScrambleTextPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });
  var hasScramble = !!window.ScrambleTextPlugin;

  // Arm CSS so reveal targets start hidden (reduced-motion CSS keeps them shown).
  document.body.classList.add('js-armed');

  // Module-scoped smoother so the nav handler can reach the live instance.
  var smoother = null;

  /* ==================== CUSTOM CURSOR ==================== */
  (function initCursor() {
    var cursorDot = document.getElementById('cursorDot');
    if (!cursorDot) return;
    var cursorX = -100, cursorY = -100;

    document.addEventListener('mousemove', function (e) {
      cursorX = e.clientX;
      cursorY = e.clientY;
    });
    document.addEventListener('mouseleave', function () { cursorDot.style.opacity = '0'; });
    document.addEventListener('mouseenter', function () { cursorDot.style.opacity = '1'; });

    (function loop() {
      cursorDot.style.transform = 'translate(' + cursorX + 'px, ' + cursorY + 'px)';
      requestAnimationFrame(loop);
    })();

    var hoverEls = document.querySelectorAll('a, button, .project-row, .carousel-card, .timeline-trigger');
    hoverEls.forEach(function (el) {
      el.addEventListener('mouseenter', function () { cursorDot.classList.add('expanded'); });
      el.addEventListener('mouseleave', function () { cursorDot.classList.remove('expanded'); });
    });
  })();

  /* ==================== ABOUT INTERESTS: click to learn more ==================== */
  (function initInterests() {
    var chips = document.querySelectorAll('.interest-chip');
    var detail = document.getElementById('interestDetail');
    if (!chips.length || !detail) return;

    var DETAILS = {
      poker: "Low-stakes Texas hold 'em \u2014 nothing beats a Friday night home game.",
      nba: 'Timberwolves and Knicks fan. Favorite player is Anthony Edwards.',
      shoes: 'Always collecting \u2014 Dunks, Jordans, Air Forces, 550s, Vomeros, and counting.',
      music: 'Travis Scott, Tyler, the Creator, Pritam, Tame Impala, SZA, Frank Ocean. On repeat: Tu Jaane Na and Nights.',
      food: 'Big food person \u2014 <a href="https://www.bfrz.co/bigroko" target="_blank" rel="noopener">Beli is @bigroko</a>. Current favorites: Pusadee\'s Garden and Semma.'
    };

    var activeChip = null;
    function clearActive() {
      chips.forEach(function (c) { c.classList.remove('active'); });
      activeChip = null;
      detail.hidden = true;
      detail.innerHTML = '';
    }

    // Anime modal
    var modal = document.getElementById('animeModal');
    var modalClose = document.getElementById('animeModalClose');
    var modalOpen = false;
    function openModal() {
      if (!modal) return;
      modal.hidden = false;
      requestAnimationFrame(function () { modal.classList.add('is-open'); });
      modalOpen = true;
    }
    function closeModal() {
      if (!modal) return;
      modal.classList.remove('is-open');
      modalOpen = false;
      var done = function () { if (!modalOpen) modal.hidden = true; modal.removeEventListener('transitionend', done); };
      modal.addEventListener('transitionend', done);
    }
    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modalOpen) closeModal(); });

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (chip.getAttribute('data-modal') === 'anime') {
          openModal();
          return;
        }
        var key = chip.getAttribute('data-interest');
        if (activeChip === chip) { clearActive(); return; }
        chips.forEach(function (c) { c.classList.remove('active'); });
        chip.classList.add('active');
        activeChip = chip;
        detail.innerHTML = DETAILS[key] || '';
        detail.hidden = false;
      });
    });
  })();

  /* ==================== EXPERIENCE: click to expand blurb ==================== */
  (function initExperience() {
    var items = document.querySelectorAll('.timeline-item');
    if (!items.length) return;

    var activeItem = null;

    function collapseItem(item) {
      var trigger = item.querySelector('.timeline-trigger');
      var detail = item.querySelector('.timeline-detail');
      item.classList.remove('is-open');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (detail) {
        var done = function () {
          if (!item.classList.contains('is-open')) detail.hidden = true;
          detail.removeEventListener('transitionend', done);
        };
        detail.addEventListener('transitionend', done);
      }
    }

    function expandItem(item) {
      var trigger = item.querySelector('.timeline-trigger');
      var detail = item.querySelector('.timeline-detail');
      if (detail) detail.hidden = false;
      if (detail) void detail.offsetHeight;
      item.classList.add('is-open');
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
    }

    items.forEach(function (item) {
      var trigger = item.querySelector('.timeline-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', function () {
        if (activeItem === item) {
          collapseItem(item);
          activeItem = null;
          return;
        }
        if (activeItem) collapseItem(activeItem);
        expandItem(item);
        activeItem = item;
      });
    });
  })();

  /* ==================== 3D COURSE CAROUSEL (geometry + buttons) ==================== */
  var carousel = document.getElementById('courseCarousel');
  var courseCards = carousel ? carousel.querySelectorAll('.carousel-card') : [];
  var courseTotal = courseCards.length;
  var courseTheta = courseTotal ? 360 / courseTotal : 0;
  // Base card width matches the enlarged .carousel-card in home.css.
  var courseCardWidth = window.matchMedia('(max-width: 768px)').matches ? 260 : 360;
  var courseRadius = courseTotal ? Math.round((courseCardWidth / 2) / Math.tan(Math.PI / courseTotal)) : 0;
  var courseIndex = 0;

  function layoutCarousel() {
    courseCards.forEach(function (card, i) {
      card.style.transform = 'rotateY(' + (courseTheta * i) + 'deg) translateZ(' + courseRadius + 'px)';
    });
  }

  function setCarouselAngle(angle) {
    if (!carousel) return;
    carousel.style.transform = 'translateZ(-' + courseRadius + 'px) rotateY(' + angle + 'deg)';
  }

  function setCarouselActive(index) {
    courseIndex = ((index % courseTotal) + courseTotal) % courseTotal;
    courseCards.forEach(function (card, i) {
      card.classList.toggle('active', i === courseIndex);
    });
    var cur = document.getElementById('carouselCurrent');
    if (cur) cur.textContent = String(courseIndex + 1).padStart(2, '0');
  }

  if (carousel && courseTotal) {
    var totalEl = document.getElementById('carouselTotal');
    if (totalEl) totalEl.textContent = String(courseTotal).padStart(2, '0');

    layoutCarousel();
    setCarouselAngle(0);
    setCarouselActive(0);

    var prevBtn = document.getElementById('carouselPrev');
    var nextBtn = document.getElementById('carouselNext');

    function goToCourse(index) {
      setCarouselActive(index);
      setCarouselAngle(-courseTheta * courseIndex);
    }
    if (prevBtn) prevBtn.addEventListener('click', function () { goToCourse(courseIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goToCourse(courseIndex + 1); });
  }

  /* ==================== NAV: smooth-scroll + active state ==================== */
  (function initNav() {
    var links = document.querySelectorAll('.site-nav [data-target], .skip-link[data-target]');
    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var id = link.getAttribute('data-target');
        var target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        if (smoother) {
          smoother.scrollTo(target, true, 'top top');
        } else {
          gsap.to(window, { duration: 1, ease: 'power2.inOut', scrollTo: { y: target, autoKill: true } });
        }
      });
    });

    ['about', 'experience', 'coursework', 'projects', 'contact'].forEach(function (id) {
      var navLink = document.querySelector('.nav-link[data-target="' + id + '"]');
      var section = document.getElementById(id);
      if (!navLink || !section) return;
      ScrollTrigger.create({
        trigger: section,
        start: 'top center',
        end: 'bottom center',
        onToggle: function (self) {
          if (self.isActive) {
            document.querySelectorAll('.nav-link').forEach(function (l) { l.classList.remove('active'); });
            navLink.classList.add('active');
          }
        }
      });
    });
  })();

  /* ==================== HERO: scramble name + idle letter motion ==================== */
  // Prime the hero sub/hint to their hidden pre-intro state (or reveal them
  // outright under reduced motion). The actual scramble + reveal is triggered
  // by the intro handoff (or immediately when there's no intro).
  function initName() {
    if (prefersReduced) {
      gsap.set(['.hero-sub', '.hero-scroll-hint'], { opacity: 1 });
      return;
    }
    gsap.set(['.hero-sub', '.hero-scroll-hint'], { opacity: 0, y: 16 });
  }

  // Scramble the name in, reveal the sub/hint, then start the idle letter motion.
  function playHeroIntro() {
    var el = document.getElementById('heroNameText');
    if (!el) return;

    if (prefersReduced) {
      gsap.set(['.hero-sub', '.hero-scroll-hint'], { opacity: 1 });
      return;
    }

    var finalText = el.textContent;

    function startIdle() {
      if (!window.SplitText) return;
      var split = new SplitText(el, { type: 'chars' });
      var chars = split.chars;
      gsap.set(chars, { display: 'inline-block', transformPerspective: 500 });

      function pulse() {
        var c = gsap.utils.random(chars);
        var tl = gsap.timeline({ onComplete: pulse, delay: gsap.utils.random(0.15, 0.9) });
        if (Math.random() < 0.5) {
          tl.to(c, { yPercent: gsap.utils.random(-45, -20), duration: 0.3, ease: 'power2.out' })
            .to(c, { yPercent: 0, duration: 0.55, ease: 'bounce.out' });
        } else {
          tl.to(c, { rotationX: 360, duration: 0.75, ease: 'power2.inOut' })
            .set(c, { rotationX: 0 });
        }
      }
      for (var i = 0; i < 3; i++) gsap.delayedCall(i * 0.4, pulse);
    }

    var tl = gsap.timeline();
    if (hasScramble) {
      tl.to(el, {
        duration: 3.0,
        scrambleText: { text: finalText, chars: 'upperAndLowerCase', speed: 0.4, revealDelay: 0.5 },
        ease: 'none'
      });
    }
    tl.to('.hero-sub', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, hasScramble ? '-=0.5' : 0)
      .to('.hero-scroll-hint', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.5')
      .add(startIdle);
  }

  /* ==================== ABOUT ME: "About Me" -> big tagline centered ====================
     "About Me" starts centered; on scroll the line slides left so "About Me" exits off the
     left edge and the full tagline ends centered at a large bold size. The tagline is sized
     to fit the viewport (so it's never clipped), and the fit target guarantees "About Me" is
     fully off-screen at the centered stop. Function-based values + invalidateOnRefresh keep it
     correct across resizes. */
  // Text Pressure (reactbits.dev/text-animations/text-pressure), weight axis only:
  // each letter's variable-font weight tracks how close the cursor is. Runs only
  // while the pointer is inside the section, then eases back to base and stops.
  var titlePressure = null;
  var contactPressure = null;
  function initTitlePressure(area, titleEl, chars, opts) {
    opts = opts || {};
    var hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!hoverCapable || !area || !titleEl || !chars || !chars.length) return null;

    // Resting weight sits mid-range so letters can bulge heavier toward the
    // cursor (up to WGHT_MAX) and thin out away from it (down to WGHT_MIN).
    var WGHT_MIN = opts.min != null ? opts.min : 300;
    var WGHT_MAX = opts.max != null ? opts.max : 700;
    var BASE = opts.base != null ? opts.base : 500;
    var distFactor = opts.distFactor != null ? opts.distFactor : 0.5;
    var lerp = opts.lerp != null ? opts.lerp : 0.2;
    var cursor = { x: -1e5, y: -1e5 };
    var mouse = { x: -1e5, y: -1e5 };
    var state = chars.map(function () { return BASE; });
    var active = false, raf = null;

    chars.forEach(function (ch) {
      ch.style.display = 'inline-block';
      ch.style.fontVariationSettings = "'wght' " + BASE;
      ch.style.willChange = 'font-variation-settings';
    });

    function onMove(e) { cursor.x = e.clientX; cursor.y = e.clientY; }
    function onEnter(e) {
      cursor.x = mouse.x = e.clientX;
      cursor.y = mouse.y = e.clientY;
      active = true;
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function onLeave() { active = false; } // frame() eases to BASE, then stops

    function frame() {
      mouse.x += (cursor.x - mouse.x) / 6;
      mouse.y += (cursor.y - mouse.y) / 6;
      var maxDist = Math.max(1, titleEl.getBoundingClientRect().width * distFactor);
      var settled = true;
      for (var i = 0; i < chars.length; i++) {
        var r = chars[i].getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var target = BASE;
        if (active) {
          var dx = mouse.x - cx, dy = mouse.y - cy;
          var t = Math.min(1, Math.sqrt(dx * dx + dy * dy) / maxDist);
          target = WGHT_MAX - (WGHT_MAX - WGHT_MIN) * t;
        }
        state[i] += (target - state[i]) * lerp;
        if (Math.abs(target - state[i]) > 0.6) settled = false;
        chars[i].style.fontVariationSettings = "'wght' " + Math.round(state[i]);
      }
      if (!active && settled) {
        for (var j = 0; j < chars.length; j++) chars[j].style.fontVariationSettings = "'wght' " + BASE;
        raf = null;
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    window.addEventListener('mousemove', onMove);
    area.addEventListener('mouseenter', onEnter);
    area.addEventListener('mouseleave', onLeave);

    return {
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = null;
        window.removeEventListener('mousemove', onMove);
        area.removeEventListener('mouseenter', onEnter);
        area.removeEventListener('mouseleave', onLeave);
        chars.forEach(function (ch) { ch.style.fontVariationSettings = ''; ch.style.willChange = ''; });
      }
    };
  }

  function buildAboutIntroDesktop(splitStore) {
    var line = document.getElementById('aboutIntroLine');
    var title = document.getElementById('aboutIntroTitle');
    var desc = document.getElementById('aboutIntroDesc');
    if (!line || !title || !desc) return;

    // "About Me" is visible and centered at rest; the tagline stays fully hidden
    // until the horizontal scrub begins (so none of the sentence peeks out).
    gsap.set(title, { opacity: 1 });
    gsap.set(desc, { opacity: 0 });

    var metrics = { T: 0, D: 0, G: 0 };
    // Size the tagline (bold, title-size base) down to fit the viewport, then record widths.
    // target = W - 2*gap + 40 -> tagline fully visible with side margins AND "About Me"
    // sits ~20px off the left edge when the tagline is centered.
    function measure() {
      desc.style.fontSize = '';
      var basePx = parseFloat(getComputedStyle(desc).fontSize) || 1;
      var gap = parseFloat(getComputedStyle(line).columnGap) || 0;
      var natural = desc.offsetWidth || 1;
      var target = window.innerWidth - 2 * gap + 40;
      var scale = Math.min(1, target / natural);
      desc.style.fontSize = (basePx * scale) + 'px';
      metrics.T = title.offsetWidth;
      metrics.D = desc.offsetWidth;
      metrics.G = parseFloat(getComputedStyle(line).columnGap) || 0;
    }
    measure();

    // Char-by-char reveal for "About Me" as the section rises into view.
    if (window.SplitText) {
      var titleSplit = new SplitText(title, { type: 'chars' });
      if (splitStore) splitStore.push(titleSplit);
      gsap.set(titleSplit.chars, { opacity: 0, yPercent: 120, rotationX: -50, transformOrigin: '50% 100%', transformPerspective: 500 });
      gsap.to(titleSplit.chars, {
        opacity: 1, yPercent: 0, rotationX: 0,
        duration: 0.75, ease: 'back.out(1.6)', stagger: 0.07,
        scrollTrigger: { trigger: '#about-intro', start: 'top 55%', once: true }
      });
      // Cursor-proximity weight "pressure" on the "About Me" letters.
      titlePressure = initTitlePressure(document.getElementById('about-intro'), title, titleSplit.chars);
    }

    function startX() { return (metrics.G + metrics.D) / 2; } // "About Me" centered
    function endX() { return -(metrics.T + metrics.G) / 2; }  // tagline centered

    gsap.set(line, { x: startX() }); // avoid a flash before ScrollTrigger renders

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#about-intro',
        start: 'top top',
        end: '+=' + Math.round(window.innerHeight * 1.8),
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onRefresh: measure
      }
    });
    tl.fromTo(line, { x: startX }, { x: endX, ease: 'none' }, 0)
      // Tagline fades in only as the horizontal scrub starts, then the line slides.
      .fromTo(desc, { opacity: 0 }, { opacity: 1, ease: 'power1.out', duration: 0.2 }, 0.03)
      // Short hold so the scroll ends with the tagline sitting centered.
      .to({}, { duration: 0.35 });
  }

  function buildAboutIntroStacked() {
    var targets = [document.getElementById('aboutIntroTitle'), document.getElementById('aboutIntroDesc')].filter(Boolean);
    if (!targets.length) return;
    gsap.set(targets, { y: 40 });
    gsap.to(targets, {
      opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.15,
      scrollTrigger: { trigger: '#about-intro', start: 'top 65%' }
    });
  }

  /* ==================== HEADER TEXT ANIMATIONS (one effect per section) ==================== */
  function revealIndex(index, section) {
    if (!index) return;
    gsap.set(index, { opacity: 0, y: 20 });
    gsap.to(index, {
      opacity: 1, y: 0, duration: 0.6, ease: 'power3.out',
      scrollTrigger: { trigger: section, start: 'top 80%' }
    });
  }

  function applyHeaderAnim(sectionSel, effect, splitStore) {
    var section = document.querySelector(sectionSel);
    if (!section) return;
    var title = section.querySelector('.section-title');
    var index = section.querySelector('.section-index');
    if (!title) return;

    if (effect === 'scramble') {
      var finalText = title.textContent;
      ScrollTrigger.create({
        trigger: section, start: 'top 78%', once: true,
        onEnter: function () {
          if (hasScramble) {
            gsap.from(title, {
              duration: 1.2,
              scrambleText: { text: finalText, chars: 'upperCase', speed: 0.7 },
              ease: 'none'
            });
          }
        }
      });
      revealIndex(index, section);
      return;
    }

    if (!window.SplitText) { revealIndex(index, section); return; }
    var split = new SplitText(title, { type: 'chars' });
    splitStore.push(split);
    var chars = split.chars;
    var from, to;

    if (effect === 'flip') {
      gsap.set(chars, { transformPerspective: 500 });
      from = { opacity: 0, rotationX: -95, y: 8 };
      to = { opacity: 1, rotationX: 0, y: 0, duration: 0.7, ease: 'back.out(1.7)', stagger: 0.04 };
    } else if (effect === 'wave') {
      from = { opacity: 0, y: 42 };
      to = { opacity: 1, y: 0, duration: 0.6, ease: 'sine.out', stagger: { each: 0.05 } };
    } else { // mask-rise
      title.style.display = 'inline-block';
      title.style.overflow = 'hidden';
      from = { yPercent: 115 };
      to = { yPercent: 0, duration: 0.85, ease: 'power4.out', stagger: 0.05 };
    }

    gsap.set(chars, from);
    to.scrollTrigger = { trigger: section, start: 'top 78%' };
    gsap.to(chars, to);
    revealIndex(index, section);
  }

  function buildHeaderAnims(splitStore) {
    applyHeaderAnim('#about', 'mask-rise', splitStore);
    applyHeaderAnim('#experience', 'flip', splitStore);
    applyHeaderAnim('#coursework', 'wave', splitStore);
    applyHeaderAnim('#projects', 'scramble', splitStore);
    applyHeaderAnim('#contact', 'mask-rise', splitStore);
  }

  /* ==================== CONTACT: heading reveal + email hover roll ==================== */
  function initContact(splitStore) {
    // Oversized heading rises in per-character on scroll (mask-rise pattern).
    var heading = document.getElementById('contactHeading');
    if (heading && window.SplitText) {
      var split = new SplitText(heading, { type: 'chars' });
      splitStore.push(split);
      heading.style.display = 'inline-block';
      heading.style.overflow = 'hidden';
      gsap.set(split.chars, { yPercent: 115 });
      gsap.to(split.chars, {
        yPercent: 0, duration: 0.85, ease: 'power4.out', stagger: 0.03,
        scrollTrigger: { trigger: '#contact', start: 'top 80%' }
      });
      // Dramatic cursor-proximity weight on the CTA heading (thinner at rest,
      // much bolder as the cursor sweeps across).
      contactPressure = initTitlePressure(
        document.getElementById('contact'),
        heading,
        split.chars,
        { min: 200, max: 700, base: 280, distFactor: 0.22, lerp: 0.38 }
      );
    }

    // Email centerpiece: wrap each character so it can roll up to a duplicate
    // on hover (CSS drives the motion). Hover-capable pointers only; touch and
    // reduced-motion keep the plain, selectable email text.
    var hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var emailText = document.querySelector('#contactEmail .contact-email-text');
    if (hoverCapable && emailText && !emailText.dataset.rollBuilt) {
      var text = emailText.textContent;
      emailText.textContent = '';
      for (var i = 0; i < text.length; i++) {
        var ch = text.charAt(i);
        var outer = document.createElement('span');
        outer.className = 'ce-char';
        var inner = document.createElement('span');
        inner.className = 'ce-char-inner';
        inner.setAttribute('data-ch', ch);
        inner.textContent = ch;
        inner.style.transitionDelay = (i * 0.012) + 's';
        outer.appendChild(inner);
        emailText.appendChild(outer);
      }
      emailText.dataset.rollBuilt = '1';
    }
  }

  /* ==================== SHARED REVEALS (desktop + mobile) ==================== */
  function buildReveals(splitStore) {
    // About copy — line-by-line reveal driven progressively by scroll (scrub).
    var aboutParas = document.querySelectorAll('#aboutCopy p');
    if (aboutParas.length && window.SplitText) {
      var aboutSplit = new SplitText('#aboutCopy p', { type: 'lines', linesClass: 'reveal-line' });
      splitStore.push(aboutSplit);
      gsap.set(aboutSplit.lines, { y: 32 });
      gsap.to(aboutSplit.lines, {
        opacity: 1, y: 0, ease: 'power2.out', stagger: 0.5,
        scrollTrigger: {
          trigger: '#about',
          start: 'top 75%',
          end: 'bottom 70%',
          scrub: 1
        }
      });
    }

    // Experience — spine draw + staggered items
    var spine = document.getElementById('timelineSpine');
    if (spine) {
      gsap.to(spine, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: '#timeline', start: 'top 80%', end: 'bottom 60%', scrub: true }
      });
    }
    var items = document.querySelectorAll('.timeline-item');
    if (items.length) {
      gsap.set(items, { y: 40 });
      gsap.to(items, {
        opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12,
        scrollTrigger: { trigger: '#timeline', start: 'top 70%' }
      });
    }
  }

  /* ==================== PROJECTS: staggered row reveal ==================== */
  function showProjectRowsIfInView() {
    var projects = document.getElementById('projects');
    var rows = document.querySelectorAll('.project-row');
    if (!projects || !rows.length) return;
    var rect = projects.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.78) {
      gsap.set(rows, { opacity: 1, y: 0 });
    }
  }

  function revealProjects() {
    var rows = document.querySelectorAll('.project-row');
    if (!rows.length) return;
    gsap.set(rows, { opacity: 0, y: 40 });
    gsap.to(rows, {
      opacity: 1, y: 0, duration: 0.75, ease: 'power3.out', stagger: 0.14,
      scrollTrigger: {
        trigger: '#projects',
        start: 'top 72%',
        once: true
      }
    });
    showProjectRowsIfInView();
  }

  /* ==================== RESPONSIVE / MOTION BRANCHES ==================== */
  var mm = gsap.matchMedia();

  // ---------- DESKTOP: smoother + pins ----------
  mm.add('(min-width: 769px) and (prefers-reduced-motion: no-preference)', function () {
    var splitStore = [];

    // normalizeScroll is only needed for touch (iOS address-bar/scroll quirks);
    // on desktop it intercepts the wheel and adds jank, so gate it to touch.
    var isTouch = window.matchMedia('(hover: none)').matches;
    smoother = ScrollSmoother.create({
      wrapper: '#smooth-wrapper',
      content: '#smooth-content',
      smooth: 1,
      effects: false,
      normalizeScroll: isTouch
    });

    buildReveals(splitStore);
    buildAboutIntroDesktop(splitStore);
    buildHeaderAnims(splitStore);
    initContact(splitStore);

    // ----- Coursework carousel spin (pinned, scrubbed) -----
    if (carousel && courseTotal) {
      carousel.style.transition = 'none';
      ScrollTrigger.create({
        trigger: '#coursework',
        start: 'top top',
        end: '+=' + (window.innerHeight * 2.2),
        pin: '#courseworkPin',
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          var angle = -self.progress * courseTheta * courseTotal;
          setCarouselAngle(angle);
          setCarouselActive(Math.round((-angle) / courseTheta));
        }
      });
    }

    // ----- Projects: staggered row reveal -----
    revealProjects();

    ScrollTrigger.refresh();
    showProjectRowsIfInView();

    return function cleanup() {
      if (smoother) { smoother.kill(); smoother = null; }
      if (carousel) carousel.style.transition = '';
      if (titlePressure) { titlePressure.destroy(); titlePressure = null; }
      if (contactPressure) { contactPressure.destroy(); contactPressure = null; }
      splitStore.forEach(function (s) { if (s && s.revert) s.revert(); });
      // Reset the About Me line so the mobile/reduced layout starts clean.
      var descEl = document.getElementById('aboutIntroDesc');
      if (descEl) descEl.style.fontSize = '';
      gsap.set('#aboutIntroLine', { clearProps: 'transform' });
      gsap.set(['#aboutIntroTitle', '#aboutIntroDesc'], { clearProps: 'opacity,transform' });
      // SplitText.revert() restores the heading text but not the inline styles
      // we set for the mask-rise, so clear them explicitly.
      var contactHeading = document.getElementById('contactHeading');
      if (contactHeading) { contactHeading.style.display = ''; contactHeading.style.overflow = ''; }
    };
  });

  // ---------- MOBILE: no pins, simple fades ----------
  mm.add('(max-width: 768px) and (prefers-reduced-motion: no-preference)', function () {
    var splitStore = [];
    buildReveals(splitStore);
    buildAboutIntroStacked();
    buildHeaderAnims(splitStore);
    initContact(splitStore);

    // Project cards fade in stacked (no tilt on touch)
    revealProjects();

    ScrollTrigger.refresh();
    showProjectRowsIfInView();

    return function cleanup() {
      splitStore.forEach(function (s) { if (s && s.revert) s.revert(); });
      if (contactPressure) { contactPressure.destroy(); contactPressure = null; }
      var contactHeading = document.getElementById('contactHeading');
      if (contactHeading) { contactHeading.style.display = ''; contactHeading.style.overflow = ''; }
    };
  });

  // ---------- REDUCED MOTION: everything visible, no scroll effects ----------
  mm.add('(prefers-reduced-motion: reduce)', function () {
    gsap.set([
      '#aboutIntroTitle', '#aboutIntroDesc', '.timeline-item', '.reveal-line',
      '.hero-sub', '.hero-scroll-hint', '.section-title', '.section-index',
      '.project-row', '#timelineSpine'
    ], { clearProps: 'all', opacity: 1 });
    var spine = document.getElementById('timelineSpine');
    if (spine) gsap.set(spine, { scaleY: 1 });
  });

  /* ==================== PROJECTS: detail modal + image zoom ==================== */
  (function initProjectModals() {
    var modal = document.getElementById('projectModal');
    var titleEl = document.getElementById('projectModalTitle');
    var galleryEl = document.getElementById('projectGallery');
    var closeBtn = document.getElementById('projectModalClose');
    var zoom = document.getElementById('zoomModal');
    var zoomImg = document.getElementById('zoomModalImg');
    var zoomCap = document.getElementById('zoomModalCaption');
    var zoomClose = document.getElementById('zoomModalClose');
    if (!modal || !galleryEl || !zoom) return;

    var A = 'assets/projects/';
    var PROJECTS = {
      g34l: {
        title: 'G34L Midplane Voltage Drop',
        story: {
          lead: 'I set out to measure DC voltage drop (\u0394V) and temperature rise (\u0394T) across a Nokia G34L midplane under increasing load. I built a worst-case single-PSU test bench, staged current to 150 A, and logged sense points at both ends of the board. The goal was a clear read on whether IR drop stays in spec\u2014or whether the midplane needs a bus bar.',
          sections: [
            {
              heading: 'Will the midplane need a bus bar?',
              body: [
                'The question was direct: under heavy load on a single PSU, does voltage at the far end of the midplane stay within tolerance?',
                'I needed to stress the power distribution network in the worst realistic configuration and quantify both electrical drop and thermal rise along the board.'
              ]
            },
            {
              heading: 'How we simulated worst-case delivery',
              body: [
                'A 12 V backplane fed two PSUs, with only one active on 208 V input\u2014the absolute worst case for delivery. Cooling stayed fixed at 50% fan duty.',
                'A four-channel electronic load drew current at midplane positions B1, C1, B2, and C2. Four DMM sense points (A1, D1 near the PSU; C4, D4 at the far end) and two temperature probes (T1 near PSU, T2 at the far end) captured electrical and thermal gradients along the board.'
              ]
            },
            {
              heading: 'Building the high-current harness',
              body: [
                'The experiment required custom high-current wiring and careful mechanical integration. I fabricated 6 AWG harnesses with crimped ring terminals and heat-shrink insulation to route load current from the electronic load to the backplane.',
                'Loads were placed to maximize \u0394V between sense points while keeping cable routing compatible with the chassis envelope. Four low-duty 24 AWG sense leads with banana jacks fed the DMMs, and digital thermometer probes tracked thermal rise at both ends of the midplane.',
                'I sealed the chassis top with tape and beeswax cable ties to approximate production airflow during the run.'
              ]
            },
            {
              heading: 'How we stepped load and logged data',
              body: [
                'Measurements started at 0 A baseline, then continued at each programmed load step.',
                'I also captured readings at intermediate totals (4 A, 16 A, 40 A, 80 A, 100 A, and 150 A) to map how IR drop and dissipation evolved across the midplane.'
              ]
            }
          ],
          specs: [
            'Backplane voltage: 12 V',
            'Power supplies: 2 installed; 1 active on 208 V input (worst case)',
            'Fan speed: fixed at 50%',
            'Electronic load: 1 unit, 4 channels (CH1\u2013CH2: 300 W max; CH3\u2013CH4: 600 W max)',
            'Load positions: B1, C1, B2, C2',
            'DMM sense points: A1, D1 (PSU end), C4, D4 (far end)',
            'Temperature probes: T1 (PSU end), T2 (far end)'
          ],
          loadTable: {
            headers: ['Step', 'CH1', 'CH2', 'CH3', 'CH4', 'Total'],
            rows: [
              ['1', '1 A', '1 A', '1 A', '1 A', '4 A / 48 W'],
              ['2', '10 A', '10 A', '10 A', '10 A', '40 A / 480 W'],
              ['3', '20 A', '20 A', '20 A', '20 A', '80 A / 960 W'],
              ['4', '25 A', '25 A', '25 A', '25 A', '100 A / 1200 W'],
              ['5', '25 A', '25 A', '50 A', '50 A', '150 A / 1800 W']
            ]
          }
        },
        photos: [
          { src: A + 'g34l-backplane.jpg', caption: 'G34L midplane on the bench before harnessing \u2014 the PCB that distributes 12 V across the chassis.' },
          { src: A + 'g34l-wiring.jpg', caption: '6 AWG load cables with crimped ring terminals and heat-shrink insulation for high-current delivery to the backplane.' },
          { src: A + 'g34l-loads.jpg', caption: 'Load placement and cable routing tuned to maximize IR drop between sense points while preserving chassis fit.' },
          { src: A + 'g34l-chassis.jpg', caption: 'Midplane seated in the chassis with harness routed through the top opening.' },
          { src: A + 'g34l-sealed.jpg', caption: 'Chassis top sealed and cables secured with beeswax ties to mimic production airflow conditions.' },
          { src: A + 'g34l-programming.jpg?v=4', caption: 'Programming the four-channel electronic load for the staged current steps.' },
          { src: A + 'g34l-setup.jpg', caption: 'Full bench setup: PSU, electronic load, DMMs, and temperature instrumentation ready for characterization.' }
        ]
      },
      das: {
        title: 'Fiber DAS Vehicle Detection',
        story: {
          lead: 'Roadside fiber can sense vibration for kilometers\u2014but can a cabinet at the cable head detect passing vehicles in real time, without a data-center power budget? I helped build and downscale a CPU detection pipeline from an RTX workstation to Marvell network silicon, keeping 48/48 detection parity at every platform.',
          sections: [
            {
              heading: 'Can a roadside box detect cars from fiber vibrations?',
              body: [
                'Most infrastructure already has fiber in the ground. Distributed Acoustic Sensing (DAS) turns that cable into a continuous line of vibration sensors\u2014laser pulses scatter back from every point, and mechanical disturbances modulate the returning optical signal.',
                'The research team\u2019s goal was on-site, real-time vehicle detection at the cable head: process the stream as it arrives, flag moving vehicles with enough confidence to act on, and do it without a rack of servers or a data-center power budget in a roadside cabinet.'
              ]
            },
            {
              heading: 'What each acquisition window looks like',
              body: [
                'Each acquisition produces a strain-rate matrix: roughly fourteen thousand spatial channels sampled at about 238 Hz, forming a grid on the order of fourteen thousand channels by nine thousand time samples per window.',
                'That is about thirty-eight seconds of sensing over roughly seventy kilometers, with points spaced about five meters apart. Raw optical phase is unwrapped and differentiated to strain-rate, then bandpass filtered (2\u201340 Hz) to isolate vehicle energy.',
                'On a waterfall plot, stationary sources appear as horizontal bands. A moving vehicle leaves a diagonal streak whose slope encodes apparent speed along the fiber.'
              ]
            },
            {
              heading: 'How we find diagonal vehicle tracks',
              body: [
                'We explored three architectures before settling on one that could run in real time on CPU. A full-fiber envelope detector worked in the lab but wanted GPU-scale FFTs.',
                'A classical CV pipeline (Sobel, Hough, DBSCAN) was fragile and lacked physics-grounded confidence. The active system uses slant-stack moveout search: find energy seeds in the road-adjacent region, cut local patches, and scan a fan of apparent velocities\u2014where the trial slope matches a real vehicle, energy stacks coherently.',
                'A physics gate then confirms stripe contrast, vehicle-like speed (8\u201345 m/s), and spatial persistence. A small CNN was trained but rarely fired confidently; the decision stayed with the physics gate.'
              ]
            },
            {
              heading: 'Meeting the real-time deadline',
              body: [
                'Real time meant a concrete budget: each window covers about thirty-eight seconds of stream time, and processing must finish before the next window needs the same compute.',
                'A rolling buffer lives in shared memory. Each core owns a channel slab, runs bandpass and slant-stack seeding, applies the physics gate with correct global indexing, and returns fused detections.',
                'A tripwire gate at a configured channel projects vehicle tracks into directional counts. Scheduling adapts to recent compute times rather than a naive fixed timer.'
              ]
            },
            {
              heading: 'Stepping down from GPU to field silicon',
              body: [
                'We did not start at the edge. Development began on an RTX Pro 6000 workstation for fast iteration, then stepped down platform by platform, measuring real-time margin and detection parity at every stage.',
                'Jetson Thor became the reference edge node (~18.8 s per file, ~50% headroom, ~25 W). DGX Spark and Jetson Orin supported batch validation. A deliberately minimal 6-vCPU VM proved GPU was unnecessary at two workers (~29.9 s, 48/48 parity).',
                'The field-oriented target was Marvell\u2019s CN10624\u2014a 24-core Arm Neoverse-N2 network processor\u2014where I rebuilt Python from standalone binaries (no compiler on board) and validated the full chain over serial console.',
                'On Neoverse-N2 the bottleneck flipped from preprocessing to slant-stack, a reminder that platform optimization is not one-size-fits-all.'
              ]
            },
            {
              heading: 'Did parity hold across platforms?',
              body: [
                'On a twelve-file batch against hand-checked ground truth, the pipeline produced forty-eight raw candidates and sixteen high-confidence vehicles after the physics gate.',
                'The confirmed set was stable across every platform profiled\u201448/48 detection parity between Jetson, VM, and CN10624 runs. Faster or slower was acceptable; different answers were not.'
              ]
            },
            {
              heading: 'Next step: mapping slant-stack to an FPGA',
              body: [
                'On Arm, slant-stack became the bottleneck—exactly the kind of work an FPGA does best. This is my proposed design for moving the detector into programmable logic. The data rate is small for an FPGA: ~14k channels at ~238 Hz is ~3.3 MS/s, so at 200 MHz there are ~60 clock cycles per sample, and a few time-multiplexed pipelines can serve every channel.',
                'Front end: unwrap optical phase and differentiate to strain-rate with a per-channel state word in BRAM, then run the 2–40 Hz Butterworth as two fixed-point IIR biquads (a 2 Hz FIR at 238 Hz would need hundreds of taps).',
                'Seeding: a cheap sum-of-squares energy detector flags seeds in the road-adjacent region. Each seed’s local patch (e.g. 64 channels × 2,048 samples) is written into BRAM banked one bank per channel, so all 64 channels can be read in the same cycle.',
                'Slant-stack core: a ROM stores precomputed per-channel delays for each trial speed (5 m spacing at 8–45 m/s is ~26–149 samples per channel). Delayed reads feed a 6-level pipelined adder tree that outputs one stacked sample per clock; squaring and accumulating gives a coherence score, and the peak picks the vehicle speed.',
                'Physics gate: simple comparators check stripe contrast, the 8–45 m/s speed range, and spatial persistence, so only compact detections (time, position, speed, confidence) leave the fabric. Verification would mirror the project’s bar: a bit-accurate Python model, stage-by-stage comparison in Verilator on recorded DAS files, and 48/48 parity before running on hardware.'
              ]
            }
          ],
          specsTitle: 'Key parameters',
          specs: [
            'Strain-rate grid: ~14k channels \u00d7 ~9k samples/window @ ~238 Hz',
            'Sensing span: ~70 km fiber, ~5 m channel spacing',
            'DSP: 4th-order Butterworth bandpass 2\u201340 Hz',
            'Real-time budget: 38 s per processing window',
            'Jetson Thor: ~18.8 s/file, ~25 W, ~50% headroom',
            'VM (2 workers): ~29.9 s/file, ~11 GB RSS, 48/48 parity',
            'Marvell CN10624 (2 workers): ~27.6 s/file, ~27% headroom, 48/48 parity'
          ],
          loadTable: {
            title: 'Hardware profiling arc',
            headers: ['Stage', 'Platform', 'Role'],
            rows: [
              ['Lab development', 'RTX Pro 6000', 'Fast iteration, early GPU-heavy pipelines'],
              ['Primary edge target', 'Jetson Thor', '~50% headroom, ~25 W'],
              ['Team benchmarking', 'DGX Spark', 'Batch validation / regression'],
              ['Edge baseline', 'Jetson Orin', 'Generational comparison'],
              ['Minimum compute', '6-vCPU VM (2 workers)', 'Proved GPU unnecessary'],
              ['Field selection', 'Marvell CN10624', '48/48 parity, infrastructure-grade']
            ]
          }
        },
        photos: [
          { src: A + 'das-principle.png', caption: 'Distributed Acoustic Sensing: a Silixa iDAS unit sends laser pulses through the fiber; acoustic fields modulate backscattered light returned for processing.' }
        ],
        hardwarePhotos: [
          { src: A + 'das-hw-rtx.jpg', caption: 'RTX Pro 6000 workstation \u2014 lab development and early GPU-heavy pipeline iteration.' },
          { src: A + 'das-hw-thor.jpg', caption: 'Jetson Thor \u2014 reference edge platform (~18.8 s/file, ~50% real-time headroom, ~25 W).' },
          { src: A + 'das-hw-dgx-spark.jpg', caption: 'NVIDIA DGX Spark \u2014 team benchmarking and batch regression runs.' },
          { src: A + 'das-hw-orin.jpg', caption: 'Jetson AGX Orin \u2014 generational edge baseline and CPU/GPU decoupling checks.' },
          { src: A + 'das-hw-marvell.jpg', caption: 'Marvell CN10624 (OCTEON 10-class Arm board) \u2014 field-oriented target with 48/48 detection parity.' }
        ]
      },
      beehive: {
        title: 'Beehive Acoustic Anomaly Detection',
        story: {
          lead: 'I partnered with an IIT professor to monitor honeybee colonies through in-hive sensing\u2014first in his lab, then remotely from a US apiary five minutes from home. I built a battery-powered sensor node and streamed weeks of synchronized audio, temperature, humidity, light, and hive mass for cross-climate anomaly detection.',
          sections: [
            {
              heading: 'What we were trying to learn across two continents',
              body: [
                'An ECE professor at IIT had an ongoing program to monitor honeybee colonies through in-hive sensing. My role was to replicate and extend that work for Apis mellifera\u2014the Western honey bee common in the United States\u2014and compare how different environmental conditions shape colony behavior.',
                'The cross-site goal was straightforward: pair acoustic signatures with temperature, humidity, light, and hive mass on both sides of the ocean and see whether the same anomalies appear under different climates.'
              ]
            },
            {
              heading: 'Learning the reference setup in person',
              body: [
                'I visited his lab at the start of summer to study the reference setup: where sensors sit relative to the brood nest, how audio is sampled without drowning in fan noise, and how his team labels events in the recordings.',
                'After returning home, we continued the collaboration remotely\u2014me building and deploying the US node while he provided baselines and feedback on the data streams.'
              ]
            },
            {
              heading: 'Why a healthy hive has a signature hum',
              body: [
                'A healthy colony sounds like a low, continuous hum: thousands of wing beats, fanning, and thoracic vibrations stacking into a dense buzz roughly between 100 and 1000 Hz, often strongest around 200\u2013500 Hz.',
                'Researchers use those sounds as a non-invasive vital sign. Queenlessness tends to make the hive noisier at lower frequencies; pre-swarm agitation shows up as rising amplitude and a shift toward 300\u2013600 Hz as workers prepare to leave.',
                'A weakening colony can slowly lose acoustic energy altogether. Audio alone is ambiguous\u2014the same frequency band can mean different things\u2014which is why we paired the microphone with environmental and mechanical sensors.'
              ]
            },
            {
              heading: 'What went on the perfboard',
              body: [
                'I built a battery-powered field logger on perfboard around an Arduino for acquisition and an ESP8266 NodeMCU for Wi-Fi upload. Power came from Li-ion cells through a TP4056 charger module, an LDO, and a step-down converter to feed the mixed 3.3 V / 5 V rails.',
                'A DHT22 tracked temperature and humidity, a TSL2561 measured ambient light, and a DGZZI water-level sensor monitored the hive\u2019s feeder reservoir. Hive mass trends came from a 10 kg load cell with an HX711 front-end to boost the microvolt-level signal.',
                'A DEVMO electret microphone captured in-hive audio. The stack was deliberately modular so I could swap boards during bring-up without rewiring the whole hive.'
              ]
            },
            {
              heading: 'Finding a host apiary close enough to iterate',
              body: [
                'Once the prototype ran reliably on the bench, I presented it to the NJ Beekeepers Association to find a host apiary. Several members were interested; I ended up working with Lew Goldberg, whose hives were only about five minutes from home.',
                'That proximity mattered\u2014beekeeping is hands-on, and I needed to iterate on mounting, cable routing, and power without long travel every time something needed adjustment.'
              ]
            },
            {
              heading: 'How data flowed back for comparison',
              body: [
                'In the field the node logged continuously and pushed files to an FTP server I hosted at home, giving me a steady stream of synchronized environmental readings and audio segments to compare against the professor\u2019s India-side dataset.',
                'The long-running capture is what made cross-climate comparison possible: you need weeks of baseline hum before a queen event or weather swing stands out in the features we used for anomaly detection.'
              ]
            }
          ],
          specsTitle: 'Sensor node BOM',
          specs: [
            'Power: Li-ion cells, TP4056 charging module, LDO on perfboard, step-down converter',
            'MCU / connectivity: Arduino (acquisition), ESP8266 NodeMCU v1 (Wi-Fi upload)',
            'Environment: DHT22 (temperature + relative humidity), TSL2561 (ambient light), DGZZI water-level sensor',
            'Mechanics: 10 kg load cell + HX711 amplifier (hive mass trend)',
            'Audio: DEVMO electret microphone module',
            'Field: battery-powered standalone enclosure, FTP upload to home server'
          ]
        },
        photos: [
          { src: A + 'beehive-farm.jpg', caption: 'Field visit in beekeeper gear before deploying the monitoring node at Lew Goldberg\u2019s apiary.' },
          { src: A + 'beehive-sensors.jpg', caption: 'Perfboard sensor stack: load-cell front-end, environmental sensors, microphone, and power/charging path.' }
        ]
      },
      pfizer: {
        title: 'Pfizer Software Access Classifier',
        story: {
          lead: 'Pfizer employees request software access through free-text tickets\u2014and reviewers have to judge each one against role and project context. Our summer team built a classifier that recommends grant, deny, or escalate without keyword shortcuts, trained entirely on-prem with human review still in the loop.',
          sections: [
            {
              heading: 'Why a ticket queue needs a consistent first pass',
              body: [
                'Employees request access to software and hardware through internal ticketing\u2014free-text messages describing what they need, why they need it, and how urgently. Reviewers must decide whether each request is appropriate for the requester\u2019s role and project context.',
                'At enterprise scale that queue is slow, inconsistent, and hard to staff uniformly. The goal of our summer project was a model that could read a request message and recommend whether access should be granted, denied, or escalated for human review\u2014not to replace judgment, but to give reviewers a consistent first pass.'
              ]
            },
            {
              heading: 'How we framed and evaluated the problem',
              body: [
                'We framed the task as supervised text classification on historical tickets paired with reviewer outcomes. After exploratory analysis we found the usual enterprise skew: far more legitimate requests than clear rejects, so class imbalance had to be handled explicitly in training and evaluation.',
                'We used a stratified train\u2013validation split, held out recent tickets to approximate production drift, and built a lightweight evaluation harness that tracked precision and recall separately for grant vs. deny recommendations\u2014because a false approval and a false rejection carry very different risk.'
              ]
            },
            {
              heading: 'Why we banned keyword auto-accept rules',
              body: [
                'A hard constraint from day one: no keyword-based auto-accept or auto-reject rules. Allowlists and blocklists are trivially gameable\u2014add the right product name or business justification and the ticket bypasses scrutiny.',
                'Instead we used TF-IDF character and word n-grams feeding a calibrated linear classifier, with features derived from the full message rather than brittle phrase gates. We later compared against a small fine-tuned text encoder; both learned distributed patterns of role-appropriate need vs. weak or mismatched justification.',
                'High-confidence predictions could pre-sort the queue, but binding grants still flowed through human review. We biased thresholds toward precision on auto-approvals: when the model was unsure, it routed to a person rather than guessing.'
              ]
            },
            {
              heading: 'Working inside sensitive-data boundaries',
              body: [
                'Request text sits next to employee identity, org structure, and system inventories\u2014data we could not treat casually. All development stayed on VPN-connected, approved workstations inside the corporate boundary.',
                'No external LLM or cloud APIs touched raw ticket content; no copying datasets to personal machines; minimal logging of message bodies during experimentation. Aggregated metrics and anonymized examples went through security review before they left the project sandbox.',
                'Model artifacts and notebooks lived in internal stores with access scoped to the team. Those limits shaped what we could iterate on quickly, but they were non-negotiable.'
              ]
            },
            {
              heading: 'How three interns shipped it',
              body: [
                'Three interns\u2014me (Rohit), Om, and Kriti\u2014built the pipeline under Lenny Grinberg\u2019s guidance. We split labeling review, feature experiments, and the evaluation harness; paired on code review so no single person owned the whole path from raw text to recommended action.',
                'At the end of the summer we presented the final model, its failure modes, and deployment recommendations to Pfizer executives: where automation helped, where humans had to stay in the loop, and why keyword shortcuts were the wrong tradeoff for access control.'
              ]
            }
          ],
          specsTitle: 'Stack & data handling',
          specs: [
            'Python, pandas, scikit-learn; optional small transformer baseline for comparison',
            'TF-IDF n-gram features + calibrated linear classifier (no keyword allow/block lists)',
            'Stratified train\u2013validation split with class-imbalance-aware evaluation',
            'On-prem / VPN-only development; no external APIs on raw request text',
            'Security-reviewed handling; minimal content logging; internal artifact storage',
            'Human-in-the-loop routing for low-confidence and high-risk grant decisions'
          ]
        },
        photos: [
          { src: A + 'pfizer-nyc.jpg', caption: "On-site at Pfizer's New York City branch." },
          { src: A + 'pfizer-interns.jpg', caption: 'With the Pfizer summer intern cohort.' }
        ]
      },
      airquality: {
        title: 'Urban Air Quality \u2014 Deep Learning',
        story: {
          lead: 'Over 91% of the world breathes air above WHO limits\u2014but the AQI alone does not tell you whether a policy will actually help. I built an LSTM that fuses EPA pollutants, traffic data, and NASA meteorology to forecast AQI and score countermeasures before cities commit resources.',
          sections: [
            {
              heading: 'Why AQI alone is not enough for policy decisions',
              body: [
                'Over 91% of the global population lives where air quality exceeds WHO limits. Fine particulate matter (PM2.5) drives much of the health burden\u2014respiratory disease, cardiovascular stress, premature mortality\u2014alongside criteria gases such as NO\u2082, SO\u2082, O\u2083, and CO.',
                'The Air Quality Index standardizes pollutant concentrations into a single score, but that score treats chemistry in isolation: it does not fold in meteorology (temperature, humidity, wind), traffic flow, or urban activity patterns that jointly set how pollution accumulates and disperses.',
                'There was also no practical way to quantify whether a proposed countermeasure\u2014transit promotion, dust controls, industrial caps\u2014would actually move the needle before committing resources.'
              ]
            },
            {
              heading: 'Pulling EPA, DOT, and NASA into one training set',
              body: [
                'The model pulls from three families of sources. Pollutant and AQI history came from the U.S. EPA (criteria gases, particulates, toxics).',
                'Traffic context used the U.S. DOT Open Data Catalog\u2014active work zones, site analytics, peak-hour counts, and high-density corridors\u2014with equivalent ministry or vendor feeds for cities outside the U.S.',
                'Meteorology came from NASA Giovanni MERRA-2 reanalysis. I wrote a pipeline that queries Giovanni by time window and coordinates, converts the returned heatmaps into tabular features, and lands everything in aligned CSV frames ready for training.'
              ]
            },
            {
              heading: 'Which features mattered, and how the LSTM fits',
              body: [
                'Before training, an Extra Trees Regressor ranked feature importance and surfaced the top ten drivers\u2014among them average wind speed, average relative humidity, maximum sustained wind speed, and average visibility (see the correlation heatmap and pairplot on the poster).',
                'The predictor is a single-layer LSTM with 100 units: it ingests a sequence of past observations and regresses the AQI at the next timestep.',
                'Training ran 500 epochs with batch size 32 (eight optimizer steps per epoch, ~4 ms each), completing a full fit in about 32 seconds\u2014fast enough to iterate on countermeasure what-if scenarios without waiting on heavier classical regressors.'
              ]
            },
            {
              heading: 'Scoring real countermeasures in Mumbai',
              body: [
                'Once the forward model was accurate, I used it to score historical relief actions by perturbing the parameters each policy would touch\u2014traffic peak hours, traffic concentration, criteria-gas levels, visibility\u2014and measuring the percent change in predicted AQI.',
                'Mumbai was the demonstration city: coastal meteorology, persistently poor air, and a string of interventions over the past five years made it a strong test case.',
                'Construction dust controls (2016) showed the largest modeled drop (\u221225.9%); promoting public transport (2019) and industrial emission controls (2019) landed near \u22129% and \u221211%; green initiatives (2022) were modest (\u22122.1%); a 2023 electric-vehicle push registered a slight increase (+8.3%), flagging that not every policy moves AQI in the expected direction under local conditions.'
              ]
            },
            {
              heading: 'How accurate was the model on holdout data?',
              body: [
                'On Mumbai 2019\u20132023 holdout data the LSTM reached a test RMSE of 0.266\u2014substantially below the conventional regression baselines plotted in Fig. 6. Sample traces for 2023 track observed AQI closely (Fig. 5).',
                'Forward forecasts for 2025 skew heavily toward unhealthy categories (80.2% unhealthy, 17.7% unhealthy for sensitive groups), underscoring why preemptive countermeasure selection matters.',
                'The runtime budget stays under one minute end-to-end, so analysts can explore parameter tweaks interactively rather than batching overnight jobs.'
              ]
            },
            {
              heading: 'From science fair to AJAS',
              body: [
                'The work advanced from proposal to poster with guidance from Mr. Craig Queenan and Dr. Dina Ellsworth. I presented at the Jersey Shore Science Fair, Delaware Valley Science & Engineering Fair, New Jersey Academy of Science (NJAS), and American Junior Academy of Science (AJAS), earning recognition at each.',
                'The longer-term goal is automated countermeasure recommendations\u2014for a high-traffic corridor like Chicago, the model would suggest which intervention and what deployment window best match the forecast meteorological, traffic, and pollutant state.'
              ]
            }
          ],
          specsTitle: 'Model & data parameters',
          specs: [
            'Pollutants: PM2.5, NO\u2082, SO\u2082, O\u2083, CO, lead + EPA AQI',
            'Meteorology (MERRA-2): temperature, humidity, wind speed, visibility, cloud-top pressure',
            'Traffic: peak hours, corridor concentration, work-zone activity',
            'Feature selection: Extra Trees Regressor \u2192 top 10 influential features',
            'LSTM: 100 units, 500 epochs, batch 32; ~32 s training; test RMSE 0.266 (Mumbai 2019\u20132023)',
            'Countermeasure demo city: Mumbai (2016\u20132023 interventions)'
          ]
        },
        photos: [
          { src: A + 'airquality-fair.jpg', caption: 'Presenting the research at the Delaware Valley Science & Engineering Fair.' }
        ],
        poster: {
          src: A + 'poster-full.png',
          caption: 'AJAS 2025 poster \u2014 Optimizing Air Quality: A Deep Learning Approach. Click a figure to enlarge.',
          hotspots: [
            { left: 26.89, top: 24.66, w: 22.65, h: 14.28, src: A + 'fig-cloud-pressure.png', label: 'Fig 2 \u00b7 Cloud-top pressure', caption: 'Average cloud-top pressure, Jan\u2013Feb 2024 (NASA MERRA-2).' },
            { left: 50.36, top: 41.47, w: 10.26, h: 14.67, src: A + 'fig-heatmap.png', label: 'Fig 3 \u00b7 Heatmap', caption: 'Feature-selection correlation heatmap.' },
            { left: 61.54, top: 41.47, w: 11.01, h: 14.67, src: A + 'fig-pairplot.png', label: 'Fig 4 \u00b7 Pairplot', caption: 'Feature-selection pairplot.' },
            { left: 27.18, top: 73.37, w: 22.10, h: 23.03, src: A + 'fig-lstm-regression.png', label: 'Fig 5 \u00b7 LSTM regression', caption: 'LSTM sample regression \u2014 Mumbai 2023.' },
            { left: 50.28, top: 75.77, w: 22.10, h: 18.22, src: A + 'fig-rmse.png', label: 'Fig 6 \u00b7 Model RMSE', caption: 'Model RMSE comparison \u2014 LSTM vs. baselines (Mumbai 2019\u20132023).' }
          ]
        }
      },
      systems: {
        title: 'Systems Labs: Cache, Malloc & Shell',
        story: {
          lead: 'Three from-scratch C systems labs\u2014a cache simulator and blocked matrix transpose, a full dynamic memory allocator, and a job-controlling Unix shell. Every design decision, debug session, and optimization was done by hand without AI assistants, working from man pages, textbook material, and reasoning about the machine. Correctness came from Valgrind, AddressSanitizer, MemorySanitizer, GDB, and invariant checkers\u2014not just green autograder scores.',
          sections: [
            {
              heading: 'Cache simulator & cache-optimized transpose',
              body: [
                'I built a full cache simulator (csim.c) that models arbitrary geometries\u2014set index bits s, associativity E, and block bits b, constrained only by s + b \u2264 64. It implements LRU replacement with a write-back / write-allocate policy, and reports hits, misses, evictions, dirty bytes remaining in cache, and dirty bytes evicted to memory.',
                'The CLI uses getopt and strtoul with validation for missing arguments, non-numeric inputs, out-of-range values, and unknown flags. Trace parsing is line-oriented via fopen/fgets/strtoul so malformed lines are rejected instead of silently accepted. Cache structures are calloc\u2019d so large geometries do not blow the stack, and the simulator passes Valgrind --leak-check=full with no leaks or invalid accesses.',
                'I also wrote three hand-crafted traces that produce exact hit/miss/eviction counts on direct-mapped and set-associative geometries\u2014requiring tag/set/offset splits worked out by hand. For the transpose (trans.c), I tuned separately for a 32\u00d732 case on a direct-mapped cache (s=5, E=1, b=6) and a 1024\u00d71024 case on an 8-way L1 (s=6, E=8, b=6), using blocking sized to fit one set\u2019s worth of lines and special-casing the diagonal to avoid conflict misses between rows of A and B that alias in a direct-mapped cache.'
              ]
            },
            {
              heading: 'Dynamic memory allocator',
              body: [
                'I implemented mm_init, malloc, free, realloc, calloc, and a heap consistency checker mm_checkheap on top of a simulated mem_sbrk primitive, targeting space utilization and throughput across a full 64-bit address space.',
                'The free-list design evolved through three stages: implicit list \u2192 explicit doubly-linked list \u2192 segregated free lists with size-class bucketing, which was the main throughput win. Boundary-tag coalescing merges adjacent free blocks across all four prev/next allocated cases. Internal fragmentation dropped by eliminating footers on allocated blocks (stealing a bit in the next header for previous-allocation status), shrinking the minimum block size for small free blocks that do not need both next and prev pointers, and compressing headers\u2014while keeping every returned pointer 16-byte aligned.',
                'mm_checkheap walks the implicit block list and every segregated free list, checking prologue/epilogue integrity, alignment, header/footer consistency, the no-adjacent-free invariant, free-list pointer symmetry, and correct size bucketing. Bugs were hunted with GDB (including hprobe on the emulated 64-bit heap), AddressSanitizer, and MemorySanitizer. Pointer work is structured through structs and unions, with unavoidable arithmetic confined to a handful of helpers.'
              ]
            },
            {
              heading: 'Unix shell (tsh)',
              body: [
                'I built a Linux shell that supports foreground/background job control, signal handling, I/O redirection, and the standard jobs/bg/fg/quit built-ins\u2014correctly managing a job list under concurrent SIGCHLD delivery from multiple children.',
                'After fork and before execve, the child calls setpgid(0, 0) so Ctrl-C does not kill the shell with the foreground job. SIGINT and SIGTSTP are forwarded to the entire foreground process group. Reaping happens only in the SIGCHLD handler via waitpid(-1, \u2026, WNOHANG | WUNTRACED) in a loop, so coalesced signals from near-simultaneous exits are all handled. Foreground wait uses sigsuspend on a mask that blocks SIGCHLD\u2014no busy-waiting or sleep hacks, and no race between checking the job list and sleeping.',
                'Every access to the shared job list is bracketed by sigprocmask that blocks SIGCHLD, SIGINT, and SIGTSTP. Handlers save/restore errno and use only async-signal-safe functions. I/O redirection for < and > (including the jobs built-in) is done with dup2 in the child before execve, and system-call failures such as bad filenames or failed forks recover instead of exiting the shell.'
              ]
            }
          ],
          specsTitle: 'What these labs demonstrate',
          specs: [
            'Memory hierarchy: tag/set/offset decomposition, associativity, LRU, write-back/write-allocate, and conflict vs. capacity vs. compulsory misses',
            'Cache-conscious algorithm design: blocking and diagonal special-casing so a transpose does not thrash a direct-mapped cache',
            'Heap organization: free-list structures, boundary-tag coalescing, and the utilization-vs-throughput tradeoff',
            'Fragmentation control: footer elimination, minimum-block tricks, and size-class segregated lists',
            'Process control: fork, execve, waitpid, setpgid, and parent/child signal semantics',
            'Signal concurrency: blocking, pending-signal coalescing, sigsuspend waits, and async-signal-safety as a hard constraint',
            'Bit-level C and defensive systems programming: alignment, robust parsing, and invariant-based heap/cache/job-list checking'
          ]
        },
        photos: []
      },
      nba: {
        title: 'NBA In-Game Win Probability (FPGA)',
        story: {
          lead: 'I built an FPGA-friendly SystemVerilog Monte Carlo engine that estimates each team\u2019s win probability from an in-progress NBA game state\u2014score differential, time remaining, and possession. Sixteen parallel simulation cores, each driven by a Marsaglia xorshift32 RNG, replay possessions until the clock expires and aggregate thousands of trials under Verilator. A Python CLI pulls live or scheduled games from ESPN\u2019s public scoreboard API and runs the simulator in one step.',
          sections: [
            {
              heading: 'Why Monte Carlo on hardware?',
              body: [
                'In-game win probability is everywhere in sports analytics and broadcasts. Estimating it by simulating remaining possessions is a natural fit for hardware parallelism: each trial is independent, short, and RNG-heavy.',
                'The goal was to express that algorithm as synthesizable SystemVerilog suitable for FPGA mapping, verify it with Verilator, and connect it to real NBA game state via a lightweight Python front-end\u2014without paid sports data APIs or machine-learning frameworks.'
              ]
            },
            {
              heading: 'RTL architecture',
              body: [
                'The design layers from RNG \u2192 possession model \u2192 trial core \u2192 parallel aggregator \u2192 C++ testbench \u2192 Python CLI/backtest.',
                'xorshift32 implements a full 32-bit Marsaglia step per cycle (shifts 13, 17, 5). possession_outcome combinationally maps RNG bits to points and duration. sim_core is an IDLE/SIM/FINISH FSM that runs one game trial from a unique CORE_ID seed. monte_carlo_top instantiates 16 cores, runs 4096 trials, and aggregates wins_a / total_trials.',
                'Each core seeds with base_seed XOR (CORE_ID * 0x9E3779B9). While run stays high, a finished core reloads the initial game state and starts another trial without reloading the RNG, keeping consecutive trials decorrelated.'
              ]
            },
            {
              heading: 'Possession model',
              body: [
                'Outcome rolls use rand_val[15:0] out of 65536. Possession duration is 8 + rand_val[19:16] (uniform 8\u201323 seconds, ~15.5 average). Expected points per possession is about 1.16, matching NBA averages.',
                'Probability mass: 50% turnover/miss (0 pts), 32% made 2 or two free throws (2), 14% made 3 (3), 2% single free throw (1), 2% and-1 on a 3 (4).'
              ]
            },
            {
              heading: 'CLI, ESPN feed, and historical backtest',
              body: [
                'make cli fetches today\u2019s ESPN scoreboard, prefers live games, prompts for possession, writes game_state.txt, builds the simulator if needed, and prints win probabilities for both teams.',
                'The backtest evaluates the fixed possession model\u2014no neural weights. For 50 finished games sampled from November 2024\u2013March 2025, it picks a random mid-game play with 120\u20132400 seconds remaining, runs MCWP, and checks whether the favorite matched the final winner.',
                'Results: 72.0% favorite-match accuracy, mean |p \u2212 outcome| of 0.309, and Brier score 0.152 (0 = perfect, ~0.25 \u2248 coin flip). Known limits include no overtime strategy, no team-specific ratings or home-court factor, and imperfect possession inference from ESPN play team ids.'
              ]
            }
          ],
          specsTitle: 'Design & evaluation',
          specs: [
            '16 parallel sim_core instances; 4096 trials per run under Verilator',
            'Marsaglia xorshift32 RNG; possession duration 8\u201323 s; ~1.16 expected points/possession',
            'Stack: SystemVerilog RTL + Verilator C++ testbench + Python ESPN CLI/backtest',
            'Backtest: 50 mid-game snapshots (Nov 2024\u2013Mar 2025) \u2192 72% favorite-match accuracy, Brier 0.152'
          ],
          links: [
            { href: A + 'nba-mcwp-report.pdf', label: 'Download project report (PDF)' }
          ]
        },
        photos: [
          { src: A + 'nba-cover.jpg?v=3', caption: 'NBA In-Game Win Probability \u2014 SystemVerilog Monte Carlo engine with Verilator + ESPN front-end.' }
        ]
      },
      g34ltelemetry: {
        title: 'G34L Fleet Telemetry Platform',
        story: {
          lead: 'A centralized service, hosted on a single VM, that periodically logs into optical shelves worldwide over SSH or Telnet, runs a defined command set (fan, temperature, PSU, and inventory), lands raw output into a data lake, parses it downstream into SQLite and InfluxDB, visualizes trends in Grafana, updates Jira inventory records, and alerts on-call staff in Microsoft Teams when readings breach thresholds.',
          sections: [
            {
              heading: 'Why a fleet-wide shelf monitor?',
              body: [
                'G34L optical shelves are deployed globally, but health and inventory data only exist at login time\u2014scattered across CLI sessions, spreadsheets, and ad-hoc checks. Operations needs a single pipeline that collects the same commands on a schedule, preserves raw output for audit, and turns it into dashboards, alerts, and up-to-date Jira inventory without manual shelf visits.',
                'The design keeps collection dumb and parsing smart: the collector writes verbatim CLI text to an append-only lake; downstream parsers produce structured records idempotently so re-parsing is always safe.'
              ]
            },
            {
              heading: 'Architecture at a glance',
              body: [
                'A version-controlled JSON inventory in Git tracks every G34L. The collector on the VM reads that file, pulls credentials from a secrets manager, and connects to each shelf in parallel (with a per-shelf mutex to prevent simultaneous logins).',
                'Command output is written as-is to the raw data lake, tagged with shelf name, timestamp, and command. Parsers read unprocessed lake files within ~5 minutes of batch completion; inventory attributes upsert to SQLite, fan/temp/PSU time series append to InfluxDB. Grafana reads InfluxDB for dashboards and alert rules, firing a Teams webhook on sustained breach. Once a day, a Jira sync job reads the latest parsed state from SQLite and pushes diffs into PSSINV using Ryan Hausmann\u2019s wrapper.'
              ]
            },
            {
              heading: 'Collector & session handling',
              body: [
                'Netmiko provides unified SSH and Telnet handling. G34L shelves require entering a sub-CLI after login (client at the Linux prompt, exit at the end), so the session handler manages that prompt transition explicitly.',
                'A parallel worker pool respects per-shelf mutexes. Per-command and per-session timeouts, exponential backoff on retries, and a heartbeat metric make a stalled collector itself alertable. Proposed cadence: fan/temperature/PSU every 5\u201310 minutes; full inventory hourly.'
              ]
            },
            {
              heading: 'Raw data lake layout',
              body: [
                'Every command\u2019s raw output lands append-only under lake/shelf=<name>/date=YYYY-MM-DD/<session_id>/. Each session carries _session.json (metadata and command manifest) plus one <command>.txt per CLI invocation\u2014verbatim, unparsed text.',
                'Each entry records shelf_name, timestamp_utc, command string, raw_output, session_id, and exit_status (OK / timeout / auth-fail / parse-later). The lake is the source of truth; parsers never depend on live shelf access.'
              ]
            },
            {
              heading: 'Why SQLite and InfluxDB\u2014not one database',
              body: [
                'SQLite holds \u201cthe current state\u201d: parsed inventory attributes and an SN \u2192 PSSINV issue-key cache consumed by the daily Jira sync (SN, MAC, mnemonic, module APN, part type).',
                'InfluxDB holds fan speed, temperature, and PSU time series\u2014purpose-built for range queries and native Grafana integration. SQLite is not a time-series store; InfluxDB is not designed for mutable relational inventory lookups. The raw lake stays unindexed text so future parsers can be added without re-collecting.'
              ]
            },
            {
              heading: 'Visualization, alerting & Jira sync',
              body: [
                'Grafana dashboards cover global overview, per-site, and per-shelf views. Grafana Alerting fires to Microsoft Teams on sustained breaches (e.g. temp > X \u00b0C for Y minutes) and sends automatic Resolved notifications when metrics return to normal.',
                'The daily Jira sync uses Ryan\u2019s PSSINV wrapper for all interactions. For each component it looks up the issue via the local SN cache (falling back to find_by_sn on miss), creates from a golden-template record if none exists, updates only changed fields, and calls ensure_related to link every FRU (fan, IOP, PSU) to its parent shelf. A --dry-run mode logs planned writes without executing; 429/5xx responses retry with exponential backoff.'
              ]
            }
          ],
          specsTitle: 'Inventory record fields',
          specs: [
            'shelf_name \u2014 human-readable identifier',
            'protocol \u2014 ssh or telnet',
            'ip / port \u2014 connection endpoint',
            'credentials_ref \u2014 pointer to secrets manager',
            'enabled \u2014 skip shelf when false (e.g. under test)'
          ],
          loadTable: {
            title: 'Inventory command set',
            headers: ['Command', 'Target'],
            rows: [
              ['show inventory', 'Chassis-level inventory'],
              ['show inventory-1-19', 'IOP 1'],
              ['show inventory-1-23', 'IOP 2'],
              ['show inventory-1-20', 'Fan 1'],
              ['show inventory-1-21', 'Fan 2'],
              ['show inventory-1-22', 'Fan 3'],
              ['show inventory-1-24', 'PSU 1'],
              ['show inventory-1-25', 'PSU 2']
            ]
          }
        },
        photos: []
      },
      f9t: {
        title: 'ZED-F9T Timing Reference Setup',
        story: {
          lead: 'zedf9t_ctl is a Python 3 CLI that automates u-blox ZED-F9T (TIM firmware) bring-up: verify GNSS signal, acquire a 3D fix, run Survey-In, and configure 10 MHz TIMEPULSE1 output when locked\u2014over USB serial or I2C. It replaces a tedious, error-prone u-center click sequence with a repeatable five-step workflow state machine.',
          sections: [
            {
              heading: 'The problem',
              body: [
                'Configuring a ZED-F9T evaluation kit for precision timing mode requires a multi-step UBX sequence\u2014signal check, fix acquisition, Survey-In, timepulse config\u2014that is tedious and error-prone in u-center, especially when repeating across lab benches.',
                'Each bench needs the same sequence every time: confirm TIM firmware, wait for strong satellite visibility, lock a 3D fix, run Survey-In to a target accuracy, then enable a GNSS-locked 10 MHz reference output. Manual steps make it easy to skip a poll or misconfigure a CFG-VALSET key.'
              ]
            },
            {
              heading: 'What I built',
              body: [
                'zedf9t_ctl wraps the full workflow in a five-step state machine with rich step-by-step console output\u2014satellite count, fix type, survey progress\u2014so operators see exactly where the run is and what failed.',
                'Dual transport support (USB VCP serial or I2C/DDC) sits behind a unified Transport abstraction. The UBX layer is a pyubx2 facade with stream parsing, ACK/NAK handling, and poll/wait helpers. The CLI supports an interactive transport prompt or full flag mode (--survey-accuracy, --freq-hz, --dry-run).'
              ]
            },
            {
              heading: 'Key features',
              body: [
                'Test pyramid: unit tests (UBX parsing, config builders), integration tests (mock end-to-end workflow), and hardware HIL (pytest -m hardware).',
                'Typed message dataclasses for MON-VER, NAV-PVT, NAV-SAT, and NAV-SVIN. CFG-VALSET builders for Survey-In duration/accuracy and TIMEPULSE1 lock frequency, with VALGET verify after writes.',
                'Configurable timeouts: signal (120 s), fix (180 s), survey (600 s default). --dry-run stops before writing config\u2014useful for signal validation on a new bench without altering receiver state.'
              ]
            },
            {
              heading: 'Outcomes & proof points',
              body: [
                '14/14 mock tests passing (unit + integration + CLI smoke). Full mock E2E workflow test covers initialize \u2192 survey \u2192 10 MHz configuration.',
                'Hardware identity test passing on live EVK: MON-VER on COM4 confirmed ZED-F9T-20B TIM 2.25. Published to Nokia GitLab with milestone-based development (M0\u2013M7).'
              ]
            }
          ],
          specsTitle: 'Stack',
          specs: [
            'Python 3, pyubx2, pyserial, smbus2 (I2C), rich, pytest',
            'UBX: MON-VER, NAV-PVT, NAV-SAT, TIM-SVIN; CFG-VALSET for Survey-In and TIMEPULSE1',
            'Transports: USB serial (VCP) and I2C (DDC) via unified abstraction',
            'CLI flags: --survey-accuracy, --freq-hz, --dry-run; interactive or full flag mode'
          ],
          loadTable: {
            title: 'Five-step workflow',
            headers: ['Step', 'Action'],
            rows: [
              ['1', 'Initialize \u2014 poll MON-VER, confirm ZED-F9T TIM firmware, wait for \u22654 SVs at \u226530 dB-Hz'],
              ['2', 'GNSS lock \u2014 poll NAV-PVT until 3D fix'],
              ['3', 'Survey-In \u2014 CFG-VALSET for survey duration/accuracy, confirm active'],
              ['4', 'Survey wait \u2014 poll TIM-SVIN until complete, capture ECEF position'],
              ['5', 'Timepulse \u2014 configure TIMEPULSE1 for 10 MHz when GNSS-locked; VALGET verify']
            ]
          }
        },
        photos: []
      },
      ideacheck: {
        title: 'Research Idea Checker',
        story: {
          lead: 'A command-line research assistant built with a vector database for CMU 15-114 (Effective Coding with AI). Describe an idea in plain English and it searches a persistent ChromaDB store of 1,944 arXiv papers from cs.AR, cs.CV, and cs.LG (2019–2025, plus a targeted FPGA search, since arXiv has no FPGA category) for the closest prior work, rates how crowded the area is, and writes a related-work summary with checked citations. Papers you add and ideas you save become searchable immediately.',
          sections: [
            {
              heading: 'Plain English in, prior work out',
              body: [
                'Researchers and newcomers rarely use the same words. “Reprogrammable silicon that runs deep nets faster” shares only the word “deep” with an FPGA deep-learning survey, so keyword search ranks that survey 501st of 1,944; embedding search ranks it first. “An AI that keeps adding to what it knows without wiping out earlier lessons” finds continual-learning papers that share no content words with the query and that keyword search ranks around 1,600th.',
                'Testing exposed the opposite failure too: a plain-English description of knowledge distillation came back “LOOKS OPEN”, with Hinton’s distillation paper ranked 26th. When an OpenAI key is set, the app now restates the idea in standard research terms, searches with both phrasings, and labels any paper that only the rewrite found.'
              ]
            },
            {
              heading: 'A novelty score with a baseline',
              body: [
                'A raw cosine distance means little on its own, so the verdict is calibrated against the corpus itself: 300 paper titles are used as queries, and an idea’s nearest-paper distance is ranked against their nearest-neighbour distances. Thresholds come from measurements, including an off-topic cutoff set between real matches (0.27–0.63) and nonsense queries (0.68–0.84).',
                'The related-work summary is written only from the retrieved abstracts. Every [n] citation is parsed and checked against the papers the model was given, and the app warns if it cites one it never saw.'
              ]
            },
            {
              heading: 'Measuring instead of trusting one example',
              body: [
                'A 30-idea evaluation, drawn at random from the store across all three categories, reports hit@5 for each search strategy. It also showed that the merged search was effectively rewrite-only (93% of its top results came from the rewrite), and that a deliberately wrong rewrite could produce 22 false “VERY CLOSE MATCH” verdicts out of 30. A distance check between the idea and its rewrite at 0.56 separated all 30 faithful rewrites from all 30 wrong ones in this test set. The test descriptions were AI-written while reading each abstract, so the numbers are a guide rather than a benchmark.',
                'Other checks kept the claims honest: the store covers 0.57% of the 339,278 arXiv papers in these categories, so “LOOKS OPEN” only means open in this sample; plain-English wording lands a median 0.227 farther from papers than technical wording, which argues for a warning rather than shifted thresholds; and a sampling check found that 87% of the corpus came from June or December, because the downloader took each half-year’s newest submissions.'
              ]
            }
          ],
          specsTitle: 'Stack',
          specs: [
            'Python 3.9; ChromaDB 1.5.9 PersistentClient with cosine distance',
            'all-MiniLM-L6-v2 embeddings (ONNX, 384 dimensions), run locally with no API key',
            'arXiv API for the corpus and for adding papers by ID or URL; duplicate and near-duplicate checks',
            'OpenAI gpt-5.4-mini (optional) for the research-terms rewrite and related-work summary',
            'Metadata filters by category, year, and source; papers and saved ideas share one collection',
            'Evaluation scripts: hit@k and MRR, rewrite-drift and fusion stress tests, corpus coverage against live arXiv'
          ],
          loadTable: {
            title: 'Retrieval on 30 test ideas (plain-English wording)',
            headers: ['Search', 'hit@5', 'MRR'],
            rows: [
              ['Vector search only', '19/30', '0.540'],
              ['LLM rewrite only', '24/30', '0.769'],
              ['Both phrasings merged (app default)', '24/30', '0.769']
            ]
          },
          links: [
            { href: 'https://github.com/rkottomt/research-idea-checker', label: 'Source on GitHub' }
          ]
        },
        photos: []
      },
      deluge: {
        title: 'Deluge: Real-Time Flood Simulation',
        story: {
          lead: 'Deluge loads real elevation data\u2014USGS 3DEP in the US, Copernicus GLO-30 elsewhere\u2014and solves the 2-D shallow-water equations on the GPU with WebGPU compute shaders, live in a browser tab. Raise the rivers to Pittsburgh\u2019s 1936 crest, build a levee and see the land it keeps dry, crank the rain, and watch an evacuation route re-plan as roads go under. Built for SteelHacks in the No Wrapper track: no language models anywhere in the product.',
          sections: [
            {
              heading: 'Keeping an explicit solver stable on real terrain',
              body: [
                'An explicit shallow-water solver on real terrain wants to explode: rivers are deep and fast, floodplains are centimetre-thin films, walls and streets are one cell wide, and everything runs in Float32 on a GPU in parallel.',
                'Four ingredients keep it stable and exact: a CFL-adaptive timestep using the 2-D Courant number, semi-implicit friction that can only slow water down, a positivity-preserving flux limiter so depth stays \u2265 0 without clamping, and well-balanced face depths so a lake at rest on steep, rough terrain stays at rest. A per-cell ledger books every change to the water\u2014even the GPU\u2019s own rounding\u2014so mass-balance error stays around 10\u207b\u2077 after hours of simulated flooding.'
              ]
            },
            {
              heading: 'From rising water to decisions',
              body: [
                'An Impact & loss panel turns the flood on screen into buildings reached, damaged and destroyed, with a dollar-loss range from JRC depth\u2013damage curves and AIDR H1\u2013H6 hazard classes. A parcel-level Site check gives developers and lenders depth, warning time, when the escape route closes, and what a wall or raised floor would save.',
                'Beyond rivers and rain: breach any of ~55,000 dams in the National Inventory of Dams and watch the wave arrive down the valley, set a coastal site against NOAA tide-gauge extremes, run GPU ensembles for flood-probability maps, and project 2050\u20132100 climate scenarios.'
              ]
            },
            {
              heading: 'Glacier hazards in the Himalaya',
              body: [
                'Three real events\u2014Nepal 2026, Sikkim 2023, and Chamoli 2021\u2014run as a hazard chain: a glacial-lake breach or rock-ice avalanche, its outflow hydrograph, 1-D routing tens of kilometres down a DEM-derived valley past hydropower plants and towns, then a debris-flow rheology on the 2-D map.',
                'An early-warning designer places sensors along the valley and shows how many minutes of lead time each town and plant would get. Each scenario reports its error against what was observed rather than being tuned to fit.'
              ]
            },
            {
              heading: 'Validated, not just pretty',
              body: [
                'The solver is tested on a real GPU: a dam break matches the Ritter analytic solution to 1.6%, GPU Float32 tracks a Float64 CPU reference to within 4.3\u00d710\u207b\u2075 m, and a 16\u00d7-finer grid agrees on flooded area to about 1%.',
                'Against real floods, Hurricane Ian in Fort Myers lands within \u00b10.3 m of all 25 USGS high-water marks (RMSE 0.14 m), and the FEMA 1% flood zone is reproduced with a CSI of 88% in Fort Myers and 82% in Nashville. The misses\u2014Harvey and Helene run low\u2014are documented with their likely causes.'
              ]
            }
          ],
          specsTitle: 'Stack & data',
          specs: [
            'TypeScript + Vite; WGSL compute shaders on WebGPU; Web Workers for the glacier hazard chain',
            'Terrain: USGS 3DEP and Copernicus GLO-30; imagery and roads from Esri and Census TIGERweb',
            'Hazards: National Inventory of Dams (Froehlich 2008 breach), NOAA extreme water levels, JRC depth\u2013damage curves',
            'Performance: 60 fps at ~70\u00d7 real time on an Apple M4, with adaptive substeps and render resolution',
            'Testing: GPU solver tests through Dawn, plus end-to-end, performance, visual-glitch, and security suites',
            'Ships as a static site and as an Electron desktop build for offline demos'
          ],
          links: [
            { href: 'https://deluge-ruby.vercel.app', label: 'Try Deluge (needs a WebGPU browser)' },
            { href: 'https://github.com/rkottomt/deluge-flood-sim', label: 'Source on GitHub' }
          ]
        },
        photos: [
          { src: A + 'deluge-1936-crest.jpg?v=1', caption: 'Pittsburgh at the 1936 St. Patrick\u2019s Day crest\u2014downtown, the North Shore, and the Strip District under water, solved live on the GPU.' },
          { src: A + 'deluge-levee.jpg?v=1', caption: 'A one-click levee along the North Shore: the land it keeps dry turns green\u2014about 139 acres and 11 km of streets at the crest.' },
          { src: A + 'deluge-evacuate.jpg?v=1', caption: 'Evacuation routing to the nearest dry shelter, re-planned as streets flood.' }
        ]
      },
      rv32: {
        title: 'RV32IMC Pipelined RISC-V Core',
        story: {
          lead: 'A 5-stage, in-order, pipelined RISC-V processor (RV32IMC + Zicsr, machine mode) written in Verilog, with caches, branch prediction, and a small SoC\u2014verified with the techniques an industry design-verification team uses: golden-model co-simulation, constrained-random stimulus with functional coverage, formal proofs, and mutation testing. It runs on a Lattice ECP5 FPGA through a fully open-source flow.',
          sections: [
            {
              heading: 'Micro-architecture',
              body: [
                'IF \u2192 ID \u2192 EX \u2192 MEM \u2192 WB with full forwarding, a 1-cycle load-use penalty, and precise exceptions at the MEM commit point. M-mode traps and timer, software, and external interrupts with vectored mtvec, plus performance counters.',
                'A decoupled front end with a 4-entry fetch queue and an aligner for 16- and 32-bit instructions\u2014including ones straddling two words\u2014feeds a BTB, gshare predictor, and return-address stack. Behind it sit a 2-way I-cache with pipelined hits and a 2-way write-back D-cache with store-to-load bypass and FENCE.I coherence.'
              ]
            },
            {
              heading: 'Verification like an industry DV team',
              body: [
                'An independent Python ISS runs in lock-step over RVFI and checks nine architectural fields on every retired instruction. A constrained-random generator produces hazard-dense code, traps, random bus latency and back-pressure, and random interrupts; 500+ seeds pass on both the core and a tiny-cache SoC with slow memory.',
                'Functional coverage across instructions \u00d7 hazards \u00d7 branches \u00d7 memory \u00d7 traps \u00d7 alignment reached 100% (234/234 bins) after coverage-driven generator improvements. riscv-formal on SymbiYosys passes all 77 checks, and mutation testing caught 16 of 16 realistic injected bugs in forwarding, hazard, cache, predictor, and CSR logic.'
              ]
            },
            {
              heading: 'Real bugs found and fixed',
              body: [
                'Each verification method earned its keep: random co-simulation exposed a divider operand race under memory latency, riscv-tests caught a minstret commit-point bug, formal found an RVFI interrupt-flag corner case, synthesis lint flagged a CSR latch, and performance profiling uncovered a branch-predictor design flaw that was costing 11% IPC.'
              ]
            },
            {
              heading: 'Performance and timing closure',
              body: [
                'A CoreMark and Dhrystone design-space study drove the predictor and cache choices, landing at 2.88 CoreMark/MHz and 1.03 DMIPS/MHz with a CoreMark IPC of 0.81.',
                'On an ECP5-85F (ULX3S) the SoC uses 17% of LUTs and 24% of BRAM, and critical-path work raised Fmax from 24.7 MHz to 34.7 MHz.'
              ]
            }
          ],
          specsTitle: 'Stack & tools',
          specs: [
            'Verilog RTL; Verilator testbenches; cocotb unit tests, including an exhaustive 49,152-encoding RVC expander check',
            'Official riscv-tests: 113/113 pass on the core and cached SoC, including under 40% random bus stalls',
            'riscv-formal on SymbiYosys (BMC, Yices): 77/77 checks',
            'Verilator line + toggle code coverage: 92%, holes closed with directed tests',
            'SoC: bus arbiter, 64 KiB RAM, CLINT timer, UART, GPIO',
            'Open-source FPGA flow: Yosys + nextpnr for Lattice ECP5 (ULX3S)'
          ],
          loadTable: {
            title: 'Verification at a glance',
            headers: ['Method', 'Result'],
            rows: [
              ['Official riscv-tests (rv32ui/um/uc/mi)', '113/113 pass'],
              ['Lock-step ISS co-simulation', 'Every retired instruction checked'],
              ['Constrained-random regression', '500+ seeds pass'],
              ['Functional coverage', '100% (234/234 bins)'],
              ['riscv-formal', '77/77 pass'],
              ['Mutation testing', '16/16 bugs detected']
            ]
          },
          links: [
            { href: 'https://github.com/rkottomt/rv32imc-pipelined-core', label: 'Source on GitHub' }
          ]
        },
        photos: []
      }
    };

    var projectOpen = false, zoomOpen = false, lastFocus = null;

    function lockScroll(on) {
      if (smoother) smoother.paused(on);
      document.body.classList.toggle('modal-locked', on);
    }

    function figure(src, caption, cls) {
      var fig = document.createElement('figure');
      var isDiagram = /\.svg$/i.test(src) || /das-principle\.png$/i.test(src);
      fig.className = (cls || 'gallery-item') + (isDiagram ? ' gallery-item--diagram' : '');
      var img = document.createElement('img');
      img.src = src; img.alt = caption || ''; img.loading = 'lazy';
      fig.appendChild(img);
      if (caption) {
        var cap = document.createElement('figcaption');
        cap.textContent = caption;
        fig.appendChild(cap);
      }
      fig.addEventListener('click', function () { openZoom(src, caption); });
      return fig;
    }

    function buildPoster(poster) {
      var wrap = document.createElement('div');
      wrap.className = 'poster-block';

      var stage = document.createElement('div');
      stage.className = 'poster-figure';
      var img = document.createElement('img');
      img.src = poster.src; img.alt = 'AJAS 2025 research poster'; img.loading = 'lazy';
      img.addEventListener('click', function () { openZoom(poster.src, poster.caption); });
      stage.appendChild(img);

      poster.hotspots.forEach(function (h) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'poster-hotspot';
        b.style.left = h.left + '%';
        b.style.top = h.top + '%';
        b.style.width = h.w + '%';
        b.style.height = h.h + '%';
        b.setAttribute('aria-label', h.label);
        b.innerHTML = '<span>' + h.label + '</span>';
        b.addEventListener('click', function (e) { e.stopPropagation(); openZoom(h.src, h.caption); });
        stage.appendChild(b);
      });
      wrap.appendChild(stage);

      var cap = document.createElement('p');
      cap.className = 'poster-caption';
      cap.textContent = poster.caption;
      wrap.appendChild(cap);

      // Always-tappable figure strip (primary path on touch / no-hover).
      var strip = document.createElement('div');
      strip.className = 'poster-thumbs';
      var label = document.createElement('span');
      label.className = 'poster-thumbs-label';
      label.textContent = 'Key figures';
      strip.appendChild(label);
      var row = document.createElement('div');
      row.className = 'poster-thumbs-row';
      poster.hotspots.forEach(function (h) {
        var t = document.createElement('button');
        t.type = 'button';
        t.className = 'poster-thumb';
        t.innerHTML = '<img src="' + h.src + '" alt="" loading="lazy"><span>' + h.label + '</span>';
        t.addEventListener('click', function () { openZoom(h.src, h.caption); });
        row.appendChild(t);
      });
      strip.appendChild(row);
      wrap.appendChild(strip);
      return wrap;
    }

    function buildStory(story) {
      if (!story) return null;
      var wrap = document.createElement('div');
      wrap.className = 'project-story';

      if (story.lead) {
        var lead = document.createElement('p');
        lead.className = 'project-story-lead';
        lead.textContent = story.lead;
        wrap.appendChild(lead);
      }

      (story.sections || []).forEach(function (sec) {
        var h = document.createElement('h3');
        h.className = 'project-story-heading';
        h.textContent = sec.heading;
        wrap.appendChild(h);
        var bodies = Array.isArray(sec.body) ? sec.body : [sec.body];
        bodies.forEach(function (text) {
          if (!text) return;
          var p = document.createElement('p');
          p.textContent = text;
          wrap.appendChild(p);
        });
      });

      if (story.specs && story.specs.length) {
        var hSpecs = document.createElement('h4');
        hSpecs.textContent = story.specsTitle || 'Instrumentation & setup';
        wrap.appendChild(hSpecs);
        var ul = document.createElement('ul');
        ul.className = 'project-specs';
        story.specs.forEach(function (item) {
          var li = document.createElement('li');
          li.textContent = item;
          ul.appendChild(li);
        });
        wrap.appendChild(ul);
      }

      if (story.loadTable) {
        var hTable = document.createElement('h4');
        hTable.textContent = story.loadTable.title || 'Load schedule';
        wrap.appendChild(hTable);
        var tableWrap = document.createElement('div');
        tableWrap.className = 'project-table-wrap';
        var table = document.createElement('table');
        table.className = 'project-table';
        var thead = document.createElement('thead');
        var headRow = document.createElement('tr');
        story.loadTable.headers.forEach(function (label) {
          var th = document.createElement('th');
          th.textContent = label;
          headRow.appendChild(th);
        });
        thead.appendChild(headRow);
        table.appendChild(thead);
        var tbody = document.createElement('tbody');
        story.loadTable.rows.forEach(function (row) {
          var tr = document.createElement('tr');
          row.forEach(function (cell) {
            var td = document.createElement('td');
            td.textContent = cell;
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        tableWrap.appendChild(table);
        wrap.appendChild(tableWrap);
      }

      if (story.links && story.links.length) {
        var linksWrap = document.createElement('p');
        linksWrap.className = 'project-story-links';
        story.links.forEach(function (item, i) {
          if (i > 0) linksWrap.appendChild(document.createTextNode(' \u00b7 '));
          var a = document.createElement('a');
          a.href = item.href;
          a.textContent = item.label;
          a.target = '_blank';
          a.rel = 'noopener';
          linksWrap.appendChild(a);
        });
        wrap.appendChild(linksWrap);
      }

      return wrap;
    }

    function openProject(key) {
      var data = PROJECTS[key];
      if (!data) return;
      lastFocus = document.activeElement;
      titleEl.textContent = data.title;
      galleryEl.innerHTML = '';
      galleryEl.scrollTop = 0;

      var storyEl = buildStory(data.story);
      if (storyEl) galleryEl.appendChild(storyEl);

      var photos = document.createElement('div');
      photos.className = 'gallery-photos';
      (data.photos || []).forEach(function (p) { photos.appendChild(figure(p.src, p.caption)); });
      galleryEl.appendChild(photos);

      if (data.hardwarePhotos && data.hardwarePhotos.length) {
        var hHw = document.createElement('h4');
        hHw.className = 'gallery-hardware-heading';
        hHw.textContent = 'Profiling platforms';
        galleryEl.appendChild(hHw);
        var hw = document.createElement('div');
        hw.className = 'gallery-photos gallery-photos--hardware';
        data.hardwarePhotos.forEach(function (p) { hw.appendChild(figure(p.src, p.caption)); });
        galleryEl.appendChild(hw);
      }

      if (data.poster) galleryEl.appendChild(buildPoster(data.poster));

      modal.hidden = false;
      requestAnimationFrame(function () { modal.classList.add('is-open'); });
      projectOpen = true;
      lockScroll(true);
      if (closeBtn) closeBtn.focus();
    }

    function closeProject() {
      if (!projectOpen) return;
      modal.classList.remove('is-open');
      projectOpen = false;
      if (!zoomOpen) lockScroll(false);
      var done = function () { if (!projectOpen) modal.hidden = true; modal.removeEventListener('transitionend', done); };
      modal.addEventListener('transitionend', done);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function openZoom(src, caption) {
      zoomImg.src = src;
      zoomImg.alt = caption || '';
      zoomCap.textContent = caption || '';
      zoom.hidden = false;
      requestAnimationFrame(function () { zoom.classList.add('is-open'); });
      zoomOpen = true;
      lockScroll(true);
      if (zoomClose) zoomClose.focus();
    }

    function closeZoom() {
      if (!zoomOpen) return;
      zoom.classList.remove('is-open');
      zoomOpen = false;
      if (!projectOpen) lockScroll(false);
      var done = function () { if (!zoomOpen) { zoom.hidden = true; zoomImg.src = ''; } zoom.removeEventListener('transitionend', done); };
      zoom.addEventListener('transitionend', done);
    }

    var cards = document.querySelectorAll('.project-row[data-project]');
    cards.forEach(function (card) {
      var key = card.getAttribute('data-project');
      card.addEventListener('click', function () { openProject(key); });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          openProject(key);
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeProject);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeProject(); });
    if (zoomClose) zoomClose.addEventListener('click', closeZoom);
    zoom.addEventListener('click', function (e) { if (e.target === zoom) closeZoom(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (zoomOpen) closeZoom();
      else if (projectOpen) closeProject();
    });
  })();

  /* ==================== STARTUP: hero ====================
     The hero background is handled by the hero-backgrounds.js module.
     Prime hidden sub/hint, then run the name scramble + idle motion. */
  initName();
  playHeroIntro();

  /* ==================== INCOMING HASH (e.g. from resume.html#about) ==================== */
  (function initHashScroll() {
    var hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    var target = document.getElementById(hash.slice(1));
    if (!target) return;
    window.scrollTo(0, 0);
    // Wait for layout + ScrollTrigger measurements before jumping.
    window.addEventListener('load', function () {
      gsap.delayedCall(0.35, function () {
        ScrollTrigger.refresh();
        showProjectRowsIfInView();
        if (smoother) smoother.scrollTo(target, false, 'top top');
        else gsap.set(window, { scrollTo: { y: target } });
        gsap.delayedCall(0.5, showProjectRowsIfInView);
      });
    });
  })();

})();
