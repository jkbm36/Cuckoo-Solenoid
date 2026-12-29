(() => {
  "use strict";

  // =========================================================================
  // Audio Engine (Web Audio API — zero external assets)
  // =========================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastTick = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }

    playClack(pitch = 220) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.06);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playTick() {
      if (this.muted) return;
      const nowMs = performance.now();
      const interval = Math.max(260, 520 / pendulumFactor);
      if (nowMs - this.lastTick < interval) return;
      this.lastTick = nowMs;
      if (!this.ctx || this.ctx.state !== "running") return;
      this.tickToggle = !this.tickToggle;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(this.tickToggle ? 920 : 740, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    }

    playCombo(combo) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      const baseFreq = 440 + Math.min(combo, 6) * 65;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.12);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playWarning() {
      if (this.muted) return;
      const nowMs = performance.now();
      if (this.lastWarn && nowMs - this.lastWarn < 950) return;
      this.lastWarn = nowMs;
      if (!this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playCuckoo() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [
        { freq: 659.25, start: 0.0, dur: 0.16 }, // E5
        { freq: 523.25, start: 0.2, dur: 0.26 }, // C5
        { freq: 659.25, start: 0.55, dur: 0.16 },
        { freq: 523.25, start: 0.75, dur: 0.32 }
      ];
      notes.forEach((n) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.linearRampToValueAtTime(0.22, now + n.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      });
    }
  }

  // =========================================================================
  // Gear Types & Level Definitions
  // =========================================================================
  // Grid unit = 1.0. Gear radius in grid units:
  // Small (S): 0.48 (8 teeth)
  // Medium (M): 0.72 (12 teeth)
  // Large (L): 0.96 (16 teeth)
  // Two gears mesh if distance(a, b) is within [rA + rB - 0.12, rA + rB + 0.12]
  // and they don't overlap another gear (distance < rA + rB - 0.14).
  const GEAR_SPECS = {
    S: { label: "Small (8T)", teeth: 8, radius: 0.48, color: "#d8ad54" },
    M: { label: "Medium (12T)", teeth: 12, radius: 0.72, color: "#c9963b" },
    L: { label: "Large (16T)", teeth: 16, radius: 0.96, color: "#b88228" }
  };

  const LEVELS = [
    {
      title: "First Tick",
      hint: "Activate Solenoids #1 and #2 on the beat, then link the Mainspring to the Cuckoo.",
      cols: 7,
      rows: 4,
      drive: { x: 1.2, y: 2.0, size: "M", dir: 1 },
      target: { x: 5.52, y: 2.0, size: "M", requiredDir: 1 },
      pegs: [
        { x: 2.4, y: 2.0 },
        { x: 4.32, y: 2.0 }
      ],
      fixed: [
        { x: 3.36, y: 1.05, size: "S", jammed: true },
        { x: 3.36, y: 2.95, size: "S", jammed: true }
      ],
      tray: { S: 0, M: 2, L: 0 }
    },
    {
      title: "Reverse Escapement",
      hint: "Fast cadence! Activate Solenoids #1 → #2 → #3 on the beat, then link CCW.",
      cols: 7,
      rows: 4,
      cadence: 1.4,
      drive: { x: 1.2, y: 2.0, size: "M", dir: 1 },
      target: { x: 5.04, y: 2.0, size: "M", requiredDir: -1 },
      pegs: [
        { x: 2.4, y: 2.0 },
        { x: 3.6, y: 2.0 },
        { x: 2.4, y: 0.95 }
      ],
      fixed: [
        { x: 1.2, y: 0.95, size: "S", jammed: true },
        { x: 3.6, y: 0.95, size: "S", jammed: true },
        { x: 5.04, y: 0.95, size: "S", jammed: true }
      ],
      tray: { S: 2, M: 1, L: 0 }
    },
    {
      title: "The Attic Beam",
      hint: "Route the gear train around the oak beam using Small and Large gears.",
      cols: 7,
      rows: 5,
      drive: { x: 1.2, y: 2.5, size: "M", dir: 1 },
      target: { x: 5.5, y: 2.5, size: "M", requiredDir: 1 },
      pegs: [
        { x: 2.4, y: 1.54 },
        { x: 3.84, y: 1.54 },
        { x: 4.8, y: 2.5 },
        { x: 2.4, y: 3.46 },
        { x: 3.84, y: 3.46 }
      ],
      fixed: [
        { x: 3.35, y: 2.5, size: "S", jammed: true }
      ],
      weights: [
        { x: 2.4, yMin: 1.2, yMax: 3.8, speed: 1.35, phase: 0.4 }
      ],
      tray: { S: 1, M: 1, L: 1 }
    },
    {
      title: "Pendulum Bridge",
      hint: "Connect the upper drive to the lower Cuckoo. Watch the rotation direction!",
      cols: 7,
      rows: 5,
      drive: { x: 1.3, y: 1.2, size: "L", dir: 1 },
      target: { x: 5.3, y: 3.6, size: "M", requiredDir: -1 },
      pegs: [
        { x: 2.74, y: 1.2 },
        { x: 2.74, y: 2.4 },
        { x: 3.94, y: 2.4 },
        { x: 3.94, y: 3.6 },
        { x: 1.54, y: 2.4 }
      ],
      fixed: [],
      weights: [
        { x: 2.74, yMin: 1.0, yMax: 3.8, speed: 1.6, phase: 1.1 }
      ],
      tray: { S: 2, M: 2, L: 0 }
    },
    {
      title: "Twin Chimes",
      hint: "Bridge the gap with the right combination of Small, Medium, and Large gears.",
      cols: 8,
      rows: 5,
      drive: { x: 1.2, y: 2.5, size: "S", dir: 1 },
      target: { x: 6.48, y: 2.5, size: "L", requiredDir: -1 },
      pegs: [
        { x: 2.4, y: 2.5 },
        { x: 3.84, y: 2.5 },
        { x: 5.04, y: 2.5 },
        { x: 3.84, y: 1.2 },
        { x: 5.04, y: 1.2 }
      ],
      fixed: [],
      tray: { S: 1, M: 2, L: 1 }
    },
    {
      title: "Grandfather's Masterpiece",
      hint: "The final attic clock! Route around the jammed gears to chime Counter-Clockwise.",
      cols: 8,
      rows: 6,
      drive: { x: 1.2, y: 1.3, size: "M", dir: 1 },
      target: { x: 6.4, y: 4.5, size: "M", requiredDir: -1 },
      pegs: [
        { x: 2.4, y: 1.3 },
        { x: 3.6, y: 1.3 },
        { x: 3.6, y: 2.5 },
        { x: 3.6, y: 3.7 },
        { x: 4.8, y: 3.7 },
        { x: 5.2, y: 4.5 },
        { x: 2.4, y: 2.5 },
        { x: 2.4, y: 3.7 }
      ],
      fixed: [
        { x: 4.9, y: 2.1, size: "M", jammed: true }
      ],
      tray: { S: 2, M: 2, L: 1 }
    }
  ];

  // =========================================================================
  // Game State
  // =========================================================================
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const sound = new SoundEngine();

  const levelBadge = document.getElementById("level-badge");
  const comboBadge = document.getElementById("combo-badge");
  const timerBadge = document.getElementById("timer-badge");
  const sequenceBadge = document.getElementById("sequence-badge");
  const progressFill = document.getElementById("progress-fill");
  const levelHint = document.getElementById("level-hint");
  const gearTrayEl = document.getElementById("gear-tray");
  const winOverlay = document.getElementById("win-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const winTitle = document.getElementById("win-title");
  const winSubtitle = document.getElementById("win-subtitle");

  let currentLevelIdx = 0;
  let selectedTraySize = null;
  let dragging = null; // { size, screenX, screenY, fromPegIdx }
  let placedGears = []; // Array of { pegIdx, size }
  let trayCounts = { S: 0, M: 0, L: 0 };
  let gearNodes = []; // Computed simulation nodes
  let levelSolved = false;
  let cuckooPop = 0; // 0..1 animation for cuckoo bird
  let pendulumFactor = 1.0; // 0.7 Slow, 1.0 Standard, 1.4 Rapid
  let solenoidPlungerAnim = 0; // 0..1 for chime solenoid strike
  let activePegCursor = 0; // Keyboard-selected peg index
  let manualSolenoidActive = false; // Manual solenoid activation state
  let sequenceStep = 0; // Current index in solenoid activation sequence
  let comboCount = 0; // Consecutive on-beat solenoid activations
  let score = 0; // Total score from timed solenoid activations
  let timeRemaining = 60; // Countdown timer in seconds
  let isPaused = false;
  let highestUnlockedLevel = 0;

  function updateComboBadge() {
    if (comboBadge) {
      comboBadge.textContent = `Combo ${comboCount}x · ${score} pts`;
    }
  }

  function updateTimerBadge() {
    if (timerBadge) {
      const secs = Math.max(0, Math.ceil(timeRemaining));
      timerBadge.textContent = `Time ${secs}s`;
      timerBadge.classList.toggle("low-time", secs <= 15);
    }
  }

  function updateSequenceHud() {
    const total = gearNodes.filter((n) => n.kind === "jammed").length;
    if (sequenceBadge) {
      sequenceBadge.textContent = total > 0 ? `Seq ${sequenceStep} / ${total}` : "Seq Ready";
    }
    if (progressFill) {
      const pct = total > 0 ? Math.min(100, Math.round((sequenceStep / total) * 100)) : (levelSolved ? 100 : 0);
      progressFill.style.width = `${pct}%`;
    }
  }

  // Dust motes for attic atmosphere
  const dustMotes = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.8 + Math.random() * 1.8,
    vx: (Math.random() - 0.5) * 0.012,
    vy: -0.005 - Math.random() * 0.012,
    alpha: 0.15 + Math.random() * 0.35
  }));

  // Viewport transform
  let view = { scale: 60, offsetX: 0, offsetY: 0, width: 800, height: 500 };

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    view.width = rect.width;
    view.height = rect.height;

    const lvl = LEVELS[currentLevelIdx];
    const padX = 36;
    const padY = 28;
    const scaleX = (rect.width - padX * 2) / lvl.cols;
    const scaleY = (rect.height - padY * 2) / lvl.rows;
    view.scale = Math.max(28, Math.min(scaleX, scaleY, 96));
    view.offsetX = (rect.width - lvl.cols * view.scale) / 2;
    view.offsetY = (rect.height - lvl.rows * view.scale) / 2;
  }

  function gridToScreen(gx, gy) {
    return {
      x: view.offsetX + gx * view.scale,
      y: view.offsetY + gy * view.scale
    };
  }

  function screenToGrid(sx, sy) {
    return {
      x: (sx - view.offsetX) / view.scale,
      y: (sy - view.offsetY) / view.scale
    };
  }

  // =========================================================================
  // Level Loading & Simulation
  // =========================================================================
  function loadLevel(idx) {
    currentLevelIdx = (idx + LEVELS.length) % LEVELS.length;
    const lvl = LEVELS[currentLevelIdx];
    placedGears = [];
    trayCounts = { ...lvl.tray };
    selectedTraySize = Object.keys(trayCounts).find((k) => trayCounts[k] > 0) || null;
    levelSolved = false;
    cuckooPop = 0;
    sequenceStep = 0;
    manualSolenoidActive = false;
    timeRemaining = 60;
    if (lvl.cadence) {
      pendulumFactor = lvl.cadence;
      if (pendulumChoiceEl) pendulumChoiceEl.value = String(lvl.cadence);
    }
    updateTimerBadge();
    winOverlay.classList.add("hidden");
    if (gameoverOverlay) gameoverOverlay.classList.add("hidden");

    levelBadge.textContent = `Level ${currentLevelIdx + 1} / ${LEVELS.length}`;
    levelHint.textContent = lvl.hint;

    resizeCanvas();
    renderTray();
    recomputeSimulation();
  }

  function renderTray() {
    gearTrayEl.innerHTML = "";
    ["S", "M", "L"].forEach((size) => {
      const count = trayCounts[size] || 0;
      const spec = GEAR_SPECS[size];
      const item = document.createElement("div");
      item.className = "tray-item" + (selectedTraySize === size ? " selected" : "") + (count <= 0 ? " empty" : "");
      item.innerHTML = `
        <span class="tray-glyph">${spec.teeth}T</span>
        <span class="tray-info">${spec.label.split(" ")[0]}<span class="tray-count">×${count}</span></span>
      `;
      item.addEventListener("pointerdown", (e) => {
        if (count <= 0 || levelSolved) return;
        selectedTraySize = size;
        renderTray();
        const rect = canvas.getBoundingClientRect();
        dragging = {
          size,
          screenX: e.clientX - rect.left,
          screenY: e.clientY - rect.top,
          fromPegIdx: null
        };
      });
      gearTrayEl.appendChild(item);
    });
  }

  function recomputeSimulation() {
    const lvl = LEVELS[currentLevelIdx];
    const nodes = [];

    // 0: Drive gear
    nodes.push({
      id: "drive",
      kind: "drive",
      x: lvl.drive.x,
      y: lvl.drive.y,
      size: lvl.drive.size,
      radius: GEAR_SPECS[lvl.drive.size].radius,
      teeth: GEAR_SPECS[lvl.drive.size].teeth,
      powered: true,
      dir: lvl.drive.dir,
      speed: 1.0,
      angle: 0
    });

    // 1: Target gear
    nodes.push({
      id: "target",
      kind: "target",
      x: lvl.target.x,
      y: lvl.target.y,
      size: lvl.target.size,
      radius: GEAR_SPECS[lvl.target.size].radius,
      teeth: GEAR_SPECS[lvl.target.size].teeth,
      powered: false,
      dir: 0,
      speed: 0,
      angle: 0,
      requiredDir: lvl.target.requiredDir
    });

    // Fixed jammed/obstacle gears
    lvl.fixed.forEach((f, i) => {
      nodes.push({
        id: `fixed-${i}`,
        kind: f.jammed ? "jammed" : "fixed",
        x: f.x,
        y: f.y,
        size: f.size,
        radius: GEAR_SPECS[f.size].radius,
        teeth: GEAR_SPECS[f.size].teeth,
        powered: false,
        dir: 0,
        speed: 0,
        angle: 0
      });
    });

    // Placed gears on pegs
    placedGears.forEach((pg) => {
      const peg = lvl.pegs[pg.pegIdx];
      nodes.push({
        id: `peg-${pg.pegIdx}`,
        kind: "placed",
        pegIdx: pg.pegIdx,
        x: peg.x,
        y: peg.y,
        size: pg.size,
        radius: GEAR_SPECS[pg.size].radius,
        teeth: GEAR_SPECS[pg.size].teeth,
        powered: false,
        dir: 0,
        speed: 0,
        angle: 0
      });
    });

    // BFS from drive gear to propagate rotation
    const queue = [0];
    while (queue.length > 0) {
      const currIdx = queue.shift();
      const curr = nodes[currIdx];

      for (let i = 0; i < nodes.length; i++) {
        if (i === currIdx) continue;
        const next = nodes[i];
        if (next.kind === "jammed" && !manualSolenoidActive && !next.pinUnlocked) continue;

        const dx = next.x - curr.x;
        const dy = next.y - curr.y;
        const dist = Math.hypot(dx, dy);
        const idealDist = curr.radius + next.radius;

        if (Math.abs(dist - idealDist) <= 0.14) {
          const nextDir = -curr.dir;
          const nextSpeed = curr.speed * (curr.teeth / next.teeth);
          if (!next.powered) {
            next.powered = true;
            next.dir = nextDir;
            next.speed = nextSpeed;
            queue.push(i);
          }
        }
      }
    }

    gearNodes = nodes;
    updateSequenceHud();

    // Check win condition
    const target = gearNodes[1];
    if (target.powered && target.dir === target.requiredDir && !levelSolved) {
      levelSolved = true;
      if (currentLevelIdx + 1 > highestUnlockedLevel && currentLevelIdx + 1 < LEVELS.length) {
        highestUnlockedLevel = currentLevelIdx + 1;
      }
      sound.playCuckoo();
      setTimeout(() => {
        winTitle.textContent = currentLevelIdx === LEVELS.length - 1
          ? "All Attic Clocks Restored!"
          : "Mechanism Restored!";
        winSubtitle.textContent = currentLevelIdx === LEVELS.length - 1
          ? "You mastered every gear train in the Clockmaker's Attic."
          : "The cuckoo chimes cleanly in the attic.";
        winOverlay.classList.remove("hidden");
      }, 950);
    }
  }

  // =========================================================================
  // Pointer Interaction (Click-to-place/remove + Drag-and-drop)
  // =========================================================================
  function findPegAt(gx, gy) {
    const lvl = LEVELS[currentLevelIdx];
    let bestIdx = -1;
    let bestDist = 0.55;
    lvl.pegs.forEach((p, idx) => {
      const d = Math.hypot(p.x - gx, p.y - gy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  function canPlaceOnPeg(pegIdx, size) {
    const lvl = LEVELS[currentLevelIdx];
    const peg = lvl.pegs[pegIdx];
    const r = GEAR_SPECS[size].radius;

    // Check overlap with drive, target, fixed, and other placed gears
    for (const node of gearNodes) {
      if (node.kind === "placed" && node.pegIdx === pegIdx) continue;
      const dist = Math.hypot(node.x - peg.x, node.y - peg.y);
      if (dist < node.radius + r - 0.14) {
        return false;
      }
    }
    return true;
  }

  function placeOrSwapGear(pegIdx, size) {
    const existingIdx = placedGears.findIndex((g) => g.pegIdx === pegIdx);
    if (existingIdx !== -1) {
      const old = placedGears[existingIdx];
      trayCounts[old.size]++;
      placedGears.splice(existingIdx, 1);
    }
    if (size && trayCounts[size] > 0 && canPlaceOnPeg(pegIdx, size)) {
      trayCounts[size]--;
      placedGears.push({ pegIdx, size });
      sound.playClack(260);
    } else if (existingIdx !== -1) {
      sound.playClack(160);
    }
    if (trayCounts[selectedTraySize] <= 0) {
      selectedTraySize = Object.keys(trayCounts).find((k) => trayCounts[k] > 0) || null;
    }
    renderTray();
    recomputeSimulation();
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (levelSolved) return;
    sound.init();
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // Check if user clicked a magnetic solenoid plunger housing to activate its corresponding pin-lock in sequence
    const jammedNodes = gearNodes.filter((n) => n.kind === "jammed");
    for (let jIdx = 0; jIdx < jammedNodes.length; jIdx++) {
      const n = jammedNodes[jIdx];
      const p2 = gridToScreen(n.x, n.y);
      const px = p2.x + n.radius * view.scale + 10;
      const py = p2.y;
      if (Math.abs(sx - px) <= 18 && Math.abs(sy - py) <= 22) {
        const syncPhase = performance.now() * 0.0022 * pendulumFactor;
        const onBeat = Math.abs(Math.sin(syncPhase)) < 0.25;
        if (jIdx === sequenceStep) {
          n.pinUnlocked = true;
          sequenceStep++;
          if (onBeat) {
            comboCount++;
            score += 100 * comboCount;
            timeRemaining += 5;
            updateTimerBadge();
            sound.playCombo(comboCount);
          } else {
            comboCount = 0;
            score += 25;
            sound.playClack(260);
          }
        } else {
          // Out of sequence: reset sequence and combo
          jammedNodes.forEach((jn) => { jn.pinUnlocked = false; });
          sequenceStep = 0;
          comboCount = 0;
          sound.playClack(130);
        }
        updateComboBadge();
        recomputeSimulation();
        return;
      }
    }

    const g = screenToGrid(sx, sy);
    const pegIdx = findPegAt(g.x, g.y);

    if (pegIdx !== -1) {
      const existing = placedGears.find((pg) => pg.pegIdx === pegIdx);
      if (existing) {
        // Remove gear on click
        placeOrSwapGear(pegIdx, null);
      } else if (selectedTraySize && trayCounts[selectedTraySize] > 0) {
        placeOrSwapGear(pegIdx, selectedTraySize);
      }
    }
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const rect = canvas.getBoundingClientRect();
    dragging.screenX = e.clientX - rect.left;
    dragging.screenY = e.clientY - rect.top;
  });

  window.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (sx >= 0 && sx <= rect.width && sy >= 0 && sy <= rect.height) {
      const g = screenToGrid(sx, sy);
      const pegIdx = findPegAt(g.x, g.y);
      if (pegIdx !== -1) {
        placeOrSwapGear(pegIdx, dragging.size);
      }
    }
    dragging = null;
  });

  // =========================================================================
  // Rendering
  // =========================================================================
  function drawGear(x, y, radiusPx, teeth, angle, color, opts = {}) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const toothDepth = Math.max(5, radiusPx * 0.16);
    const outerR = radiusPx + toothDepth * 0.45;
    const innerR = radiusPx - toothDepth * 0.55;

    // Shadow
    ctx.beginPath();
    ctx.arc(2, 4, outerR, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fill();

    // Gear teeth
    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.48;
      const a3 = a0 + step * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(-radiusPx * 0.25, -radiusPx * 0.25, radiusPx * 0.1, 0, 0, outerR);
    grad.addColorStop(0, opts.jammed ? "#6f6156" : "#f5d788");
    grad.addColorStop(0.55, opts.jammed ? "#4a3f37" : color);
    grad.addColorStop(1, opts.jammed ? "#2b241f" : "#704d16");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = opts.jammed ? "#241d18" : "#4b320c";
    ctx.stroke();

    // Inner cutout spokes
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.68, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(35, 22, 10, 0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let s = 0; s < 4; s++) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * innerR * 0.25, Math.sin(sa) * innerR * 0.25);
      ctx.lineTo(Math.cos(sa) * innerR * 0.68, Math.sin(sa) * innerR * 0.68);
      ctx.lineWidth = Math.max(2, radiusPx * 0.1);
      ctx.strokeStyle = opts.jammed ? "#3a312b" : "#8c621d";
      ctx.stroke();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, radiusPx * 0.18), 0, Math.PI * 2);
    ctx.fillStyle = opts.isDrive ? "#e07a38" : opts.isTarget ? "#5db87a" : "#2b1f16";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#f2cf78";
    ctx.stroke();

    ctx.restore();
  }

  function drawDirectionBadge(x, y, dir, label) {
    ctx.save();
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    const text = `${label} (${dir === 1 ? "CW ↻" : "CCW ↺"})`;
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = "rgba(22, 16, 11, 0.85)";
    ctx.strokeStyle = "rgba(212, 168, 79, 0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 10, w, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f4ead5";
    ctx.fillText(text, x, y + 4);
    ctx.restore();
  }

  function drawAtticBackground(now) {
    const w = view.width;
    const h = view.height;

    // 1. Aged wooden wall planks
    ctx.fillStyle = "#1b130d";
    ctx.fillRect(0, 0, w, h);

    const plankW = Math.max(64, w / 10);
    for (let x = 0; x < w; x += plankW) {
      ctx.fillStyle = (Math.floor(x / plankW) % 2 === 0) ? "#1f160f" : "#1a120c";
      ctx.fillRect(x, 0, plankW - 2, h);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fillRect(x + plankW - 2, 0, 2, h);
    }

    // 2. Sloped attic rafters
    ctx.save();
    ctx.fillStyle = "#2b1d14";
    ctx.strokeStyle = "#120c08";
    ctx.lineWidth = 2;
    // Left rafter
    ctx.beginPath();
    ctx.moveTo(0, h * 0.28);
    ctx.lineTo(w * 0.24, 0);
    ctx.lineTo(w * 0.29, 0);
    ctx.lineTo(0, h * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right rafter
    ctx.beginPath();
    ctx.moveTo(w, h * 0.28);
    ctx.lineTo(w * 0.76, 0);
    ctx.lineTo(w * 0.71, 0);
    ctx.lineTo(w, h * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Dusty dormer window (top-left) with soft moonlight beam
    const winX = w * 0.08;
    const winY = h * 0.08;
    const winW = Math.min(72, w * 0.11);
    const winH = winW * 1.25;
    ctx.save();
    ctx.fillStyle = "#212b38";
    ctx.strokeStyle = "#3a281b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, [winW / 2, winW / 2, 4, 4]);
    ctx.fill();
    ctx.stroke();
    // Window panes
    ctx.strokeStyle = "#2d1f15";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY);
    ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.moveTo(winX, winY + winH * 0.55);
    ctx.lineTo(winX + winW, winY + winH * 0.55);
    ctx.stroke();

    // Moonlight shaft
    const moonGrad = ctx.createLinearGradient(winX, winY, winX + winW * 2.2, h * 0.85);
    moonGrad.addColorStop(0, "rgba(170, 200, 235, 0.11)");
    moonGrad.addColorStop(1, "rgba(170, 200, 235, 0)");
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.lineTo(winX + winW * 2.6, h);
    ctx.lineTo(winX + winW * 0.4, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Swinging antique pendulum clock (left-center background)
    const clkX = w * 0.13;
    const clkY = h * 0.46;
    const swing = Math.sin(now * 0.0022 * pendulumFactor) * 0.18;
    ctx.save();
    ctx.globalAlpha = 0.55;
    // Clock housing
    ctx.fillStyle = "#2b1c12";
    ctx.strokeStyle = "#4d3523";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(clkX - 20, clkY - 32, 40, 52, 6);
    ctx.fill();
    ctx.stroke();
    // Clock face
    ctx.beginPath();
    ctx.arc(clkX, clkY - 12, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#d9cba8";
    ctx.fill();
    // Pendulum rod & bob
    ctx.translate(clkX, clkY + 16);
    ctx.rotate(swing);
    ctx.strokeStyle = "#b88a3c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 38);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 40, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#d4a84f";
    ctx.fill();
    ctx.restore();

    // 5. Antique shelf with bell jar & horology ledgers (right background)
    const shX = w * 0.82;
    const shY = h * 0.42;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#332217";
    ctx.fillRect(shX - 36, shY, 72, 6);
    // Leather-bound ledgers
    ctx.fillStyle = "#5c2b1e";
    ctx.fillRect(shX - 28, shY - 26, 9, 26);
    ctx.fillStyle = "#3b4228";
    ctx.fillRect(shX - 18, shY - 22, 8, 22);
    // Glass bell jar
    ctx.fillStyle = "rgba(180, 210, 220, 0.16)";
    ctx.strokeStyle = "rgba(220, 235, 240, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(shX + 4, shY - 28, 20, 28, [10, 10, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 6. Hanging brass pendant lamp (top-right) & warm lantern glow
    const lampX = w * 0.85;
    const lampY = h * 0.14;
    ctx.save();
    ctx.strokeStyle = "#3d2c1e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lampX, 0);
    ctx.lineTo(lampX, lampY);
    ctx.stroke();
    ctx.fillStyle = "#a3782c";
    ctx.beginPath();
    ctx.moveTo(lampX - 16, lampY + 10);
    ctx.lineTo(lampX + 16, lampY + 10);
    ctx.lineTo(lampX + 6, lampY);
    ctx.lineTo(lampX - 6, lampY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const glow = ctx.createRadialGradient(
      w * 0.5,
      h * 0.35,
      20,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    glow.addColorStop(0, "rgba(235, 168, 72, 0.14)");
    glow.addColorStop(1, "rgba(10, 7, 4, 0.45)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Countdown timer (active during gameplay)
    const menuOpen = mainMenu && !mainMenu.classList.contains("hidden");
    if (!menuOpen && !levelSolved && !isPaused) {
      timeRemaining -= dt;
      updateTimerBadge();
      if (timeRemaining > 0 && timeRemaining <= 10) {
        sound.playWarning();
      }
      if (timeRemaining <= 0) {
        timeRemaining = 0;
        updateTimerBadge();
        comboCount = 0;
        updateComboBadge();
        isPaused = true;
        if (gameoverOverlay) gameoverOverlay.classList.remove("hidden");
      }

      // Check moving unsynchronized cuckoo weights blocking pegs
      const lvlWeights = LEVELS[currentLevelIdx].weights || [];
      let dislodged = false;
      lvlWeights.forEach((wt) => {
        const wy = wt.yMin + (wt.yMax - wt.yMin) * (0.5 + 0.5 * Math.sin(now * 0.001 * wt.speed + wt.phase));
        wt.currentY = wy;
        for (let i = placedGears.length - 1; i >= 0; i--) {
          const pg = placedGears[i];
          const peg = LEVELS[currentLevelIdx].pegs[pg.pegIdx];
          if (Math.hypot(peg.x - wt.x, peg.y - wy) < 0.65) {
            trayCounts[pg.size]++;
            placedGears.splice(i, 1);
            dislodged = true;
          }
        }
      });
      if (dislodged) {
        sound.playClack(140);
        renderTray();
        recomputeSimulation();
      }
    }

    // Update gear rotations
    let anyPowered = false;
    if (!isPaused) {
      gearNodes.forEach((n) => {
        if (n.powered) {
          n.angle += n.dir * n.speed * dt * 1.35 * pendulumFactor;
          anyPowered = true;
        }
      });
    }
    if (anyPowered && !levelSolved) {
      sound.playTick();
    }
    if (levelSolved && cuckooPop < 1) {
      cuckooPop = Math.min(1, cuckooPop + dt * 2.5);
      solenoidPlungerAnim = Math.min(1, solenoidPlungerAnim + dt * 5.0);
    } else if (!levelSolved) {
      solenoidPlungerAnim = 0;
    }

    // Clear & draw attic workbench
    ctx.clearRect(0, 0, view.width, view.height);
    drawAtticBackground(now);

    // Wooden clockmaker's board
    const lvl = LEVELS[currentLevelIdx];
    const boardW = lvl.cols * view.scale;
    const boardH = lvl.rows * view.scale;
    ctx.save();
    ctx.fillStyle = "#2d1f16";
    ctx.strokeStyle = "#6c4c33";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(view.offsetX - 10, view.offsetY - 10, boardW + 20, boardH + 20, 14);
    ctx.fill();
    ctx.stroke();

    // Subtle wood plank lines
    ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
    ctx.lineWidth = 1;
    for (let r = 1; r < lvl.rows; r++) {
      const py = view.offsetY + r * view.scale;
      ctx.beginPath();
      ctx.moveTo(view.offsetX - 8, py);
      ctx.lineTo(view.offsetX + boardW + 8, py);
      ctx.stroke();
    }
    ctx.restore();

    // Draw empty pegs
    lvl.pegs.forEach((p, idx) => {
      const pos = gridToScreen(p.x, p.y);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, Math.max(6, view.scale * 0.11), 0, Math.PI * 2);
      ctx.fillStyle = "#1a120c";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = idx === activePegCursor ? "#f2cf78" : "#b88a3c";
      ctx.stroke();

      if (idx === activePegCursor) {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, Math.max(11, view.scale * 0.19), 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(242, 207, 120, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });

    // Draw interconnected mechanical conduits & magnetic plunger pin-locks
    const driveNode = gearNodes[0];
    const anyPlacedPowered = gearNodes.some((n) => n.kind === "placed" && n.powered) || manualSolenoidActive;
    const syncPhase = now * 0.0022 * pendulumFactor;
    const isBeatWindow = Math.abs(Math.sin(syncPhase)) < 0.25;
    const rhythmicPulse = 0.5 + 0.5 * Math.sin(syncPhase * 2);
    const solenoidSwing = Math.sin(syncPhase) * 0.28;

    let jammedCounter = 0;
    gearNodes.forEach((n) => {
      if (n.kind === "jammed" && driveNode) {
        const seqNum = jammedCounter + 1;
        const isNextInSeq = jammedCounter === sequenceStep;
        jammedCounter++;
        const p1 = gridToScreen(driveNode.x, driveNode.y);
        const p2 = gridToScreen(n.x, n.y);
        const unlocked = Boolean(n.pinUnlocked);

        // Interconnected copper conduit with rhythmic pulse
        ctx.save();
        ctx.strokeStyle = unlocked
          ? `rgba(242, 207, 120, ${0.45 + rhythmicPulse * 0.55})`
          : `rgba(92, 66, 44, ${0.55 + rhythmicPulse * 0.25})`;
        ctx.lineWidth = unlocked ? 2.5 + rhythmicPulse * 1.5 : 2;
        ctx.setLineDash([6, 4]);
        ctx.lineDashOffset = -(now * 0.015 * pendulumFactor);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();

        // Magnetic plunger & pin lock housing beside the node
        const px = p2.x + n.radius * view.scale + 10;
        const py = p2.y;
        ctx.save();
        ctx.fillStyle = "#8c4b23";
        ctx.strokeStyle = unlocked ? `rgba(242, 207, 120, ${0.5 + rhythmicPulse * 0.5})` : "#d4a84f";
        ctx.lineWidth = 1.5;
        ctx.fillRect(px - 6, py - 10, 14, 20);
        ctx.strokeRect(px - 6, py - 10, 14, 20);
        // Sliding pin lock (retracts when unlocked)
        const pinOffset = unlocked ? 8 : -6;
        ctx.fillStyle = unlocked ? "#5db87a" : "#d9534f";
        ctx.fillRect(px + pinOffset - 4, py - 3, 10, 6);

        // Moving solenoid pendulum bob
        ctx.translate(px + 1, py + 10);
        ctx.rotate(solenoidSwing);
        ctx.strokeStyle = "#b88a3c";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 16);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 17, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = unlocked ? "#f2cf78" : "#d4a84f";
        ctx.fill();
        ctx.restore();

        // Timing & activation indicator above solenoid
        ctx.save();
        ctx.font = "bold 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        const badgeY = py - 18;
        ctx.fillStyle = isBeatWindow ? "#5db87a" : "rgba(244, 234, 213, 0.45)";
        ctx.beginPath();
        ctx.arc(px + 1, badgeY - 10, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = unlocked ? "#5db87a" : (isNextInSeq ? "#f2cf78" : "#e07a38");
        const statusText = unlocked ? `#${seqNum} ACTIVE` : (isNextInSeq && isBeatWindow ? `#${seqNum} SYNC!` : `#${seqNum} LOCKED`);
        ctx.fillText(statusText, px + 1, badgeY);

        // Visual tutorial indicators on Level 1
        if (currentLevelIdx === 0 && isNextInSeq && !unlocked) {
          ctx.strokeStyle = isBeatWindow ? "rgba(93, 184, 122, 0.85)" : "rgba(242, 207, 120, 0.45)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px + 1, py, 16 + rhythmicPulse * 6, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = "#f4ead5";
          ctx.font = "600 10px system-ui, sans-serif";
          const tutText = sequenceStep === 0
            ? "Click or press E on SYNC!"
            : "Chain on beat for Combo 2x!";
          ctx.fillText(tutText, px + 1, py + 38);
        }
        ctx.restore();
      }
    });

    // Draw gears
    gearNodes.forEach((n) => {
      const pos = gridToScreen(n.x, n.y);
      const rPx = n.radius * view.scale;
      const spec = GEAR_SPECS[n.size];
      drawGear(pos.x, pos.y, rPx, n.teeth, n.angle, spec.color, {
        jammed: n.kind === "jammed",
        isDrive: n.kind === "drive",
        isTarget: n.kind === "target"
      });

      if (n.kind === "drive") {
        drawDirectionBadge(pos.x, pos.y - rPx - 16, n.dir, "Mainspring");
      } else if (n.kind === "target") {
        drawDirectionBadge(pos.x, pos.y - rPx - 16, n.requiredDir, "Cuckoo");
        // Chime Solenoid coil & plunger next to target
        const solX = pos.x + rPx + 14;
        const solY = pos.y;
        ctx.save();
        ctx.fillStyle = "#9e5324";
        ctx.strokeStyle = levelSolved ? "#f2cf78" : "#6c4c33";
        ctx.lineWidth = 1.5;
        ctx.fillRect(solX, solY - 12, 16, 24);
        ctx.strokeRect(solX, solY - 12, 16, 24);
        // Plunger striker
        const strike = Math.sin(solenoidPlungerAnim * Math.PI) * 7;
        ctx.fillStyle = "#d4a84f";
        ctx.fillRect(solX - 6 - strike, solY - 3, 10, 6);
        ctx.restore();

        if (cuckooPop > 0) {
          ctx.save();
          ctx.font = `${Math.round(22 * cuckooPop)}px serif`;
          ctx.textAlign = "center";
          ctx.fillText("🐦", pos.x, pos.y - rPx - 34 * cuckooPop);
          ctx.restore();
        }
      }
    });

    // Draw moving unsynchronized cuckoo weights
    (lvl.weights || []).forEach((wt) => {
      const wy = wt.currentY !== undefined
        ? wt.currentY
        : wt.yMin + (wt.yMax - wt.yMin) * (0.5 + 0.5 * Math.sin(now * 0.001 * wt.speed + wt.phase));
      const topPos = gridToScreen(wt.x, 0.2);
      const wtPos = gridToScreen(wt.x, wy);
      ctx.save();
      // Brass chain
      ctx.strokeStyle = "#8c6723";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(topPos.x, topPos.y);
      ctx.lineTo(wtPos.x, wtPos.y);
      ctx.stroke();
      ctx.setLineDash([]);
      // Pine-cone / brass cuckoo weight
      ctx.fillStyle = "#5c3a1e";
      ctx.strokeStyle = "#e07a38";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(wtPos.x - 10, wtPos.y - 16, 20, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f4ead5";
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("WT", wtPos.x, wtPos.y + 3);
      ctx.restore();
    });

    // Draw dragged gear preview
    if (dragging) {
      const spec = GEAR_SPECS[dragging.size];
      ctx.save();
      ctx.globalAlpha = 0.85;
      drawGear(dragging.screenX, dragging.screenY, spec.radius * view.scale, spec.teeth, now * 0.002, spec.color);
      ctx.restore();
    }

    // Floating attic dust motes
    dustMotes.forEach((m) => {
      m.x = (m.x + m.vx + 1) % 1;
      m.y = (m.y + m.vy + 1) % 1;
      ctx.beginPath();
      ctx.arc(m.x * view.width, m.y * view.height, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 224, 178, ${m.alpha})`;
      ctx.fill();
    });

    requestAnimationFrame(frame);
  }

  // =========================================================================
  // UI Controls
  // =========================================================================
  const mainMenu = document.getElementById("main-menu");
  const instructionsBox = document.getElementById("instructions-box");

  document.getElementById("btn-start").addEventListener("click", () => {
    sound.init();
    sound.playClack(280);
    mainMenu.classList.add("hidden");
  });

  document.getElementById("btn-instructions").addEventListener("click", () => {
    sound.init();
    sound.playClack(220);
    instructionsBox.classList.toggle("hidden");
  });

  document.getElementById("btn-menu-restart").addEventListener("click", () => {
    sound.init();
    sound.playClack(200);
    loadLevel(0);
    mainMenu.classList.add("hidden");
  });

  const pendulumChoiceEl = document.getElementById("pendulum-choice");
  pendulumChoiceEl.addEventListener("change", (e) => {
    pendulumFactor = parseFloat(e.target.value) || 1.0;
    sound.init();
    sound.playClack(240);
  });

  const pauseOverlay = document.getElementById("pause-overlay");
  const pauseBtn = document.getElementById("btn-pause");

  function setPaused(paused) {
    isPaused = paused;
    if (pauseOverlay) pauseOverlay.classList.toggle("hidden", !paused);
    if (pauseBtn) pauseBtn.textContent = paused ? "Resume" : "Pause";
  }

  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => setPaused(!isPaused));
  }
  const resumeBtn = document.getElementById("btn-resume");
  if (resumeBtn) {
    resumeBtn.addEventListener("click", () => setPaused(false));
  }
  const pauseRestartBtn = document.getElementById("btn-pause-restart");
  if (pauseRestartBtn) {
    pauseRestartBtn.addEventListener("click", () => {
      setPaused(false);
      loadLevel(currentLevelIdx);
    });
  }

  const gameoverRestartBtn = document.getElementById("btn-gameover-restart");
  if (gameoverRestartBtn) {
    gameoverRestartBtn.addEventListener("click", () => {
      setPaused(false);
      loadLevel(currentLevelIdx);
    });
  }

  document.getElementById("btn-reset").addEventListener("click", () => {
    setPaused(false);
    loadLevel(currentLevelIdx);
  });
  document.getElementById("btn-prev").addEventListener("click", () => loadLevel(currentLevelIdx - 1));
  document.getElementById("btn-next").addEventListener("click", () => loadLevel(currentLevelIdx + 1));
  document.getElementById("btn-replay").addEventListener("click", () => loadLevel(currentLevelIdx));
  document.getElementById("btn-continue").addEventListener("click", () => loadLevel(currentLevelIdx + 1));

  const soundBtn = document.getElementById("btn-sound");
  soundBtn.addEventListener("click", () => {
    sound.muted = !sound.muted;
    soundBtn.textContent = sound.muted ? "🔇" : "🔊";
  });

  window.addEventListener("keydown", (e) => {
    if (mainMenu && !mainMenu.classList.contains("hidden")) return;
    const lvl = LEVELS[currentLevelIdx];
    const pegCount = lvl.pegs.length;

    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D" || e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      activePegCursor = (activePegCursor + 1) % pegCount;
      sound.playClack(180);
    } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A" || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      activePegCursor = (activePegCursor - 1 + pegCount) % pegCount;
      sound.playClack(180);
    } else if (e.key === "1") {
      selectedTraySize = "S";
      renderTray();
    } else if (e.key === "2") {
      selectedTraySize = "M";
      renderTray();
    } else if (e.key === "3") {
      selectedTraySize = "L";
      renderTray();
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (levelSolved) return;
      const existing = placedGears.find((pg) => pg.pegIdx === activePegCursor);
      if (existing) {
        placeOrSwapGear(activePegCursor, null);
      } else if (selectedTraySize && trayCounts[selectedTraySize] > 0) {
        placeOrSwapGear(activePegCursor, selectedTraySize);
      }
    } else if (e.key === "e" || e.key === "E") {
      sound.init();
      const jammedNodes = gearNodes.filter((n) => n.kind === "jammed");
      if (sequenceStep < jammedNodes.length) {
        const syncPhase = performance.now() * 0.0022 * pendulumFactor;
        const onBeat = Math.abs(Math.sin(syncPhase)) < 0.25;
        jammedNodes[sequenceStep].pinUnlocked = true;
        sequenceStep++;
        if (onBeat) {
          comboCount++;
          score += 100 * comboCount;
          timeRemaining += 5;
          updateTimerBadge();
          sound.playCombo(comboCount);
        } else {
          comboCount = 0;
          score += 25;
          sound.playClack(260);
        }
        updateComboBadge();
        recomputeSimulation();
      }
    } else if (e.key === "r" || e.key === "R") {
      setPaused(false);
      loadLevel(currentLevelIdx);
    } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
      setPaused(!isPaused);
    }
  });

  window.addEventListener("resize", resizeCanvas);

  // Start!
  loadLevel(0);
  requestAnimationFrame(frame);
})();
