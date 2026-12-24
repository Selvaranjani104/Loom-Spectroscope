(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const mainMenu = document.getElementById("main-menu");
  const levelsModal = document.getElementById("levels-modal");
  const instructionsModal = document.getElementById("instructions-modal");

  const playBtn = document.getElementById("play-btn");
  const levelsBtn = document.getElementById("levels-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const levelsBackBtn = document.getElementById("levels-back-btn");
  const levelsPlayBtn = document.getElementById("levels-play-btn");
  const instructionsBackBtn = document.getElementById("instructions-back-btn");
  const menuBtn = document.getElementById("menu-btn");

  const levelLabelEl = document.getElementById("level-label");
  const scoreValEl = document.getElementById("score-val");
  const lockCountEl = document.getElementById("lock-count");
  const shardCountEl = document.getElementById("shard-count");
  const lensLabelEl = document.getElementById("lens-label");
  const progressFillEl = document.getElementById("hud-progress-fill");
  const feedbackToastEl = document.getElementById("feedback-toast");
  const hudHelpBtn = document.getElementById("hud-help-btn");
  const lensButtons = Array.from(document.querySelectorAll(".lens-btn"));
  const levelCards = Array.from(document.querySelectorAll(".level-card"));
  const beamAngleInput = document.getElementById("beam-angle");
  const beamSpreadInput = document.getElementById("beam-spread");
  const angleValEl = document.getElementById("angle-val");
  const spreadValEl = document.getElementById("spread-val");

  const WORLD_WIDTH = 960;
  const WORLD_HEIGHT = 540;

  const LENSES = {
    violet: { name: "Violet", color: "#c58cff", glow: "rgba(197, 140, 255, 0.36)" },
    cyan: { name: "Cyan", color: "#5ce6ff", glow: "rgba(92, 230, 255, 0.36)" },
    amber: { name: "Amber", color: "#ffbe5c", glow: "rgba(255, 190, 92, 0.36)" },
  };

  const LEVELS = [
    {
      name: "Sunlit Atrium",
      shards: [
        { x: 165, y: 185, lens: "violet" },
        { x: 795, y: 195, lens: "cyan" },
        { x: 210, y: 420, lens: "amber" },
        { x: 760, y: 410, lens: "violet" },
        { x: 480, y: 155, lens: "amber" },
        { x: 480, y: 445, lens: "cyan" },
      ],
    },
    {
      name: "Indigo Dye Gallery",
      shards: [
        { x: 130, y: 240, lens: "cyan" },
        { x: 260, y: 165, lens: "amber" },
        { x: 350, y: 445, lens: "violet" },
        { x: 610, y: 445, lens: "cyan" },
        { x: 700, y: 165, lens: "violet" },
        { x: 830, y: 250, lens: "amber" },
        { x: 480, y: 215, lens: "cyan" },
      ],
    },
    {
      name: "Prism Spire",
      shards: [
        { x: 120, y: 190, lens: "violet" },
        { x: 120, y: 420, lens: "cyan" },
        { x: 310, y: 145, lens: "amber" },
        { x: 650, y: 145, lens: "cyan" },
        { x: 840, y: 190, lens: "amber" },
        { x: 840, y: 420, lens: "violet" },
        { x: 380, y: 465, lens: "amber" },
        { x: 580, y: 465, lens: "violet" },
      ],
    },
  ];

  const motes = Array.from({ length: 34 }, () => ({
    x: Math.random() * WORLD_WIDTH,
    y: Math.random() * WORLD_HEIGHT,
    r: 1.4 + Math.random() * 2.4,
    speedY: 8 + Math.random() * 14,
    drift: Math.random() * Math.PI * 2,
    color: ["#ffe49e", "#8ef2ff", "#ff9ea9", "#d4a6ff"][Math.floor(Math.random() * 4)],
  }));

  const state = {
    screen: "menu", // menu | levels | instructions | playing
    selectedLevel: 0,
    score: 0,
    toastTimer: 0,
    won: false,
    time: 0,
    activeLens: "cyan",
    keys: new Set(),
    player: {
      x: WORLD_WIDTH / 2,
      y: 345,
      vx: 0,
      vy: 0,
      radius: 16,
      maxSpeed: 235,
      accel: 1650,
      friction: 11,
      facingX: 0,
      facingY: 1,
      walkCycle: 0,
      moving: false,
    },
    pulses: [],
    particles: [],
    shards: [],
    spectro: {
      nodeA: { x: 245, y: 232 }, // Shuttle emitter node
      nodeB: { x: 715, y: 256 }, // Weft prism node
      angleDeg: 0,
      spread: 0.55,
    },
    bumpers: [],
    selectedBumper: -1,
    draggingBumper: false,
    tangles: [],
    locks: [],
    lightPaths: [],
  };

  function showScreen(screenName) {
    state.screen = screenName;
    mainMenu.classList.toggle("hidden", screenName !== "menu");
    levelsModal.classList.toggle("hidden", screenName !== "levels");
    instructionsModal.classList.toggle("hidden", screenName !== "instructions");
  }

  function loadLevel(index) {
    state.selectedLevel = index;
    const level = LEVELS[index];
    state.won = false;
    state.player.x = WORLD_WIDTH / 2;
    state.player.y = 345;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.moving = false;
    state.pulses = [];
    state.particles = [];
    state.shards = level.shards.map((s) => ({
      ...s,
      revealed: 0,
      collected: false,
    }));

    // Multiple interactive angled bumper walls per level (click/drag to rotate)
    const bumperSets = [
      [
        makeBumper(250, 392, 54, 0.72),
        makeBumper(480, 452, 60, -0.32),
        makeBumper(150, 260, 50, 0.76),
        makeBumper(610, 415, 48, 0.48),
      ],
      [
        makeBumper(225, 410, 52, 0.65),
        makeBumper(380, 462, 56, -0.28),
        makeBumper(565, 450, 54, 0.35),
        makeBumper(140, 250, 48, 0.82),
        makeBumper(310, 195, 46, -0.45),
        makeBumper(645, 360, 46, 0.58),
      ],
      [
        makeBumper(210, 420, 50, 0.70),
        makeBumper(360, 465, 52, -0.34),
        makeBumper(520, 455, 52, 0.28),
        makeBumper(135, 240, 46, 0.85),
        makeBumper(325, 190, 46, -0.50),
        makeBumper(660, 345, 46, 0.62),
      ],
    ];
    state.bumpers = bumperSets[index] || bumperSets[0];
    state.selectedBumper = -1;
    state.draggingBumper = false;

    // Tangled warp thread obstacles (disabled in Level 1; moving in Level 2 & 3)
    const tangleSets = [
      [],
      [
        makeTangle(375, 225, 445, 270, 0, 28, 1.4, 0),
        makeTangle(530, 365, 595, 420, 26, 0, 1.8, 1.6),
        makeTangle(245, 295, 315, 335, 0, 22, 1.2, 3.1),
      ],
      [
        makeTangle(355, 365, 425, 420, 34, -14, 2.0, 0.4),
        makeTangle(495, 220, 560, 275, -24, 22, 1.7, 1.9),
        makeTangle(610, 315, 660, 370, 0, 30, 2.2, 3.5),
      ],
    ];
    state.tangles = tangleSets[index] || [];

    // Elemental locks with unique absorption lines per level
    const lockSets = [
      [
        { x: 350, y: 280, radius: 20, lens: "cyan", charge: 0, unlocked: false, blocked: 0, flash: 0 },
        { x: 520, y: 315, radius: 20, lens: "amber", charge: 0, unlocked: false, blocked: 0, flash: 0 },
      ],
      [
        { x: 315, y: 265, radius: 20, lens: "violet", charge: 0, unlocked: false, blocked: 0, flash: 0 },
        { x: 470, y: 330, radius: 20, lens: "cyan", charge: 0, unlocked: false, blocked: 0, flash: 0 },
        { x: 605, y: 290, radius: 20, lens: "amber", charge: 0, unlocked: false, blocked: 0, flash: 0 },
        { x: 220, y: 350, radius: 20, lens: "cyan", charge: 0, unlocked: false, blocked: 0, flash: 0 },
      ],
      [
        { x: 290, y: 315, radius: 20, lens: "violet", charge: 0, unlocked: false, blocked: 0, flash: 0 },
        { x: 445, y: 260, radius: 20, lens: "cyan", charge: 0, unlocked: false, blocked: 0, flash: 0 },
        { x: 575, y: 345, radius: 20, lens: "amber", charge: 0, unlocked: false, blocked: 0, flash: 0 },
      ],
    ];
    state.locks = lockSets[index] || lockSets[0];
    state.lightPaths = [];

    levelCards.forEach((card, i) => {
      card.classList.toggle("selected", i === index);
    });
    updateHud();
  }

  function startGame() {
    loadLevel(state.selectedLevel);
    showScreen("playing");
    emitPulse();
  }

  function setLens(lensKey) {
    if (!LENSES[lensKey]) return;
    state.activeLens = lensKey;
    lensButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lens === lensKey);
    });
    updateHud();
  }

  let toastTimeout = null;
  function showFeedback(message, type = "success") {
    if (!feedbackToastEl) return;
    feedbackToastEl.textContent = message;
    feedbackToastEl.className = `feedback-toast show ${type}`;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      feedbackToastEl.classList.remove("show");
    }, 1700);
  }

  function updateHud() {
    const level = LEVELS[state.selectedLevel];
    const collected = state.shards.filter((s) => s.collected).length;
    const matched = state.locks.filter((l) => l.unlocked).length;
    const totalGoals = state.shards.length + state.locks.length;
    const pct = totalGoals > 0 ? Math.round(((collected + matched) / totalGoals) * 100) : 0;

    levelLabelEl.textContent = level.name;
    if (scoreValEl) scoreValEl.textContent = state.score;
    if (lockCountEl) lockCountEl.textContent = `${matched} / ${state.locks.length}`;
    shardCountEl.textContent = `${collected} / ${state.shards.length}`;
    if (progressFillEl) progressFillEl.style.width = `${pct}%`;
    lensLabelEl.textContent = LENSES[state.activeLens].name;
    lensLabelEl.style.color = LENSES[state.activeLens].color;
  }

  function emitPulse(x = state.player.x, y = state.player.y) {
    state.pulses.push({
      x,
      y,
      radius: 10,
      maxRadius: 240,
      speed: 295,
      lens: state.activeLens,
    });
  }

  function spawnSparkles(x, y, color, count = 16) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 45 + Math.random() * 115;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WORLD_WIDTH * dpr;
    canvas.height = WORLD_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function update(dt) {
    state.time += dt;

    // Animate ambient drifting motes on all screens
    for (const m of motes) {
      m.y -= m.speedY * dt;
      m.x += Math.sin(state.time * 1.1 + m.drift) * 10 * dt;
      if (m.y < -10) {
        m.y = WORLD_HEIGHT + 10;
        m.x = Math.random() * WORLD_WIDTH;
      }
    }

    if (state.screen !== "playing") return;

    let dx = 0;
    let dy = 0;
    if (state.keys.has("KeyW") || state.keys.has("ArrowUp")) dy -= 1;
    if (state.keys.has("KeyS") || state.keys.has("ArrowDown")) dy += 1;
    if (state.keys.has("KeyA") || state.keys.has("ArrowLeft")) dx -= 1;
    if (state.keys.has("KeyD") || state.keys.has("ArrowRight")) dx += 1;

    const p = state.player;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      p.facingX = dx;
      p.facingY = dy;
      p.vx += dx * p.accel * dt;
      p.vy += dy * p.accel * dt;
      p.moving = true;
    } else {
      const damping = Math.exp(-p.friction * dt);
      p.vx *= damping;
      p.vy *= damping;
      p.moving = Math.hypot(p.vx, p.vy) > 12;
    }

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > p.maxSpeed) {
      p.vx = (p.vx / speed) * p.maxSpeed;
      p.vy = (p.vy / speed) * p.maxSpeed;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.moving) {
      p.walkCycle += dt * (8 + (speed / p.maxSpeed) * 5);
    }

    // Clamp player strictly within the playable workshop area
    const minX = 36;
    const maxX = WORLD_WIDTH - 36;
    const minY = 150;
    const maxY = WORLD_HEIGHT - 28;
    if (p.x < minX) {
      p.x = minX;
      p.vx = 0;
    } else if (p.x > maxX) {
      p.x = maxX;
      p.vx = 0;
    }
    if (p.y < minY) {
      p.y = minY;
      p.vy = 0;
    } else if (p.y > maxY) {
      p.y = maxY;
      p.vy = 0;
    }

    // Update spectroscope light angle with Q / E keys
    if (state.keys.has("KeyQ")) {
      state.spectro.angleDeg = Math.max(-35, state.spectro.angleDeg - 48 * dt);
      beamAngleInput.value = Math.round(state.spectro.angleDeg);
      angleValEl.textContent = `${Math.round(state.spectro.angleDeg)}°`;
    }
    if (state.keys.has("KeyE")) {
      state.spectro.angleDeg = Math.min(35, state.spectro.angleDeg + 48 * dt);
      beamAngleInput.value = Math.round(state.spectro.angleDeg);
      angleValEl.textContent = `${Math.round(state.spectro.angleDeg)}°`;
    }

    // Check if dispersed spectroscope bands reveal matching shards
    // and trace light reflections against angled bumper walls & elemental locks
    computeLightReflections(dt);

    // Update spectroscope pulses
    for (let i = state.pulses.length - 1; i >= 0; i -= 1) {
      const pulse = state.pulses[i];
      pulse.radius += pulse.speed * dt;

      for (const shard of state.shards) {
        if (shard.collected || shard.lens !== pulse.lens) continue;
        const dist = Math.hypot(shard.x - pulse.x, shard.y - pulse.y);
        if (Math.abs(dist - pulse.radius) < 30) {
          shard.revealed = 1;
        }
      }

      if (pulse.radius >= pulse.maxRadius) {
        state.pulses.splice(i, 1);
      }
    }

    for (const shard of state.shards) {
      if (shard.collected) continue;
      if (shard.revealed > 0) {
        shard.revealed = Math.max(0.2, shard.revealed - dt * 0.14);
      }

      const dist = Math.hypot(state.player.x - shard.x, state.player.y - shard.y);
      if (dist < state.player.radius + 17 && shard.revealed > 0.15) {
        shard.collected = true;
        state.score += 100;
        spawnSparkles(shard.x, shard.y, LENSES[shard.lens].color, 18);
        showFeedback(`Shard collected! +100`, "success");
        updateHud();
        if (state.shards.every((s) => s.collected)) {
          state.score += 500;
          state.won = true;
          updateHud();
          showFeedback("Tapestry Restored! +500", "success");
        }
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
      }
    }
  }

  function drawWeavingLoft() {
    // 1. Wooden plank walls (upper workshop wall)
    const wall = ctx.createLinearGradient(0, 0, 0, 310);
    wall.addColorStop(0, "#3b231d");
    wall.addColorStop(0.55, "#593529");
    wall.addColorStop(1, "#472820");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, WORLD_WIDTH, 310);

    // Vertical wooden wall boards & subtle wood grain
    for (let x = 0; x < WORLD_WIDTH; x += 44) {
      ctx.strokeStyle = "rgba(25, 12, 10, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 300);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 206, 150, 0.05)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 14, 0);
      ctx.lineTo(x + 12, 300);
      ctx.moveTo(x + 28, 0);
      ctx.lineTo(x + 30, 300);
      ctx.stroke();
    }

    // 2. Arched stained-glass workshop window (center)
    const wx = WORLD_WIDTH / 2;
    const wy = 185;
    ctx.save();
    ctx.fillStyle = "#281512";
    ctx.beginPath();
    ctx.arc(wx, wy, 104, Math.PI, 0);
    ctx.lineTo(wx + 104, 296);
    ctx.lineTo(wx - 104, 296);
    ctx.closePath();
    ctx.fill();

    const glass = ctx.createRadialGradient(wx, wy - 12, 12, wx, wy + 22, 118);
    glass.addColorStop(0, "#fff5c2");
    glass.addColorStop(0.45, "#ffcb77");
    glass.addColorStop(0.78, "#7ce2ff");
    glass.addColorStop(1, "#9a6ef0");
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(wx, wy, 92, Math.PI, 0);
    ctx.lineTo(wx + 92, 290);
    ctx.lineTo(wx - 92, 290);
    ctx.closePath();
    ctx.fill();

    // Window mullions
    ctx.strokeStyle = "#331b16";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx, 93);
    ctx.lineTo(wx, 290);
    ctx.moveTo(wx - 92, 192);
    ctx.lineTo(wx + 92, 192);
    ctx.stroke();
    ctx.restore();

    // 3. Wooden workshop floor
    const floor = ctx.createLinearGradient(0, 300, 0, WORLD_HEIGHT);
    floor.addColorStop(0, "#633b2b");
    floor.addColorStop(0.45, "#4a2a21");
    floor.addColorStop(1, "#2a1617");
    ctx.fillStyle = floor;
    ctx.fillRect(0, 300, WORLD_WIDTH, WORLD_HEIGHT - 300);

    // Floor plank seams
    ctx.strokeStyle = "rgba(255, 214, 160, 0.08)";
    ctx.lineWidth = 1.5;
    for (let y = 334; y < WORLD_HEIGHT; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_WIDTH, y);
      ctx.stroke();
    }

    // 4. Embroidered woven runner rug with golden fringe
    ctx.save();
    ctx.fillStyle = "#6c2c5d";
    ctx.beginPath();
    ctx.moveTo(315, 300);
    ctx.lineTo(645, 300);
    ctx.lineTo(735, WORLD_HEIGHT);
    ctx.lineTo(225, WORLD_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#f6c453";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(340, 300);
    ctx.lineTo(265, WORLD_HEIGHT);
    ctx.moveTo(620, 300);
    ctx.lineTo(695, WORLD_HEIGHT);
    ctx.stroke();

    // Decorative rug diamonds
    for (let i = 0; i < 4; i += 1) {
      const ry = 338 + i * 54;
      const rw = 20 + i * 4;
      ctx.strokeStyle = i % 2 === 0 ? "#8ef2ff" : "#ff9ea9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx, ry - 14);
      ctx.lineTo(wx + rw, ry);
      ctx.lineTo(wx, ry + 14);
      ctx.lineTo(wx - rw, ry);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    // 5. Left & right hanging tapestries
    drawTapestry(58, 70, 88, 172, "#e56a7c", "#ffd166", "#5ce6ff");
    drawTapestry(814, 70, 88, 172, "#53a8ff", "#c58cff", "#ffe08a");

    // 6. Wall-mounted colourful thread spool rack (left of window)
    drawSpoolRack(182, 86);

    // 7. Decorative wall shelf with colourful dye jars (right of window)
    drawDyeShelf(640, 148);

    // 8. Timber rafters, baseboard, and side support beams
    ctx.fillStyle = "#2b1614";
    ctx.fillRect(0, 0, WORLD_WIDTH, 28);
    ctx.fillRect(0, 0, 26, WORLD_HEIGHT);
    ctx.fillRect(WORLD_WIDTH - 26, 0, 26, WORLD_HEIGHT);
    ctx.fillRect(0, 294, WORLD_WIDTH, 12);

    // 9. Draped colourful yarn skeins across the rafters
    drawHangingThreads();

    // 10. Two wooden weaving machines
    drawGiantLoom(168, 165);
    drawTableLoom(650, 240);

    // 11. Decorative objects: wicker yarn basket & rolled tapestries
    drawYarnBasket(118, 314);
    drawRolledTapestries(818, 306);

    // 12. Hanging brass lanterns casting warm fantasy glow
    drawLantern(332, 30);
    drawLantern(628, 30);

    // 13. Diagonal golden sunbeams from the stained-glass window
    ctx.save();
    const beam = ctx.createLinearGradient(wx, 130, wx + 120, WORLD_HEIGHT);
    beam.addColorStop(0, "rgba(255, 232, 158, 0.24)");
    beam.addColorStop(1, "rgba(255, 232, 158, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(wx - 85, 135);
    ctx.lineTo(wx + 85, 135);
    ctx.lineTo(wx + 270, WORLD_HEIGHT);
    ctx.lineTo(wx - 220, WORLD_HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 14. Floating spectral dust motes
    for (const m of motes) {
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(state.time * 2.4 + m.drift) * 0.35;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSpoolRack(x, y) {
    const colors = ["#ff7b8a", "#ffd166", "#4fe0a7", "#5ce6ff", "#c58cff", "#ff9e5e"];
    ctx.fillStyle = "#331a15";
    ctx.fillRect(x, y, 136, 54);
    ctx.strokeStyle = "#d99f5e";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 136, 54);

    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        const sx = x + 12 + col * 24;
        const sy = y + 8 + row * 24;
        ctx.fillStyle = colors[(row * 5 + col) % colors.length];
        ctx.fillRect(sx, sy, 14, 15);
        ctx.fillStyle = "#d99f5e";
        ctx.fillRect(sx - 2, sy, 18, 3);
        ctx.fillRect(sx - 2, sy + 13, 18, 3);
      }
    }
  }

  function drawDyeShelf(x, y) {
    ctx.fillStyle = "#331a15";
    ctx.fillRect(x, y, 128, 10);
    const jars = [
      { dx: 10, h: 32, color: "#ff7b8a" },
      { dx: 38, h: 40, color: "#5ce6ff" },
      { dx: 68, h: 28, color: "#ffd166" },
      { dx: 94, h: 36, color: "#c58cff" },
    ];
    for (const j of jars) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
      ctx.fillRect(x + j.dx, y - j.h, 19, j.h);
      ctx.fillStyle = j.color;
      ctx.fillRect(x + j.dx + 2, y - j.h + 10, 15, j.h - 12);
      ctx.fillStyle = "#d99f5e";
      ctx.fillRect(x + j.dx + 2, y - j.h - 4, 15, 5);
    }
  }

  function drawHangingThreads() {
    const colors = ["#ff7b8a", "#ffd166", "#4fe0a7", "#5ce6ff", "#c58cff"];
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) {
      const startX = 48 + i * 218;
      const sway = Math.sin(state.time * 1.4 + i) * 4;
      ctx.strokeStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(startX, 28);
      ctx.quadraticCurveTo(startX + 95, 76 + sway, startX + 190, 28);
      ctx.stroke();
    }
  }

  function drawTapestry(x, y, w, h, c1, c2, c3) {
    ctx.fillStyle = "#f6c453";
    ctx.fillRect(x - 8, y - 6, w + 16, 7);

    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, c1);
    g.addColorStop(0.55, c2);
    g.addColorStop(1, c3);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - 22);
    ctx.lineTo(x + w / 2, y + h);
    ctx.lineTo(x, y + h - 22);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 34);
    ctx.lineTo(x + w - 20, y + 76);
    ctx.lineTo(x + w / 2, y + 118);
    ctx.lineTo(x + 20, y + 76);
    ctx.closePath();
    ctx.stroke();
  }

  function drawGiantLoom(x, y) {
    // Upright wooden loom frame
    ctx.fillStyle = "#4d2b24";
    ctx.fillRect(x, y, 12, 165);
    ctx.fillRect(x + 124, y, 12, 165);
    ctx.fillRect(x - 8, y, 152, 14);
    ctx.fillRect(x - 8, y + 126, 152, 14);
    // Foot treadles
    ctx.fillStyle = "#331b16";
    ctx.fillRect(x + 26, y + 152, 34, 8);
    ctx.fillRect(x + 76, y + 152, 34, 8);

    // Shimmering rainbow warp threads
    const threadColors = ["#ff7b8a", "#ffd166", "#4fe0a7", "#5ce6ff", "#c58cff"];
    for (let i = 0; i < 13; i += 1) {
      const tx = x + 18 + i * 9;
      ctx.strokeStyle = threadColors[i % threadColors.length];
      ctx.globalAlpha = 0.78 + Math.sin(state.time * 2 + i) * 0.2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, y + 14);
      ctx.lineTo(tx, y + 126);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Animated wooden shuttle sliding across the warp
    const shuttleX = x + 22 + ((Math.sin(state.time * 1.4) + 1) / 2) * 76;
    ctx.fillStyle = "#f6c453";
    ctx.fillRect(shuttleX, y + 78, 22, 7);
  }

  function drawTableLoom(x, y) {
    // Legs
    ctx.fillStyle = "#3a1e18";
    ctx.fillRect(x + 6, y + 26, 10, 62);
    ctx.fillRect(x + 114, y + 26, 10, 62);
    // Tabletop frame
    ctx.fillStyle = "#5c3428";
    ctx.fillRect(x, y + 16, 130, 14);
    // Woven cloth roller
    ctx.fillStyle = "#d99f5e";
    ctx.fillRect(x + 10, y + 4, 110, 12);
    // Colourful woven bands on the loom
    const bands = ["#5ce6ff", "#ff7b8a", "#ffd166", "#c58cff"];
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(x + 16 + i * 24, y + 16, 22, 14);
    }
  }

  function drawYarnBasket(x, y) {
    // Yarn balls peeking out
    const balls = [
      { dx: -12, dy: -10, color: "#ff7b8a" },
      { dx: 10, dy: -12, color: "#5ce6ff" },
      { dx: 0, dy: -18, color: "#ffd166" },
    ];
    for (const b of balls) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(x + b.dx, y + b.dy, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wicker basket body
    ctx.fillStyle = "#8a5a3c";
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 6);
    ctx.lineTo(x + 24, y - 6);
    ctx.lineTo(x + 18, y + 18);
    ctx.lineTo(x - 18, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#4d2e1e";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawRolledTapestries(x, y) {
    const rolls = [
      { dx: 0, h: 62, color: "#c58cff" },
      { dx: 18, h: 54, color: "#4fe0a7" },
      { dx: 36, h: 68, color: "#ff7b8a" },
    ];
    for (const r of rolls) {
      ctx.fillStyle = r.color;
      ctx.fillRect(x + r.dx, y - r.h, 14, r.h);
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.ellipse(x + r.dx + 7, y - r.h, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLantern(x, y) {
    const sway = Math.sin(state.time * 1.2 + x) * 3;
    ctx.strokeStyle = "#d99f5e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sway, y + 36);
    ctx.stroke();

    const lx = x + sway;
    const ly = y + 46;
    const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, 58);
    halo.addColorStop(0, "rgba(255, 224, 130, 0.52)");
    halo.addColorStop(1, "rgba(255, 224, 130, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffe89e";
    ctx.fillRect(lx - 7, ly - 9, 14, 18);
    ctx.strokeStyle = "#3a1e18";
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - 7, ly - 9, 14, 18);
  }

  function drawPulses() {
    for (const pulse of state.pulses) {
      const alpha = Math.max(0, 1 - pulse.radius / pulse.maxRadius);
      ctx.save();
      ctx.strokeStyle = LENSES[pulse.lens].color;
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShards() {
    for (const shard of state.shards) {
      if (shard.collected) continue;
      const lens = LENSES[shard.lens];
      const bob = Math.sin(state.time * 2.8 + shard.x) * 3;
      const alpha = Math.max(0.14, shard.revealed);

      ctx.save();
      ctx.translate(shard.x, shard.y + bob);
      ctx.globalAlpha = alpha;

      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
      glow.addColorStop(0, lens.color);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = lens.color;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawPlayer() {
    const lens = LENSES[state.activeLens];
    const p = state.player;
    const x = p.x;
    const y = p.y;

    const bob = p.moving
      ? Math.abs(Math.sin(p.walkCycle)) * -3.5
      : Math.sin(state.time * 3) * 1.6;
    const step = p.moving ? Math.sin(p.walkCycle) * 5 : 0;
    const faceDir = p.facingX < -0.15 ? -1 : p.facingX > 0.15 ? 1 : 0;

    // Lantern ambient glow
    const lanternX = x + (faceDir !== 0 ? faceDir * 17 : 15);
    const lanternY = y - 6 + bob * 0.7;
    const glow = ctx.createRadialGradient(lanternX, lanternY, 3, lanternX, lanternY, 84);
    glow.addColorStop(0, lens.glow);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 84, 0, Math.PI * 2);
    ctx.fill();

    // Ground shadow
    ctx.fillStyle = "rgba(18, 8, 22, 0.42)";
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y + bob);

    // Animated boots / feet
    ctx.fillStyle = "#2d1a1c";
    ctx.beginPath();
    ctx.ellipse(-5, 14 + step * 0.6, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(5, 14 - step * 0.6, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weaver's cloak / tunic with subtle sway
    const sway = p.moving ? Math.sin(p.walkCycle * 0.8) * 2.5 : Math.sin(state.time * 2) * 1;
    ctx.fillStyle = "#2f5d7c";
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(10, -4);
    ctx.lineTo(13 + sway, 13);
    ctx.lineTo(-13 + sway, 13);
    ctx.closePath();
    ctx.fill();

    // Gold trim along cloak hem
    ctx.strokeStyle = "#f6c453";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12 + sway, 12);
    ctx.lineTo(12 + sway, 12);
    ctx.stroke();

    // Scarf tinted with active spectroscope lens
    ctx.fillStyle = lens.color;
    ctx.fillRect(-10, -6, 20, 5);
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-8 + sway * 1.3, 6);
    ctx.lineTo(-2 + sway * 1.3, 5);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = "#ffd9b8";
    ctx.beginPath();
    ctx.arc(0, -14, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (unless facing straight up)
    if (p.facingY > -0.65) {
      const eyeShift = faceDir * 2.2;
      ctx.fillStyle = "#26162e";
      ctx.beginPath();
      ctx.arc(-3.2 + eyeShift, -14, 1.5, 0, Math.PI * 2);
      ctx.arc(3.2 + eyeShift, -14, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pointed fantasy weaver hood / hat
    ctx.fillStyle = "#5b3b8c";
    ctx.beginPath();
    ctx.moveTo(-12, -17);
    ctx.quadraticCurveTo(0, -34, 12, -17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f6c453";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -17);
    ctx.lineTo(12, -17);
    ctx.stroke();

    // Handheld spectroscope prism lantern
    const handX = faceDir !== 0 ? faceDir * 17 : 15;
    ctx.strokeStyle = "#d99f5e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(faceDir !== 0 ? faceDir * 8 : 8, 1);
    ctx.lineTo(handX, -6);
    ctx.stroke();

    ctx.fillStyle = lens.color;
    ctx.beginPath();
    ctx.moveTo(handX, -13);
    ctx.lineTo(handX + 5.5, -6);
    ctx.lineTo(handX, 1);
    ctx.lineTo(handX - 5.5, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fff7e8";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  function drawParticles() {
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWinBanner() {
    if (!state.won || state.screen !== "playing") return;
    const isLast = state.selectedLevel >= LEVELS.length - 1;
    const title = isLast
      ? "All Chambers Restored!"
      : `Level ${state.selectedLevel + 1} Completed!`;
    const sub = isLast
      ? "Press R to replay or Esc for Main Menu"
      : "Press N for Next Level · R to replay · Esc for Menu";

    ctx.save();
    ctx.fillStyle = "rgba(34, 21, 56, 0.88)";
    ctx.fillRect(0, WORLD_HEIGHT / 2 - 60, WORLD_WIDTH, 120);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe08a";
    ctx.font = "700 32px Georgia, serif";
    ctx.fillText(title, WORLD_WIDTH / 2, WORLD_HEIGHT / 2 - 8);
    ctx.fillStyle = "#e6d8f7";
    ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(sub, WORLD_WIDTH / 2, WORLD_HEIGHT / 2 + 26);
    ctx.restore();
  }

  function drawSpectroscope() {
    const { nodeA, nodeB, angleDeg, spread } = state.spectro;
    const winX = WORLD_WIDTH / 2;
    const winY = 185;

    ctx.save();
    ctx.globalCompositeOperation = "screen";

    // 1. Incoming golden daylight entering Node A (Shuttle Emitter)
    const entryGrad = ctx.createLinearGradient(winX, winY, nodeA.x, nodeA.y);
    entryGrad.addColorStop(0, "rgba(255, 245, 190, 0.72)");
    entryGrad.addColorStop(1, "rgba(255, 224, 130, 0.35)");
    ctx.strokeStyle = entryGrad;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(winX, winY);
    ctx.lineTo(nodeA.x, nodeA.y);
    ctx.stroke();

    // Animated light stream flowing from window into Node A
    ctx.strokeStyle = "rgba(255, 255, 230, 0.85)";
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 18]);
    ctx.lineDashOffset = -state.time * 75;
    ctx.beginPath();
    ctx.moveTo(winX, winY);
    ctx.lineTo(nodeA.x, nodeA.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Focused bridge beam traveling from Node A to Node B
    const bridgeGrad = ctx.createLinearGradient(nodeA.x, nodeA.y, nodeB.x, nodeB.y);
    bridgeGrad.addColorStop(0, "rgba(255, 248, 220, 0.82)");
    bridgeGrad.addColorStop(0.5, "rgba(180, 245, 255, 0.72)");
    bridgeGrad.addColorStop(1, "rgba(255, 240, 190, 0.85)");
    ctx.strokeStyle = bridgeGrad;
    ctx.lineWidth = 8 + Math.sin(state.time * 4) * 1.4;
    ctx.beginPath();
    ctx.moveTo(nodeA.x, nodeA.y);
    ctx.lineTo(nodeB.x, nodeB.y);
    ctx.stroke();

    // Traveling pulse streaks between Node A and Node B
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([16, 22]);
    ctx.lineDashOffset = -state.time * 110;
    ctx.beginPath();
    ctx.moveTo(nodeA.x, nodeA.y);
    ctx.lineTo(nodeB.x, nodeB.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Prism refraction flash where incoming white light splits inside Node B
    const splitGlow = ctx.createRadialGradient(nodeB.x, nodeB.y, 2, nodeB.x, nodeB.y, 40);
    splitGlow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    splitGlow.addColorStop(0.4, "rgba(180, 240, 255, 0.55)");
    splitGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = splitGlow;
    ctx.beginPath();
    ctx.arc(nodeB.x, nodeB.y, 40, 0, Math.PI * 2);
    ctx.fill();

    // 4. Five distinguishable dispersed light bands exiting Node B (Weft Prism)
    const baseAngle = Math.PI * 0.72 + (angleDeg * Math.PI) / 180;
    const spreadRad = 0.1 + spread * 0.36;
    const bands = [
      { label: "V", color: "rgba(197, 140, 255, 0.32)", core: "#e1c2ff", offset: -1.0 }, // Violet (410nm)
      { label: "C", color: "rgba(92, 230, 255, 0.32)", core: "#99f4ff", offset: -0.5 },  // Cyan (490nm)
      { label: "E", color: "rgba(79, 224, 167, 0.28)", core: "#96f7cf", offset: 0.0 },   // Emerald (540nm)
      { label: "A", color: "rgba(255, 190, 92, 0.32)", core: "#ffdc99", offset: 0.5 },   // Amber (590nm)
      { label: "R", color: "rgba(255, 123, 138, 0.30)", core: "#ffb3be", offset: 1.0 },  // Coral/Red (650nm)
    ];

    for (const band of bands) {
      const angle = baseAngle + band.offset * spreadRad;
      const length = 540;
      const halfCone = 0.036 + spread * 0.026;
      const endX = nodeB.x + Math.cos(angle) * length;
      const endY = nodeB.y + Math.sin(angle) * length;

      // Soft glowing dispersion cone
      const coneGrad = ctx.createLinearGradient(nodeB.x, nodeB.y, endX, endY);
      coneGrad.addColorStop(0, "rgba(255, 255, 255, 0.38)");
      coneGrad.addColorStop(0.14, band.color);
      coneGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(nodeB.x, nodeB.y);
      ctx.lineTo(
        nodeB.x + Math.cos(angle - halfCone) * length,
        nodeB.y + Math.sin(angle - halfCone) * length
      );
      ctx.lineTo(
        nodeB.x + Math.cos(angle + halfCone) * length,
        nodeB.y + Math.sin(angle + halfCone) * length
      );
      ctx.closePath();
      ctx.fill();

      // Crisp bright central wavelength ray
      ctx.strokeStyle = band.core;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(nodeB.x, nodeB.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Subtle traveling shimmer along each dispersed band
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([10, 26]);
      ctx.lineDashOffset = -state.time * 90;
      ctx.beginPath();
      ctx.moveTo(nodeB.x, nodeB.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small distinguishable band marker near the prism exit
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = band.core;
      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        band.label,
        nodeB.x + Math.cos(angle) * 92,
        nodeB.y + Math.sin(angle) * 92 + 3
      );
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // 4. Draw Node A (Shuttle Emitter) & Node B (Weft Prism)
    drawSpectroNode(nodeA.x, nodeA.y, "#ffe08a", "A");
    drawSpectroNode(nodeB.x, nodeB.y, "#8ef2ff", "B");
  }

  function drawSpectroNode(x, y, color, label) {
    ctx.save();
    ctx.translate(x, y);

    // Outer halo
    const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
    halo.addColorStop(0, color);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Brass ring
    ctx.fillStyle = "#3a1e18";
    ctx.strokeStyle = "#f6c453";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating prism crystal inside node
    ctx.save();
    ctx.rotate(state.time * 1.1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Node badge label
    ctx.fillStyle = "#fff7e8";
    ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, 0, 26);
    ctx.restore();
  }

  function raySegmentHit(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) return null;
    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > 1.5 && u >= 0 && u <= 1) {
      const nx = -sy;
      const ny = sx;
      const nlen = Math.hypot(nx, ny);
      return {
        t,
        x: ox + dx * t,
        y: oy + dy * t,
        nx: nx / nlen,
        ny: ny / nlen,
      };
    }
    return null;
  }

  function rayCircleHit(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    let disc = b * b - 4 * c;
    if (disc < 0) return null;
    disc = Math.sqrt(disc);
    const t = (-b - disc) / 2;
    if (t > 1.5) {
      return { t, x: ox + dx * t, y: oy + dy * t };
    }
    return null;
  }

  function computeLightReflections(dt) {
    const { nodeB, angleDeg, spread } = state.spectro;
    const baseAngle = Math.PI * 0.72 + (angleDeg * Math.PI) / 180;
    const spreadRad = 0.08 + spread * 0.34;

    const bands = [
      { lens: "violet", color: "#d9b3ff", angle: baseAngle - spreadRad },
      { lens: "cyan", color: "#8ef2ff", angle: baseAngle },
      { lens: "amber", color: "#ffd58a", angle: baseAngle + spreadRad },
    ];

    for (const lock of state.locks) {
      lock.blocked = Math.max(0, lock.blocked - dt * 2.5);
      lock.mismatch = Math.max(0, (lock.mismatch || 0) - dt * 2.2);
      lock.flash = Math.max(0, (lock.flash || 0) - dt * 0.9);
    }

    for (const t of state.tangles) {
      t.hit = Math.max(0, t.hit - dt * 3);
      if (t.moveX || t.moveY) {
        const offset = Math.sin(state.time * t.speed + t.phase);
        t.x1 = t.baseX1 + offset * t.moveX;
        t.y1 = t.baseY1 + offset * t.moveY;
        t.x2 = t.baseX2 + offset * t.moveX;
        t.y2 = t.baseY2 + offset * t.moveY;
      }
    }

    const paths = [];
    for (const band of bands) {
      let ox = nodeB.x;
      let oy = nodeB.y;
      let dx = Math.cos(band.angle);
      let dy = Math.sin(band.angle);
      const pts = [{ x: ox, y: oy }];

      for (let bounce = 0; bounce < 4; bounce += 1) {
        let bestT = 560;
        let hitType = null;
        let hitInfo = null;

        // Check angled bumper walls
        for (const b of state.bumpers) {
          const hit = raySegmentHit(ox, oy, dx, dy, b.x1, b.y1, b.x2, b.y2);
          if (hit && hit.t < bestT) {
            bestT = hit.t;
            hitType = "bumper";
            hitInfo = hit;
          }
        }

        // Check tangled warp thread obstacles (block & spark on contact)
        for (const tangle of state.tangles) {
          const hit = raySegmentHit(ox, oy, dx, dy, tangle.x1, tangle.y1, tangle.x2, tangle.y2);
          if (hit && hit.t < bestT) {
            bestT = hit.t;
            hitType = "tangle";
            hitInfo = { ...hit, tangle };
          }
        }

        // Check elemental locks
        for (const lock of state.locks) {
          if (lock.unlocked) continue;
          const hit = rayCircleHit(ox, oy, dx, dy, lock.x, lock.y, lock.radius);
          if (hit && hit.t < bestT) {
            bestT = hit.t;
            hitType = "lock";
            hitInfo = { ...hit, lock };
          }
        }

        if (!hitType) {
          pts.push({ x: ox + dx * bestT, y: oy + dy * bestT });
          break;
        }

        pts.push({ x: hitInfo.x, y: hitInfo.y });

        if (hitType === "tangle") {
          const tangle = hitInfo.tangle;
          tangle.hit = 1;
          tangle.hitX = hitInfo.x;
          tangle.hitY = hitInfo.y;
          if (Math.random() < 0.25) {
            spawnSparkles(hitInfo.x, hitInfo.y, "#ff7b8a", 2);
          }
          break;
        }

        if (hitType === "lock") {
          const lock = hitInfo.lock;
          if (bounce === 0) {
            // Direct contact prevented! Only indirect rebounds unlock elemental locks.
            if (lock.blocked < 0.2) {
              showFeedback("Direct light blocked — bounce off a bumper wall!", "error");
            }
            lock.blocked = 1;
          } else if (lock.lens === band.lens) {
            lock.charge = Math.min(1, lock.charge + dt * 0.85);
            if (lock.charge >= 1) {
              lock.unlocked = true;
              lock.flash = 1;
              state.score += 250;
              spawnSparkles(lock.x, lock.y, LENSES[lock.lens].color, 26);
              state.pulses.push({
                x: lock.x,
                y: lock.y,
                radius: 12,
                maxRadius: 150,
                speed: 260,
                lens: lock.lens,
              });
              showFeedback(`${LENSES[lock.lens].name} lock matched! +250`, "success");
              updateHud();
              if (state.locks.every((l) => l.unlocked)) {
                state.score += 500;
                state.won = true;
                updateHud();
                showFeedback("All locks matched! +500", "success");
              }
            }
          } else {
            if ((lock.mismatch || 0) < 0.2) {
              showFeedback("Wrong light band colour for this lock!", "error");
            }
            lock.mismatch = 1;
          }
          break;
        }

        // Reflect ray off angled bumper wall: R = D - 2(D·N)N
        const dot = dx * hitInfo.nx + dy * hitInfo.ny;
        dx = dx - 2 * dot * hitInfo.nx;
        dy = dy - 2 * dot * hitInfo.ny;
        ox = hitInfo.x + dx * 2;
        oy = hitInfo.y + dy * 2;
      }

      paths.push({ lens: band.lens, color: band.color, pts });
    }

    state.lightPaths = paths;
  }

  function makeTangle(x1, y1, x2, y2, moveX = 0, moveY = 0, speed = 1.4, phase = 0) {
    return {
      x1,
      y1,
      x2,
      y2,
      baseX1: x1,
      baseY1: y1,
      baseX2: x2,
      baseY2: y2,
      moveX,
      moveY,
      speed,
      phase,
      hit: 0,
      hitX: 0,
      hitY: 0,
    };
  }

  function makeBumper(cx, cy, halfLen, angle) {
    const b = { cx, cy, halfLen, angle, x1: 0, y1: 0, x2: 0, y2: 0 };
    updateBumperEndpoints(b);
    return b;
  }

  function updateBumperEndpoints(b) {
    const cos = Math.cos(b.angle);
    const sin = Math.sin(b.angle);
    b.x1 = b.cx - cos * b.halfLen;
    b.y1 = b.cy - sin * b.halfLen;
    b.x2 = b.cx + cos * b.halfLen;
    b.y2 = b.cy + sin * b.halfLen;
  }

  function drawBumpersAndLocks() {
    // Draw angled bumper walls
    for (let i = 0; i < state.bumpers.length; i += 1) {
      const b = state.bumpers[i];
      const isSelected = i === state.selectedBumper;
      ctx.save();

      if (isSelected) {
        ctx.strokeStyle = "rgba(246, 196, 83, 0.45)";
        ctx.lineWidth = 18;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      }

      ctx.strokeStyle = isSelected ? "#ffe08a" : "#f6c453";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.strokeStyle = "#c8f4ff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Center pivot knob so players see bumpers are rotatable
      ctx.fillStyle = isSelected ? "#ffe08a" : "#3a1e18";
      ctx.strokeStyle = "#f6c453";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle surface-normal indicator when selected
      if (isSelected) {
        const nx = -Math.sin(b.angle);
        const ny = Math.cos(b.angle);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(b.cx - nx * 24, b.cy - ny * 24);
        ctx.lineTo(b.cx + nx * 24, b.cy + ny * 24);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // Unique absorption line patterns for each elemental lock type
    const absorptionLines = {
      violet: [0.16, 0.28, 0.72],
      cyan: [0.34, 0.50, 0.64],
      amber: [0.22, 0.58, 0.84],
    };

    // Draw elemental locks
    for (const lock of state.locks) {
      const color = LENSES[lock.lens].color;
      ctx.save();
      ctx.translate(lock.x, lock.y);

      if (lock.unlocked) {
        ctx.globalAlpha = 0.72;
      }

      // Outer match glow halo when unlocked
      if (lock.unlocked) {
        const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, lock.radius + 16);
        halo.addColorStop(0, LENSES[lock.lens].glow);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, lock.radius + 16, 0, Math.PI * 2);
        ctx.fill();
      }

      // Base ring
      ctx.fillStyle = "#24121d";
      ctx.strokeStyle = lock.blocked > 0.1 ? "#ff5c77" : lock.unlocked ? "#4fe0a7" : color;
      ctx.lineWidth = lock.unlocked ? 2.5 : 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, lock.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Charge arc
      if (!lock.unlocked && lock.charge > 0) {
        ctx.strokeStyle = "#fff7e8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, lock.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lock.charge);
        ctx.stroke();
      }

      // Inner crystal diamond
      ctx.fillStyle = lock.unlocked ? "#4fe0a7" : color;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();

      // Miniature absorption-line signature bar below the lock
      const barW = 36;
      const barH = 7;
      const barX = -barW / 2;
      const barY = lock.radius + 6;
      ctx.fillStyle = "rgba(18, 10, 26, 0.88)";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = color;
      ctx.globalAlpha = lock.unlocked ? 0.9 : 0.7;
      ctx.fillRect(barX + 1, barY + 1, barW - 2, barH - 2);
      ctx.globalAlpha = 1;
      // Dark absorption lines unique to each element
      ctx.fillStyle = "#160a1e";
      for (const frac of absorptionLines[lock.lens] || []) {
        ctx.fillRect(barX + frac * barW - 1, barY, 2.2, barH);
      }

      // Floating feedback when blocked directly
      if (lock.blocked > 0.15 && !lock.unlocked) {
        ctx.globalAlpha = lock.blocked;
        ctx.fillStyle = "#ff9ea9";
        ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("BOUNCE", 0, -lock.radius - 8);
      } else if ((lock.mismatch || 0) > 0.15 && !lock.unlocked) {
        ctx.globalAlpha = lock.mismatch;
        ctx.fillStyle = "#ffd166";
        ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("WRONG BAND", 0, -lock.radius - 8);
      }

      // Match celebration flash text when unlocked
      if (lock.flash > 0.05) {
        ctx.globalAlpha = lock.flash;
        ctx.fillStyle = "#ffe49e";
        ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("MATCHED!", 0, -lock.radius - 10 - (1 - lock.flash) * 14);
      }
      ctx.restore();
    }
  }

  function drawReflectedBeams() {
    if (!state.lightPaths.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const path of state.lightPaths) {
      if (path.pts.length < 2) continue;
      ctx.strokeStyle = path.color;
      ctx.globalAlpha = 0.78;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(path.pts[0].x, path.pts[0].y);
      for (let i = 1; i < path.pts.length; i += 1) {
        ctx.lineTo(path.pts[i].x, path.pts[i].y);
      }
      ctx.stroke();

      // Subtle white core along bounced segments
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(path.pts[0].x, path.pts[0].y);
      for (let i = 1; i < path.pts.length; i += 1) {
        ctx.lineTo(path.pts[i].x, path.pts[i].y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTangles() {
    for (const t of state.tangles) {
      ctx.save();
      const mx = (t.x1 + t.x2) / 2;
      const my = (t.y1 + t.y2) / 2;

      // Multi-strand twisted warp threads
      const strands = [
        { color: "#7a233d", offset: -4, width: 4 },
        { color: "#c94c6f", offset: 0, width: 2.8 },
        { color: "#3b1b3a", offset: 4, width: 3 },
      ];
      for (const s of strands) {
        ctx.strokeStyle = t.hit > 0.2 ? "#ff9e7d" : s.color;
        ctx.lineWidth = s.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(t.x1, t.y1);
        ctx.quadraticCurveTo(
          mx + Math.sin(state.time * 4 + s.offset) * 6 + s.offset,
          my + Math.cos(state.time * 3.5 + s.offset) * 6 - s.offset,
          t.x2,
          t.y2
        );
        ctx.stroke();
      }

      // Anchor pegs
      ctx.fillStyle = "#5c3b28";
      ctx.strokeStyle = "#d99f5e";
      ctx.lineWidth = 1.5;
      for (const [px, py] of [[t.x1, t.y1], [t.x2, t.y2]]) {
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Collision flare when a light beam touches the tangled thread
      if (t.hit > 0.1) {
        const flare = ctx.createRadialGradient(t.hitX, t.hitY, 2, t.hitX, t.hitY, 22);
        flare.addColorStop(0, "rgba(255, 230, 170, 0.95)");
        flare.addColorStop(0.5, "rgba(255, 92, 120, 0.55)");
        flare.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.globalAlpha = t.hit;
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(t.hitX, t.hitY, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawIntroHint() {
    if (state.screen !== "playing" || state.selectedLevel !== 0 || state.won) return;
    ctx.save();
    ctx.fillStyle = "rgba(34, 21, 56, 0.72)";
    ctx.strokeStyle = "rgba(246, 196, 83, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(150, WORLD_HEIGHT - 44, WORLD_WIDTH - 300, 30, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffe4a3";
    ctx.font = "600 12.5px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "Level 1 Guide: Adjust Beam (Q/E) & Spread · Drag golden bumpers to bounce matching light into each lock",
      WORLD_WIDTH / 2,
      WORLD_HEIGHT - 25
    );
    ctx.restore();
  }

  function render() {
    drawWeavingLoft();
    drawSpectroscope();
    drawReflectedBeams();
    drawTangles();
    drawBumpersAndLocks();
    if (state.screen === "playing") {
      drawPulses();
      drawShards();
      drawPlayer();
      drawParticles();
      drawIntroHint();
      drawWinBanner();
    }
  }

  let lastTime = 0;
  function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.05);
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // UI Navigation Events
  playBtn.addEventListener("click", startGame);
  levelsBtn.addEventListener("click", () => showScreen("levels"));
  instructionsBtn.addEventListener("click", () => showScreen("instructions"));
  levelsBackBtn.addEventListener("click", () => showScreen("menu"));
  instructionsBackBtn.addEventListener("click", () => showScreen("menu"));
  levelsPlayBtn.addEventListener("click", startGame);
  if (hudHelpBtn) {
    hudHelpBtn.addEventListener("click", () => showScreen("instructions"));
  }
  menuBtn.addEventListener("click", () => showScreen("menu"));

  levelCards.forEach((card, index) => {
    card.addEventListener("click", () => loadLevel(index));
  });

  lensButtons.forEach((btn) => {
    btn.addEventListener("click", () => setLens(btn.dataset.lens));
  });

  beamAngleInput.addEventListener("input", () => {
    state.spectro.angleDeg = Number(beamAngleInput.value);
    angleValEl.textContent = `${state.spectro.angleDeg}°`;
  });

  beamSpreadInput.addEventListener("input", () => {
    const val = Number(beamSpreadInput.value);
    state.spectro.spread = val / 100;
    spreadValEl.textContent = `${val}%`;
  });

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * WORLD_HEIGHT,
    };
  }

  canvas.addEventListener("pointermove", (event) => {
    if (state.screen !== "playing") return;
    const pos = getCanvasCoords(event);

    // Dragging an angled bumper rotates it smoothly toward the pointer
    if (state.draggingBumper && state.selectedBumper >= 0) {
      const b = state.bumpers[state.selectedBumper];
      b.angle = Math.atan2(pos.y - b.cy, pos.x - b.cx);
      updateBumperEndpoints(b);
      return;
    }

    if (state.player.moving) return;
    const dx = pos.x - state.player.x;
    const dy = pos.y - state.player.y;
    const len = Math.hypot(dx, dy);
    if (len > 4) {
      state.player.facingX = dx / len;
      state.player.facingY = dy / len;
    }
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (state.screen !== "playing") return;
    const pos = getCanvasCoords(event);

    // Check if clicking near an angled bumper wall to grab & rotate it
    for (let i = 0; i < state.bumpers.length; i += 1) {
      const b = state.bumpers[i];
      if (Math.hypot(pos.x - b.cx, pos.y - b.cy) < b.halfLen * 0.72) {
        state.selectedBumper = i;
        state.draggingBumper = true;
        return;
      }
    }

    state.selectedBumper = -1;
    emitPulse(pos.x, pos.y);
  });

  window.addEventListener("pointerup", () => {
    state.draggingBumper = false;
  });

  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }

    state.keys.add(event.code);

    if (event.code === "Escape") showScreen("menu");
    if (event.code === "Digit1") setLens("violet");
    if (event.code === "Digit2") setLens("cyan");
    if (event.code === "Digit3") setLens("amber");
    if (event.code === "KeyR" && state.screen === "playing") loadLevel(state.selectedLevel);
    if (event.code === "KeyN" && state.screen === "playing" && state.won) {
      const next = (state.selectedLevel + 1) % LEVELS.length;
      loadLevel(next);
      showFeedback(`Entered Level ${next + 1}: ${LEVELS[next].name}`, "success");
    }
    if (event.code === "Space" && state.screen === "playing") emitPulse();
  });

  window.addEventListener("keyup", (event) => {
    state.keys.delete(event.code);
  });

  window.addEventListener("resize", resizeCanvas);

  // Init
  resizeCanvas();
  loadLevel(0);
  showScreen("menu");
  requestAnimationFrame(loop);
})();
