/**
 * 黄曦锐 Personal Portfolio — Smooth 60fps Interactive Stage & Sticker Guestbook Engine
 *
 * 架构模块：
 * 1. Stage 01：14 张马卡龙彩色描边贴纸不重复满屏铺开（保留 me-sticker-1~8，预留 9~14，慢节奏逐张落位）
 * 2. Transition 1 (01 → 02)：抖音风精明动画小猫慢速轻快小跑 + 边缘蓄力一顶（2.55s），同步向右推出第一屏
 * 3. Stage 02+：全身可爱 AI 小人巡逻跑动 + 3 标题双击 + 鼠标触碰跳跃 + 固定跟随「给我留言」入口
 * 4. 访客「贴纸墙」：飘出空白彩色贴纸留言 + localStorage 持久化 + 自由拖拽 + 悬停显示时间 + 右上角计数入口
 * 5. Transition 2 (02 → 03) & Stage 03 电子衣橱交互原型
 */

(() => {
  'use strict';

  const STICKER_SLOTS = [
    { src: 'assets/me-sticker-1.png',  color: '#D8ECE5', label: '01 · CAMPUS' },
    { src: 'assets/me-sticker-2.png',  color: '#F4DFE2', label: '02 · SUNSET' },
    { src: 'assets/me-sticker-3.png',  color: '#FBF0CE', label: '03 · OOTD' },
    { src: 'assets/me-sticker-4.png',  color: '#E6DFF5', label: '04 · CREAM' },
    { src: 'assets/me-sticker-5.png',  color: '#DCEBF5', label: '05 · BEACH' },
    { src: 'assets/me-sticker-6.png',  color: '#F7E3D4', label: '06 · NIGHT' },
    { src: 'assets/me-sticker-7.png',  color: '#F4DFE2', label: '07 · CAFE' },
    { src: 'assets/me-sticker-8.png',  color: '#D8ECE5', label: '08 · PLAYFUL' },
    /* 预留位 09 ~ 14：将透明底 PNG 放入 assets/ 目录即可自动替换占位卡片 */
    { src: 'assets/me-sticker-9.png',  color: '#FBF0CE', label: '09 · ME-STICKER-9' },
    { src: 'assets/me-sticker-10.png', color: '#E6DFF5', label: '10 · ME-STICKER-10' },
    { src: 'assets/me-sticker-11.png', color: '#DCEBF5', label: '11 · ME-STICKER-11' },
    { src: 'assets/me-sticker-12.png', color: '#F7E3D4', label: '12 · ME-STICKER-12' },
    { src: 'assets/me-sticker-13.png', color: '#D8ECE5', label: '13 · ME-STICKER-13' },
    { src: 'assets/me-sticker-14.png', color: '#F4DFE2', label: '14 · ME-STICKER-14' }
  ];

  const state = {
    currentStage: 1,
    isTransitioning: false,
    wheelLockUntil: 0,
    modalOpen: false
  };

  /* DOM References */
  const stageHero = document.getElementById('stage-hero');
  const stageProfile = document.getElementById('stage-profile');
  const stageCase = document.getElementById('stage-case');
  const heroSheet = document.getElementById('heroSheet');
  const profileSheet = document.getElementById('profileSheet');
  const stickerWall = document.getElementById('stickerWall');
  const caseScrollShell = document.getElementById('caseScrollShell');

  const actorCat = document.getElementById('actorCat');
  const actorAvatar = document.getElementById('actorAvatar');
  const trailLayer = document.getElementById('trailLayer');

  const navPills = document.querySelectorAll('.masthead-nav .nav-pill');
  const railDots = document.querySelectorAll('.section-rail .rail-dot');
  const stageProgressFill = document.getElementById('stageProgressFill');

  const STAGES = { 1: stageHero, 2: stageProfile, 3: stageCase };

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  /* ========================================================================
     0. 预加载关键素材（防止首次触发转场卡顿）
     ======================================================================== */
  function preloadKeyAssets() {
    ['assets/cat.png', 'assets/ai-avatar.png'].forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
    STICKER_SLOTS.slice(0, 8).forEach((s) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = s.src;
    });
  }

  /* ========================================================================
     1. STAGE 01：14 张彩色描边贴纸完全铺满整页（每张仅 1 次，慢节奏逐张落下）
     ======================================================================== */
  let stickerNodes = [];
  let stickerTimers = [];

  // 14-slot full-viewport edge-to-edge lush coverage (larger scale so stickers fill 100% of the screen)
  const DESKTOP_14_LAYOUT = [
    // Row 1 (5 large overlapping stickers across top)
    { x: 8,  y: 19, w: '24.5vw', rot: -8.5, depth: 1, z: 12 },
    { x: 29, y: 18, w: '26.5vw', rot: 5.5,  depth: 2, z: 18 },
    { x: 50, y: 17, w: '25.5vw', rot: -4.2, depth: 2, z: 22 },
    { x: 71, y: 19, w: '26.0vw', rot: 6.2,  depth: 1, z: 16 },
    { x: 92, y: 20, w: '25.0vw', rot: -6.8, depth: 2, z: 20 },
    // Row 2 (4 extra-large focal stickers sealing the middle completely)
    { x: 12, y: 52, w: '26.5vw', rot: 6.0,  depth: 2, z: 26 },
    { x: 37, y: 51, w: '28.5vw', rot: -5.4, depth: 3, z: 34 },
    { x: 64, y: 52, w: '28.0vw', rot: 4.8,  depth: 3, z: 36 },
    { x: 89, y: 53, w: '26.0vw', rot: -6.2, depth: 2, z: 28 },
    // Row 3 (5 large stickers across bottom)
    { x: 8,  y: 84, w: '25.5vw', rot: -5.5, depth: 2, z: 24 },
    { x: 29, y: 85, w: '26.0vw', rot: 7.2,  depth: 1, z: 19 },
    { x: 50, y: 83, w: '27.0vw', rot: -3.8, depth: 3, z: 32 },
    { x: 71, y: 85, w: '26.0vw', rot: 5.0,  depth: 2, z: 25 },
    { x: 92, y: 84, w: '25.0vw', rot: -7.0, depth: 1, z: 17 }
  ];

  // Mobile 14-slot edge-to-edge lush coverage
  const MOBILE_14_LAYOUT = [
    { x: 16, y: 13, w: '46vw', rot: -7, depth: 1, z: 12 },
    { x: 50, y: 12, w: '48vw', rot: 4,  depth: 2, z: 16 },
    { x: 84, y: 14, w: '46vw', rot: -5, depth: 1, z: 14 },
    { x: 14, y: 36, w: '45vw', rot: 6,  depth: 2, z: 20 },
    { x: 39, y: 35, w: '48vw', rot: -4, depth: 3, z: 26 },
    { x: 63, y: 37, w: '47vw', rot: 5,  depth: 2, z: 22 },
    { x: 87, y: 36, w: '45vw', rot: -6, depth: 1, z: 18 },
    { x: 14, y: 62, w: '46vw', rot: -5, depth: 2, z: 24 },
    { x: 39, y: 63, w: '48vw', rot: 4,  depth: 3, z: 30 },
    { x: 63, y: 61, w: '47vw', rot: -6, depth: 2, z: 28 },
    { x: 87, y: 63, w: '45vw', rot: 5,  depth: 1, z: 21 },
    { x: 16, y: 87, w: '47vw', rot: 5,  depth: 2, z: 27 },
    { x: 50, y: 86, w: '49vw', rot: -4, depth: 3, z: 32 },
    { x: 84, y: 87, w: '46vw', rot: 6,  depth: 2, z: 25 }
  ];

  function createReservedPlaceholder(slot, index) {
    const card = document.createElement('div');
    card.className = 'sticker-placeholder';
    card.style.setProperty('--macaron', slot.color);
    card.innerHTML = `
      <span class="sticker-placeholder-num">${String(index + 1).padStart(2, '0')}</span>
      <span class="sticker-placeholder-label">${slot.label}</span>
    `;
    return card;
  }

  function buildStickerWall() {
    if (!stickerWall) return;
    stickerTimers.forEach((id) => window.clearTimeout(id));
    stickerTimers = [];
    stickerWall.innerHTML = '';
    stickerNodes = [];

    const layout = window.innerWidth < 720 ? MOBILE_14_LAYOUT : DESKTOP_14_LAYOUT;
    const fragment = document.createDocumentFragment();

    // Place the 8 real stickers on prime focal spots + 6 reserved pastel slots around edges
    const orderMap = [6, 7, 1, 2, 5, 8, 11, 3, 0, 4, 9, 10, 12, 13];

    STICKER_SLOTS.forEach((slot, index) => {
      const pos = layout[orderMap[index]];
      const el = document.createElement('div');
      el.className = 'wall-sticker';
      el.style.setProperty('--x', `${pos.x}%`);
      el.style.setProperty('--y', `${pos.y}%`);
      el.style.setProperty('--w', pos.w);
      el.style.setProperty('--rot', `${pos.rot}deg`);
      el.style.setProperty('--z', String(pos.z));
      el.dataset.depth = String(pos.depth);

      const img = document.createElement('img');
      img.className = 'wall-sticker-img';
      img.src = slot.src;
      img.alt = `黄曦锐贴纸 ${index + 1}`;
      img.decoding = 'async';

      // For reserved slots 9..14, show a chic pastel macaron sticker card until PNG is added
      img.addEventListener('error', () => {
        if (el.dataset.placeholderApplied) return;
        el.dataset.placeholderApplied = 'true';
        img.remove();
        el.appendChild(createReservedPlaceholder(slot, index));
      });

      el.appendChild(img);
      fragment.appendChild(el);
      stickerNodes.push(el);

      // Slow, graceful sequential slap-on cadence (440ms interval, 740ms smooth landing)
      const delay = 100 + index * 440;
      const t1 = window.setTimeout(() => {
        el.classList.add('is-landed');
        const t2 = window.setTimeout(() => {
          el.classList.add('is-interactive');
        }, 760);
        stickerTimers.push(t2);
      }, delay);
      stickerTimers.push(t1);
    });

    stickerWall.appendChild(fragment);
  }

  function setupStickerParallax() {
    let targetX = 0;
    let targetY = 0;
    let rafPending = false;

    const applyParallax = () => {
      rafPending = false;
      if (state.currentStage !== 1 || state.isTransitioning || state.modalOpen) return;
      for (let i = 0; i < stickerNodes.length; i++) {
        const node = stickerNodes[i];
        const depth = Number(node.dataset.depth || 2);
        const factor = depth * 8.5;
        node.style.setProperty('--px', `${(targetX * factor).toFixed(1)}px`);
        node.style.setProperty('--py', `${(targetY * factor).toFixed(1)}px`);
      }
    };

    window.addEventListener('mousemove', (e) => {
      if (state.currentStage !== 1 || state.isTransitioning || state.modalOpen) return;
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(applyParallax);
      }
    });
  }

  /* ========================================================================
     2. 常驻互动全身 AI 小人（巡逻跑动 + 3 标题双击 + 鼠标跳跃 + 「给我留言」）
     ======================================================================== */
  const aiPatrol = (() => {
    const root = document.getElementById('patrolAvatar');
    const sprite = document.getElementById('patrolSprite');
    const reaction = document.getElementById('patrolReaction');
    const rippleLayer = document.getElementById('patrolRippleLayer');

    const REACTIONS = ['✦', '♥', '!'];
    let reactionIdx = 0;

    let active = false;
    let rafId = null;
    let lastTs = 0;

    let targets = [];
    let currentTargetIdx = 0;

    let posX = 120;
    let posY = 200;
    let facing = 1;
    let runPhase = 0;

    let mode = 'running';
    let modeBeforeJump = 'running';
    let modeElapsed = 0;
    let tap1Fired = false;
    let tap2Fired = false;
    let reactionTimer = null;

    function measureTargets() {
      const els = [
        document.querySelector('[data-patrol-target="1"]'),
        document.querySelector('[data-patrol-target="2"]'),
        document.querySelector('[data-patrol-target="3"]')
      ].filter(Boolean);

      targets = els.map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          el,
          x: clamp(rect.left + Math.min(rect.width * 0.45, 160), 72, window.innerWidth - 72),
          y: clamp(rect.top - 4, 138, window.innerHeight - 54)
        };
      });
    }

    function spawnTapRipple(x, y, el) {
      if (rippleLayer) {
        const ring = document.createElement('span');
        ring.className = 'tap-ripple';
        ring.style.left = `${x.toFixed(1)}px`;
        ring.style.top = `${(y + 6).toFixed(1)}px`;
        rippleLayer.appendChild(ring);
        window.setTimeout(() => ring.remove(), 680);
      }
      if (el) {
        el.classList.add('is-tapped-glow');
        window.setTimeout(() => el.classList.remove('is-tapped-glow'), 260);
      }
    }

    function showReactionBadge() {
      if (!reaction) return;
      reaction.textContent = REACTIONS[reactionIdx % REACTIONS.length];
      reactionIdx++;
      reaction.classList.add('is-showing');
      window.clearTimeout(reactionTimer);
      reactionTimer = window.setTimeout(() => {
        reaction.classList.remove('is-showing');
      }, 620);
    }

    function triggerHoverJump() {
      if (!active || state.modalOpen || mode === 'jumping') return;
      modeBeforeJump = mode;
      mode = 'jumping';
      modeElapsed = 0;
      showReactionBadge();
    }

    function renderPose(offsetY, rotDeg, sx, sy) {
      if (!root || !sprite) return;
      root.style.transform = `translate3d(${posX.toFixed(1)}px, ${posY.toFixed(1)}px, 0)`;
      sprite.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0) scaleX(${facing}) rotate(${rotDeg.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    }

    function tick(ts) {
      if (!active) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      if (state.modalOpen) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (!targets.length) measureTargets();

      if (mode === 'jumping') {
        modeElapsed += dt * 1000;
        const t = clamp(modeElapsed / 640, 0, 1);
        let y = 0;
        let sx = 1;
        let sy = 1;
        if (t < 0.18) {
          const k = t / 0.18;
          y = 6 * k;
          sx = 1 + 0.16 * k;
          sy = 1 - 0.17 * k;
        } else if (t < 0.72) {
          const k = (t - 0.18) / 0.54;
          const arc = Math.sin(k * Math.PI);
          y = -44 * arc;
          sx = 1 - 0.1 * arc;
          sy = 1 + 0.13 * arc;
        } else {
          const k = (t - 0.72) / 0.28;
          const bounce = Math.sin(k * Math.PI);
          y = 4 * bounce;
          sx = 1 + 0.1 * bounce;
          sy = 1 - 0.1 * bounce;
        }
        renderPose(y, 0, sx, sy);

        if (t >= 1) {
          mode = modeBeforeJump;
          modeElapsed = 0;
        }
      } else if (mode === 'running' && targets.length) {
        const target = targets[currentTargetIdx % targets.length];
        const dx = target.x - posX;
        const dy = target.y - posY;
        const dist = Math.hypot(dx, dy);

        if (Math.abs(dx) > 2) facing = dx >= 0 ? 1 : -1;

        const speed = 190;
        const step = speed * dt;

        if (dist <= step + 2) {
          posX = target.x;
          posY = target.y;
          mode = 'tapping';
          modeElapsed = 0;
          tap1Fired = false;
          tap2Fired = false;
          renderPose(0, 0, 1, 1);
        } else {
          posX += (dx / dist) * step;
          posY += (dy / dist) * step;
          runPhase += dt * 13.5;
          const hopY = -Math.abs(Math.sin(runPhase)) * 11;
          const rockDeg = Math.sin(runPhase) * 4.5;
          renderPose(hopY, rockDeg, 1, 1);
        }
      } else if (mode === 'tapping' && targets.length) {
        modeElapsed += dt * 1000;
        const target = targets[currentTargetIdx % targets.length];
        let y = 0;
        let sx = 1;
        let sy = 1;

        if (modeElapsed < 260) {
          const k = modeElapsed / 260;
          const dip = Math.sin(k * Math.PI);
          y = 9 * dip;
          sx = 1 + 0.08 * dip;
          sy = 1 - 0.1 * dip;
          if (!tap1Fired && k >= 0.45) {
            tap1Fired = true;
            spawnTapRipple(target.x, target.y, target.el);
          }
        } else if (modeElapsed >= 320 && modeElapsed < 580) {
          const k = (modeElapsed - 320) / 260;
          const dip = Math.sin(k * Math.PI);
          y = 9 * dip;
          sx = 1 + 0.08 * dip;
          sy = 1 - 0.1 * dip;
          if (!tap2Fired && k >= 0.45) {
            tap2Fired = true;
            spawnTapRipple(target.x, target.y, target.el);
          }
        }

        renderPose(y, 0, sx, sy);

        if (modeElapsed >= 1020) {
          currentTargetIdx = (currentTargetIdx + 1) % targets.length;
          mode = 'running';
          modeElapsed = 0;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    }

    // Hover triggers cute jump; Click on AI avatar or 「给我留言」 opens Guestbook + floats blank sticker!
    root?.addEventListener('pointerenter', triggerHoverJump);
    root?.addEventListener('click', (e) => {
      e.stopPropagation();
      guestbook.open(true);
    });
    root?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        guestbook.open(true);
      }
    });

    let resizeRaf = null;
    window.addEventListener('resize', () => {
      if (!active) return;
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        measureTargets();
        posX = clamp(posX, 54, window.innerWidth - 54);
        posY = clamp(posY, 120, window.innerHeight - 54);
      });
    });

    return {
      start() {
        measureTargets();
        if (targets.length) {
          posX = Math.max(60, targets[0].x - 180);
          posY = targets[0].y;
          currentTargetIdx = 0;
          facing = 1;
        }
        mode = 'running';
        modeElapsed = 0;
        active = true;
        lastTs = 0;
        root?.classList.add('is-active');
        if (!rafId) rafId = window.requestAnimationFrame(tick);
      },
      stop() {
        active = false;
        root?.classList.remove('is-active');
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };
  })();

  /* ========================================================================
     3. 访客「贴纸墙」+ 飘出空白留言贴纸 + localStorage 持久化 + 自由拖拽
     ======================================================================== */
  const guestbook = (() => {
    const STORAGE_KEY = 'xirui_portfolio_guestbook_v1';

    const modal = document.getElementById('guestbookModal');
    const backdrop = document.getElementById('gbBackdrop');
    const board = document.getElementById('guestbookBoard');
    const openWallBtn = document.getElementById('openWallBtn');
    const closeBtn = document.getElementById('gbCloseBtn');
    const newNoteBtn = document.getElementById('gbNewNoteBtn');
    const wallCountBadge = document.getElementById('wallCountBadge');
    const gbCountText = document.getElementById('gbCountText');

    const composerOverlay = document.getElementById('composerOverlay');
    const blankStickerCard = document.getElementById('blankStickerCard');
    const composerCancelBtn = document.getElementById('composerCancelBtn');
    const form = document.getElementById('guestbookForm');
    const textInput = document.getElementById('noteTextInput');
    const authorInput = document.getElementById('noteAuthorInput');
    const charCount = document.getElementById('charCount');
    const colorDots = document.querySelectorAll('.composer-colors .color-dot');

    let selectedColor = '#D8ECE5';
    let notes = [];

    const DEFAULT_NOTES = [
      {
        id: 'seed-1',
        text: '小猫推开第一页的设计好有记忆点！电子衣橱的痛点拆解和原型交互也很完整，期待面试交流~',
        author: '产品面试官 · 陆老师',
        color: '#D8ECE5',
        rotate: -4.2,
        x: 7,
        y: 12,
        timestamp: '2026-12-20 14:20'
      },
      {
        id: 'seed-2',
        text: '韩系薄荷绿和淡粉配色太高级了，既懂产品又能自己写交互原型，加油拿下心仪 Offer！',
        author: '大工软院学姐',
        color: '#F4DFE2',
        rotate: 3.6,
        x: 37,
        y: 18,
        timestamp: '2026-12-21 19:05'
      },
      {
        id: 'seed-3',
        text: '欢迎来到我的贴纸墙！点击右上角“飘出一张新贴纸”，留下你的名字或建议吧 ✨',
        author: '黄曦锐本人',
        color: '#FBF0CE',
        rotate: -2.4,
        x: 66,
        y: 14,
        timestamp: '2026-12-23 10:00'
      }
    ];

    function formatNow() {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function loadNotes() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            notes = parsed;
            return;
          }
        }
      } catch {
        // fallback to default seeds
      }
      notes = DEFAULT_NOTES.map((n) => ({ ...n }));
      saveNotes();
    }

    function saveNotes() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
      } catch {
        // ignore storage quota errors
      }
      updateCounts();
    }

    function updateCounts() {
      if (wallCountBadge) wallCountBadge.textContent = String(notes.length);
      if (gbCountText) gbCountText.textContent = `已收集 ${notes.length} 张留言贴纸`;
    }

    function attachDragHandlers(noteEl, noteData) {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origLeft = 0;
      let origTop = 0;

      noteEl.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        dragging = true;
        noteEl.classList.add('is-dragging');
        noteEl.setPointerCapture(e.pointerId);

        const boardRect = board.getBoundingClientRect();
        const noteRect = noteEl.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        origLeft = noteRect.left - boardRect.left;
        origTop = noteRect.top - boardRect.top;
      });

      noteEl.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const boardRect = board.getBoundingClientRect();
        const maxLeft = Math.max(0, boardRect.width - noteEl.offsetWidth - 8);
        const maxTop = Math.max(0, boardRect.height - noteEl.offsetHeight - 8);
        const nextLeft = clamp(origLeft + (e.clientX - startX), 8, maxLeft);
        const nextTop = clamp(origTop + (e.clientY - startY), 8, maxTop);

        const pctX = (nextLeft / Math.max(1, boardRect.width)) * 100;
        const pctY = (nextTop / Math.max(1, boardRect.height)) * 100;
        noteEl.style.left = `${pctX.toFixed(2)}%`;
        noteEl.style.top = `${pctY.toFixed(2)}%`;
        noteData.x = Number(pctX.toFixed(2));
        noteData.y = Number(pctY.toFixed(2));
      });

      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        noteEl.classList.remove('is-dragging');
        saveNotes();
      };

      noteEl.addEventListener('pointerup', endDrag);
      noteEl.addEventListener('pointercancel', endDrag);
    }

    function renderNoteElement(noteData, isNew = false) {
      const el = document.createElement('article');
      el.className = isNew ? 'gb-note is-new-land' : 'gb-note';
      el.style.setProperty('--note-color', noteData.color || '#D8ECE5');
      el.style.setProperty('--note-rot', `${noteData.rotate || 0}deg`);
      el.style.left = `${clamp(noteData.x, 2, 74)}%`;
      el.style.top = `${clamp(noteData.y, 4, 68)}%`;
      el.title = `留言时间：${noteData.timestamp}`;

      const textP = document.createElement('p');
      textP.className = 'gb-note-text';
      textP.textContent = noteData.text;

      const footer = document.createElement('div');
      footer.className = 'gb-note-footer';

      const authorSpan = document.createElement('span');
      authorSpan.className = 'gb-note-author';
      authorSpan.textContent = `— ${noteData.author}`;

      const timeSpan = document.createElement('span');
      timeSpan.className = 'gb-note-time';
      timeSpan.textContent = noteData.timestamp;

      footer.appendChild(authorSpan);
      footer.appendChild(timeSpan);
      el.appendChild(textP);
      el.appendChild(footer);

      attachDragHandlers(el, noteData);
      return el;
    }

    function renderBoard(newestId = null) {
      if (!board) return;
      board.innerHTML = '';
      const frag = document.createDocumentFragment();
      notes.forEach((n) => {
        frag.appendChild(renderNoteElement(n, n.id === newestId));
      });
      board.appendChild(frag);
      updateCounts();
    }

    function openComposer() {
      if (!composerOverlay) return;
      composerOverlay.hidden = false;
      // Replay flutter-in animation on blank sticker
      if (blankStickerCard) {
        blankStickerCard.style.animation = 'none';
        void blankStickerCard.offsetWidth;
        blankStickerCard.style.animation = '';
      }
      window.setTimeout(() => textInput?.focus(), 160);
    }

    function closeComposer() {
      if (composerOverlay) composerOverlay.hidden = true;
    }

    function open(withFloatingComposer = false) {
      if (!modal) return;
      state.modalOpen = true;
      modal.hidden = false;
      renderBoard();
      if (withFloatingComposer) {
        openComposer();
      } else {
        closeComposer();
      }
    }

    function close() {
      if (!modal) return;
      state.modalOpen = false;
      closeComposer();
      modal.hidden = true;
    }

    function init() {
      loadNotes();
      updateCounts();

      openWallBtn?.addEventListener('click', () => open(false));
      closeBtn?.addEventListener('click', close);
      backdrop?.addEventListener('click', close);
      newNoteBtn?.addEventListener('click', openComposer);
      composerCancelBtn?.addEventListener('click', closeComposer);

      colorDots.forEach((dot) => {
        dot.addEventListener('click', () => {
          colorDots.forEach((d) => d.classList.remove('is-selected'));
          dot.classList.add('is-selected');
          selectedColor = dot.dataset.color || '#D8ECE5';
          blankStickerCard?.style.setProperty('--sticker-bg', selectedColor);
        });
      });

      textInput?.addEventListener('input', () => {
        if (charCount) charCount.textContent = `${textInput.value.length} / 120`;
      });

      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = (textInput?.value || '').trim();
        if (!text) {
          textInput?.focus();
          return;
        }
        const author = (authorInput?.value || '').trim() || '神秘访客';

        // Pick a pleasant non-overlapping spot on the board
        const idx = notes.length;
        const baseX = 8 + ((idx * 27) % 62) + (Math.random() - 0.5) * 6;
        const baseY = 12 + ((Math.floor(idx / 3) * 26) % 48) + (Math.random() - 0.5) * 8;

        const newNote = {
          id: `note-${Date.now()}`,
          text,
          author,
          color: selectedColor,
          rotate: Number(((Math.random() - 0.5) * 12).toFixed(1)),
          x: Number(clamp(baseX, 4, 72).toFixed(1)),
          y: Number(clamp(baseY, 6, 62).toFixed(1)),
          timestamp: formatNow()
        };

        notes.push(newNote);
        saveNotes();
        form.reset();
        if (charCount) charCount.textContent = '0 / 120';
        closeComposer();
        renderBoard(newNote.id);
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && state.modalOpen) {
          if (composerOverlay && !composerOverlay.hidden) closeComposer();
          else close();
        }
      });
    }

    return { init, open, close };
  })();

  /* ========================================================================
     4. 章节状态机 & 60fps 物理时间轴转场引擎
     ======================================================================== */
  function updateChromeUI(stageNum) {
    document.body.dataset.stage = String(stageNum);
    navPills.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.stageTarget) === stageNum);
    });
    railDots.forEach((dot) => {
      dot.classList.toggle('is-active', Number(dot.dataset.stageTarget) === stageNum);
    });
    if (stageProgressFill) {
      stageProgressFill.style.width = `${(stageNum / 3) * 100}%`;
    }
  }

  function resetStageTransforms() {
    [stageHero, stageProfile, stageCase].forEach((s) => {
      if (!s) return;
      s.style.transform = '';
      s.style.opacity = '';
      s.style.zIndex = '';
      s.classList.remove('is-underneath');
    });
    if (heroSheet) {
      heroSheet.style.transform = '';
      heroSheet.style.opacity = '';
    }
    if (profileSheet) {
      profileSheet.style.transform = '';
      profileSheet.style.opacity = '';
    }
    if (actorCat) {
      actorCat.style.opacity = '0';
      actorCat.style.transform = '';
    }
    if (actorAvatar) {
      actorAvatar.style.opacity = '0';
      actorAvatar.style.transform = '';
    }
  }

  function finalizeStage(stageNum) {
    resetStageTransforms();
    Object.entries(STAGES).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('is-current', Number(key) === stageNum);
    });
    state.currentStage = stageNum;
    state.isTransitioning = false;
    state.wheelLockUntil = performance.now() + 380;
    updateChromeUI(stageNum);

    if (stageNum === 2) {
      profileMesh.start();
      aiPatrol.start();
    } else {
      profileMesh.stop();
      aiPatrol.stop();
    }

    if (stageNum === 3) {
      triggerCaseReveals();
    }
  }

  /**
   * 转场一（01 → 02）：抖音风“精明”动画小猫慢速轻快小跑（2.55s）
   * 分镜：轻快跑入 → 到达第一屏左边缘短暂蓄力用力一顶 → 得意前倾把整页平滑推出画面。
   */
  function runCatPushTransition(onComplete) {
    state.isTransitioning = true;
    aiPatrol.stop();
    profileMesh.start();

    stageHero.classList.add('is-current');
    stageHero.style.zIndex = '40';
    stageProfile.classList.add('is-underneath');
    stageProfile.style.zIndex = '30';
    stageProfile.style.opacity = '0.2';
    stageProfile.style.transform = 'scale(0.95)';

    actorCat.style.opacity = '1';

    const duration = 2550; // 2.55s slow, expressive push
    const startTime = performance.now();

    function tick(now) {
      const p = clamp((now - startTime) / duration, 0, 1);
      const vw = window.innerWidth;
      const catWidth = actorCat.getBoundingClientRect().width || 210;

      // 3 expressive beats:
      // [0.00..0.18] Brisk trot in to touch the page left edge
      // [0.18..0.25] Cheeky brace & energetic shove impact (slight squash & pause)
      // [0.25..1.00] Confident smooth trot pushing heroSheet all the way off-right
      let catLeftPx;
      let trotY = 0;
      let trotTilt = 0;
      let sx = 1;
      let sy = 1;

      const edgeTouchX = -catWidth * 0.16;

      if (p < 0.18) {
        const k = easeOutQuart(p / 0.18);
        catLeftPx = -catWidth + (edgeTouchX + catWidth) * k;
        const stride = p * Math.PI * 14;
        trotY = -Math.abs(Math.sin(stride)) * 22;
        trotTilt = Math.sin(stride) * 4.5;
      } else if (p < 0.25) {
        // Cheeky impact brace & shove beat!
        const k = (p - 0.18) / 0.07;
        const shove = Math.sin(k * Math.PI);
        catLeftPx = edgeTouchX + shove * 14;
        trotY = 5 * shove;
        trotTilt = 5 * shove;
        sx = 1 + 0.1 * shove;
        sy = 1 - 0.11 * shove;
      } else {
        const k = easeInOutCubic((p - 0.25) / 0.75);
        catLeftPx = edgeTouchX + (vw - edgeTouchX + 56) * k;
        const stride = (p - 0.25) * Math.PI * 13;
        trotY = -Math.abs(Math.sin(stride)) * 18;
        trotTilt = 2.5 + Math.sin(stride) * 3.8; // Confident forward lean
      }

      const catNosePx = catLeftPx + catWidth * 0.84;

      // Newly generated Douyin cat faces RIGHT natively (scaleX(1))
      actorCat.style.transform = `translate3d(${catLeftPx.toFixed(1)}px, ${trotY.toFixed(1)}px, 0) rotate(${trotTilt.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

      const pushPx = Math.max(0, catNosePx);
      const pushRatio = clamp(pushPx / vw, 0, 1);
      heroSheet.style.transform = `translate3d(${pushPx.toFixed(1)}px, 0, 0)`;
      heroSheet.style.opacity = String((1 - pushRatio * 0.16).toFixed(3));

      const reveal = easeOutQuart(pushRatio);
      stageProfile.style.opacity = String((0.2 + 0.8 * reveal).toFixed(3));
      stageProfile.style.transform = `scale(${(0.95 + 0.05 * reveal).toFixed(4)})`;

      if (p < 1) {
        window.requestAnimationFrame(tick);
      } else {
        finalizeStage(2);
        if (onComplete) onComplete();
      }
    }

    window.requestAnimationFrame(tick);
  }

  function spawnAvatarTrailParticle(xVw, yOffsetPx) {
    if (!trailLayer) return;
    const dot = document.createElement('span');
    dot.className = 'trail-particle';
    const size = 6 + Math.random() * 10;
    const isMint = Math.random() > 0.45;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `calc(${xVw.toFixed(1)}vw + 36px)`;
    dot.style.bottom = `calc(6vh + ${(32 - yOffsetPx + (Math.random() - 0.5) * 40).toFixed(0)}px)`;
    dot.style.background = isMint
      ? 'radial-gradient(circle, #D8ECE5 0%, rgba(199, 224, 215, 0.2) 70%)'
      : 'radial-gradient(circle, #F4DFE2 0%, rgba(238, 209, 214, 0.2) 70%)';

    trailLayer.appendChild(dot);
    window.setTimeout(() => dot.remove(), 660);
  }

  function runAvatarSprintTransition(onComplete) {
    state.isTransitioning = true;
    aiPatrol.stop();

    stageProfile.classList.add('is-current');
    stageProfile.style.zIndex = '40';
    stageCase.classList.add('is-underneath');
    stageCase.style.zIndex = '30';
    stageCase.style.opacity = '0.15';
    stageCase.style.transform = 'translate3d(0, 24px, 0) scale(0.96)';
    if (caseScrollShell) caseScrollShell.scrollTop = 0;

    actorAvatar.style.opacity = '1';

    const duration = 1280;
    const startTime = performance.now();
    let lastTrailAt = 0;

    function tick(now) {
      const p = clamp((now - startTime) / duration, 0, 1);
      const e = easeInOutCubic(p);

      const avatarX = -16 + 132 * e;
      const runBounceY = -Math.abs(Math.sin(p * Math.PI * 8)) * 20;
      const tilt = 3.5 + Math.sin(p * Math.PI * 8) * 2.5;
      actorAvatar.style.transform = `translate3d(${avatarX}vw, ${runBounceY.toFixed(1)}px, 0) skewX(-6deg) rotate(${tilt.toFixed(1)}deg)`;

      if (now - lastTrailAt > 44 && avatarX > -5 && avatarX < 105) {
        lastTrailAt = now;
        spawnAvatarTrailParticle(avatarX, runBounceY);
      }

      const sweep = clamp((avatarX + 8) / 106, 0, 1);
      profileSheet.style.transform = `translate3d(${(sweep * 102).toFixed(2)}vw, 0, 0) scale(${(1 - sweep * 0.04).toFixed(3)})`;
      profileSheet.style.opacity = String((1 - sweep * 0.92).toFixed(3));
      stageProfile.style.opacity = String((1 - sweep * 0.85).toFixed(3));

      const reveal = easeOutQuart(sweep);
      stageCase.style.opacity = String((0.15 + 0.85 * reveal).toFixed(3));
      stageCase.style.transform = `translate3d(0, ${((1 - reveal) * 24).toFixed(1)}px, 0) scale(${(0.96 + 0.04 * reveal).toFixed(4)})`;

      if (p < 1) {
        window.requestAnimationFrame(tick);
      } else {
        finalizeStage(3);
        if (onComplete) onComplete();
      }
    }

    window.requestAnimationFrame(tick);
  }

  function runSmoothDirectTransition(targetStage) {
    state.isTransitioning = true;
    aiPatrol.stop();
    const fromEl = STAGES[state.currentStage];
    const toEl = STAGES[targetStage];
    const goingBack = targetStage < state.currentStage;

    if (targetStage === 2) profileMesh.start();
    if (targetStage === 3 && caseScrollShell) caseScrollShell.scrollTop = 0;

    fromEl.style.zIndex = '35';
    toEl.classList.add('is-underneath');
    toEl.style.zIndex = '40';

    const duration = 540;
    const startTime = performance.now();

    function tick(now) {
      const p = clamp((now - startTime) / duration, 0, 1);
      const e = easeOutQuart(p);
      const dir = goingBack ? -1 : 1;

      fromEl.style.opacity = String((1 - e).toFixed(3));
      fromEl.style.transform = `translate3d(0, ${(-dir * 24 * e).toFixed(1)}px, 0) scale(${(1 - 0.03 * e).toFixed(4)})`;

      toEl.style.opacity = String(e.toFixed(3));
      toEl.style.transform = `translate3d(0, ${(dir * 30 * (1 - e)).toFixed(1)}px, 0) scale(${(0.97 + 0.03 * e).toFixed(4)})`;

      if (p < 1) {
        window.requestAnimationFrame(tick);
      } else {
        finalizeStage(targetStage);
      }
    }

    window.requestAnimationFrame(tick);
  }

  function goToStage(targetStage) {
    const next = Number(targetStage);
    if (state.isTransitioning || state.modalOpen || next === state.currentStage || !STAGES[next]) return;

    if (state.currentStage === 1 && next === 2) {
      runCatPushTransition();
    } else if (state.currentStage === 2 && next === 3) {
      runAvatarSprintTransition();
    } else {
      runSmoothDirectTransition(next);
    }
  }

  /* ========================================================================
     5. 滚轮 / 触屏 / 键盘 / 顶栏导航绑定
     ======================================================================== */
  function setupStageControls() {
    document.getElementById('heroTriggerBtn')?.addEventListener('click', () => goToStage(2));
    document.getElementById('toCaseStudyBtn')?.addEventListener('click', () => goToStage(3));
    document.getElementById('replayHeroBtn')?.addEventListener('click', () => goToStage(1));
    document.getElementById('backToProfileBtn')?.addEventListener('click', () => goToStage(2));
    document.getElementById('backToCoverBtn')?.addEventListener('click', () => goToStage(1));
    document.getElementById('brandReset')?.addEventListener('click', () => goToStage(1));

    document.querySelectorAll('[data-stage-target]').forEach((btn) => {
      btn.addEventListener('click', () => goToStage(btn.dataset.stageTarget));
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (state.isTransitioning || state.modalOpen || performance.now() < state.wheelLockUntil) return;

        if (state.currentStage === 1 && e.deltaY > 18) {
          goToStage(2);
        } else if (state.currentStage === 2) {
          if (e.deltaY > 22) goToStage(3);
          else if (e.deltaY < -22) goToStage(1);
        } else if (state.currentStage === 3) {
          if (caseScrollShell && caseScrollShell.scrollTop <= 2 && e.deltaY < -34) {
            goToStage(2);
          }
        }
      },
      { passive: true }
    );

    let touchStartY = 0;
    window.addEventListener(
      'touchstart',
      (e) => {
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    window.addEventListener(
      'touchend',
      (e) => {
        if (state.isTransitioning || state.modalOpen || performance.now() < state.wheelLockUntil) return;
        const deltaY = touchStartY - e.changedTouches[0].clientY;
        if (Math.abs(deltaY) < 42) return;

        if (state.currentStage === 1 && deltaY > 42) {
          goToStage(2);
        } else if (state.currentStage === 2) {
          if (deltaY > 42) goToStage(3);
          else if (deltaY < -42) goToStage(1);
        } else if (state.currentStage === 3 && caseScrollShell && caseScrollShell.scrollTop <= 2 && deltaY < -60) {
          goToStage(2);
        }
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (state.isTransitioning || state.modalOpen) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        if (state.currentStage === 1) goToStage(2);
        else if (state.currentStage === 2) goToStage(3);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (state.currentStage === 2) goToStage(1);
        else if (state.currentStage === 3 && caseScrollShell && caseScrollShell.scrollTop <= 2) {
          goToStage(2);
        }
      }
    });
  }

  /* ========================================================================
     6. STAGE 02：轻量级 Canvas 动态网格与柔光粒子连线
     ======================================================================== */
  const profileMesh = (() => {
    const canvas = document.getElementById('profileMeshCanvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    let rafId = null;
    let running = false;
    const pointer = { x: -9999, y: -9999 };

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width < 768 ? 18 : 32;
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.32,
        vy: (Math.random() - 0.5) * 0.32,
        r: 2 + Math.random() * 2,
        isMint: i % 2 === 0
      }));
    }

    function draw() {
      if (!running || !ctx) return;
      ctx.clearRect(0, 0, width, height);

      const gridStep = 72;
      ctx.strokeStyle = 'rgba(42, 42, 46, 0.022)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < width; x += gridStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += gridStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      const maxDist = width < 768 ? 110 : 140;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;

        const dxp = pointer.x - n.x;
        const dyp = pointer.y - n.y;
        const dp = Math.hypot(dxp, dyp);
        if (dp < 150 && dp > 1) {
          n.x += (dxp / dp) * 0.22;
          n.y += (dyp / dp) * 0.22;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const d = Math.hypot(n.x - m.x, n.y - m.y);
          if (d < maxDist) {
            const alpha = (1 - d / maxDist) * 0.26;
            ctx.strokeStyle = n.isMint
              ? `rgba(143, 189, 173, ${alpha.toFixed(3)})`
              : `rgba(218, 166, 176, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = n.isMint ? 'rgba(143, 189, 173, 0.5)' : 'rgba(218, 166, 176, 0.5)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    });
    resize();

    return {
      start() {
        if (running) return;
        running = true;
        rafId = window.requestAnimationFrame(draw);
      },
      stop() {
        running = false;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };
  })();

  /* ========================================================================
     7. STAGE 03：AI 虚拟小人对话引导 + 电子衣橱交互原型
     ======================================================================== */
  const AI_DIALOGUES = {
    1: {
      badge: 'STEP 01 / 03',
      title: '先聊聊我们是怎么发现痛点的 👀',
      text: '每天出门面对满衣柜衣服却“不知道穿什么”，网购也常因为无法直观预览上身效果而踩雷。我们把穿搭痛点抽象为「可视化试衣 + 决策闭环」。'
    },
    2: {
      badge: 'STEP 02 / 03',
      title: '试试右侧的小程序交互原型 ✨',
      text: '我重点拆解了三条核心链路：AI 虚拟试衣切换、身高与版型滑块实时调节、以及按季节生成的穿搭建议与淘宝补单跳转。'
    },
    3: {
      badge: 'STEP 03 / 03',
      title: '懂技术的产品人，能直接推动落地 🛠️',
      text: '项目已在 GitHub 开源：前端采用微信小程序原生组件，后端通过结构化 Prompt 调用大模型，并针对国内网络设计了云函数中转与国产模型降级方案。'
    }
  };

  function triggerCaseReveals() {
    const items = document.querySelectorAll('#stage-case .reveal-item');
    items.forEach((el, idx) => {
      window.setTimeout(() => el.classList.add('is-revealed'), 80 + idx * 90);
    });
  }

  function setupCaseStudyGuide() {
    const stepButtons = document.querySelectorAll('.ai-stepper .step-pill');
    const narrativeCards = document.querySelectorAll('.narrative-card');
    const dialogueBox = document.getElementById('aiDialogueBox');
    const dialogueTitle = document.getElementById('aiDialogueTitle');
    const dialogueText = document.getElementById('aiDialogueText');
    const stepBadge = document.getElementById('aiStepBadge');

    let currentStep = 1;

    function setActiveStep(step, shouldScroll = false) {
      const nextStep = Number(step);
      if (!AI_DIALOGUES[nextStep]) return;

      if (nextStep !== currentStep) {
        currentStep = nextStep;
        dialogueBox?.classList.add('is-switching');
        window.setTimeout(() => {
          const data = AI_DIALOGUES[nextStep];
          if (stepBadge) stepBadge.textContent = data.badge;
          if (dialogueTitle) dialogueTitle.textContent = data.title;
          if (dialogueText) dialogueText.textContent = data.text;
          dialogueBox?.classList.remove('is-switching');
        }, 150);
      }

      stepButtons.forEach((btn) => {
        const active = Number(btn.dataset.step) === nextStep;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      narrativeCards.forEach((card) => {
        card.classList.toggle('is-active', Number(card.dataset.narrativeStep) === nextStep);
      });

      if (shouldScroll) {
        const card = document.getElementById(`step-${nextStep}`);
        card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    stepButtons.forEach((btn) => {
      btn.addEventListener('click', () => setActiveStep(btn.dataset.step, true));
    });

    if (caseScrollShell) {
      const cardObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const step = entry.target.dataset.narrativeStep;
              if (step) setActiveStep(step, false);
            }
          });
        },
        { root: caseScrollShell, rootMargin: '-22% 0px -44% 0px', threshold: 0.15 }
      );
      narrativeCards.forEach((card) => cardObserver.observe(card));
    }
  }

  function setupWardrobePrototype() {
    const presetButtons = document.querySelectorAll('#outfitPresets .preset-btn');
    const topCard = document.getElementById('outfitTopCard');
    const bottomCard = document.getElementById('outfitBottomCard');
    const topLabel = document.getElementById('topLabel');
    const bottomLabel = document.getElementById('bottomLabel');
    const fitScore = document.getElementById('fitScore');
    const taobaoItemName = document.getElementById('taobaoItemName');

    const heightSlider = document.getElementById('heightSlider');
    const fitSlider = document.getElementById('fitSlider');
    const heightVal = document.getElementById('heightVal');
    const fitVal = document.getElementById('fitVal');
    const fitHeightReadout = document.getElementById('fitHeightReadout');
    const fitBuildReadout = document.getElementById('fitBuildReadout');
    const mannequinPreview = document.getElementById('mannequinPreview');

    const seasonButtons = document.querySelectorAll('#seasonTabs .season-btn');
    const phoneSeasonBadge = document.getElementById('phoneSeasonBadge');
    const seasonTip = document.getElementById('seasonTip');

    const taobaoJumpBtn = document.getElementById('taobaoJumpBtn');
    const taobaoToast = document.getElementById('taobaoToast');

    presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        presetButtons.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');

        if (topLabel) topLabel.textContent = btn.dataset.top || '';
        if (bottomLabel) bottomLabel.textContent = btn.dataset.bottom || '';
        if (topCard && btn.dataset.topColor) topCard.style.background = btn.dataset.topColor;
        if (bottomCard && btn.dataset.bottomColor) bottomCard.style.background = btn.dataset.bottomColor;
        if (fitScore) fitScore.textContent = `匹配度 ${btn.dataset.score || '95%'}`;
        if (taobaoItemName) taobaoItemName.textContent = btn.dataset.item || '';
      });
    });

    const FIT_MODES = {
      1: { label: '利落修身', widthPct: '68%', bottomPct: '60%' },
      2: { label: '修身显比例', widthPct: '76%', bottomPct: '68%' },
      3: { label: '松弛廓形', widthPct: '86%', bottomPct: '78%' }
    };

    function updateBodyFit() {
      const h = Number(heightSlider?.value || 165);
      const fitKey = Number(fitSlider?.value || 2);
      const fitConfig = FIT_MODES[fitKey] || FIT_MODES[2];

      if (heightVal) heightVal.textContent = `${h} cm`;
      if (fitHeightReadout) fitHeightReadout.textContent = `${h} cm`;
      if (fitVal) fitVal.textContent = fitConfig.label;
      if (fitBuildReadout) fitBuildReadout.textContent = fitConfig.label;

      const scaleY = 0.92 + ((h - 152) / 30) * 0.16;
      if (mannequinPreview) mannequinPreview.style.transform = `scaleY(${scaleY.toFixed(3)})`;
      if (topCard) topCard.style.width = fitConfig.widthPct;
      if (bottomCard) bottomCard.style.width = fitConfig.bottomPct;
    }

    heightSlider?.addEventListener('input', updateBodyFit);
    fitSlider?.addEventListener('input', updateBodyFit);

    seasonButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        seasonButtons.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (phoneSeasonBadge) phoneSeasonBadge.textContent = btn.dataset.season || '';
        if (seasonTip) seasonTip.textContent = btn.dataset.tip || '';
      });
    });

    let toastTimer = null;
    taobaoJumpBtn?.addEventListener('click', () => {
      if (!taobaoToast) return;
      const item = taobaoItemName?.textContent || '推荐单品';
      taobaoToast.textContent = `已生成淘宝推荐链路：「${item}」同款检索`;
      taobaoToast.classList.add('is-visible');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => taobaoToast.classList.remove('is-visible'), 2400);
    });
  }

  function setupFooterActions() {
    const copyEmailBtn = document.getElementById('copyEmailBtn');
    copyEmailBtn?.addEventListener('click', async () => {
      const email = copyEmailBtn.dataset.email || 'xirui.huang@example.com';
      const original = copyEmailBtn.textContent;
      try {
        await navigator.clipboard.writeText(email);
        copyEmailBtn.textContent = `已复制 ${email}`;
      } catch {
        copyEmailBtn.textContent = email;
      }
      window.setTimeout(() => {
        copyEmailBtn.textContent = original;
      }, 2200);
    });
  }

  /* Init */
  document.addEventListener('DOMContentLoaded', () => {
    preloadKeyAssets();
    guestbook.init();
    buildStickerWall();
    setupStickerParallax();
    setupStageControls();
    setupCaseStudyGuide();
    setupWardrobePrototype();
    setupFooterActions();
    updateChromeUI(1);
  });
})();
