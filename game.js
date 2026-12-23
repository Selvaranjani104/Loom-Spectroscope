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
  const shardCountEl = document.getElementById("shard-count");
  const lensLabelEl = document.getElementById("lens-label");
  const lensButtons = Array.from(document.querySelectorAll(".lens-btn"));
  const levelCards = Array.from(document.querySelectorAll(".level-card"));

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
    won: false,
    time: 0,
    activeLens: "cyan",
    keys: new Set(),
    player: {
      x: WORLD_WIDTH / 2,
      y: 345,
      radius: 14,
      speed: 225,
      facingX: 1,
      facingY: 0,
    },
    pulses: [],
    particles: [],
    shards: [],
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
    state.pulses = [];
    state.particles = [];
    state.shards = level.shards.map((s) => ({
      ...s,
      revealed: 0,
      collected: false,
    }));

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

  function updateHud() {
    const level = LEVELS[state.selectedLevel];
    const collected = state.shards.filter((s) => s.collected).length;
    levelLabelEl.textContent = level.name;
    shardCountEl.textContent = `${collected} / ${state.shards.length}`;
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

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      state.player.facingX = dx;
      state.player.facingY = dy;
      state.player.x += dx * state.player.speed * dt;
      state.player.y += dy * state.player.speed * dt;
    }

    state.player.x = Math.max(30, Math.min(WORLD_WIDTH - 30, state.player.x));
    state.player.y = Math.max(135, Math.min(WORLD_HEIGHT - 28, state.player.y));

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
        spawnSparkles(shard.x, shard.y, LENSES[shard.lens].color, 18);
        updateHud();
        if (state.shards.every((s) => s.collected)) {
          state.won = true;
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
    // 1. Warm fantasy loft wall gradient
    const wall = ctx.createLinearGradient(0, 0, 0, 320);
    wall.addColorStop(0, "#3d2658");
    wall.addColorStop(0.55, "#5b376e");
    wall.addColorStop(1, "#7d4c6b");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, WORLD_WIDTH, 320);

    // 2. Arched stained-glass rose window (center background)
    const wx = WORLD_WIDTH / 2;
    const wy = 190;
    ctx.save();
    ctx.fillStyle = "#26163a";
    ctx.beginPath();
    ctx.arc(wx, wy, 106, Math.PI, 0);
    ctx.lineTo(wx + 106, 300);
    ctx.lineTo(wx - 106, 300);
    ctx.closePath();
    ctx.fill();

    const glass = ctx.createRadialGradient(wx, wy - 10, 12, wx, wy + 20, 120);
    glass.addColorStop(0, "#fff2b3");
    glass.addColorStop(0.45, "#ffc26e");
    glass.addColorStop(0.8, "#7ce2ff");
    glass.addColorStop(1, "#8d63e6");
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(wx, wy, 94, Math.PI, 0);
    ctx.lineTo(wx + 94, 294);
    ctx.lineTo(wx - 94, 294);
    ctx.closePath();
    ctx.fill();

    // Window mullions
    ctx.strokeStyle = "#2f1b45";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx, 96);
    ctx.lineTo(wx, 294);
    ctx.moveTo(wx - 94, 195);
    ctx.lineTo(wx + 94, 195);
    ctx.stroke();
    ctx.restore();

    // 3. Wooden loft floor
    const floor = ctx.createLinearGradient(0, 300, 0, WORLD_HEIGHT);
    floor.addColorStop(0, "#5a3529");
    floor.addColorStop(0.4, "#472922");
    floor.addColorStop(1, "#2b171b");
    ctx.fillStyle = floor;
    ctx.fillRect(0, 300, WORLD_WIDTH, WORLD_HEIGHT - 300);

    // Floor plank lines
    ctx.strokeStyle = "rgba(255, 214, 160, 0.08)";
    ctx.lineWidth = 1.5;
    for (let y = 335; y < WORLD_HEIGHT; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_WIDTH, y);
      ctx.stroke();
    }

    // 4. Woven rainbow runner rug
    ctx.save();
    ctx.fillStyle = "#6c2c5d";
    ctx.beginPath();
    ctx.moveTo(310, 300);
    ctx.lineTo(650, 300);
    ctx.lineTo(740, WORLD_HEIGHT);
    ctx.lineTo(220, WORLD_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#f6c453";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(335, 300);
    ctx.lineTo(260, WORLD_HEIGHT);
    ctx.moveTo(625, 300);
    ctx.lineTo(700, WORLD_HEIGHT);
    ctx.stroke();
    ctx.restore();

    // 5. Left & right hanging tapestries
    drawTapestry(62, 65, 92, 180, "#e56a7c", "#ffd166", "#5ce6ff");
    drawTapestry(806, 65, 92, 180, "#53a8ff", "#c58cff", "#ffe08a");

    // 6. Timber rafters & beams
    ctx.fillStyle = "#2d1a2c";
    ctx.fillRect(0, 0, WORLD_WIDTH, 28);
    ctx.fillRect(0, 0, 26, WORLD_HEIGHT);
    ctx.fillRect(WORLD_WIDTH - 26, 0, 26, WORLD_HEIGHT);
    ctx.fillRect(0, 294, WORLD_WIDTH, 12);

    // 7. Giant wooden weaving loom (center-left accent)
    drawGiantLoom(205, 165);

    // 8. Colourful dye jars & rolled fabric on the right
    drawDyeJars(720, 290);

    // 9. Festive triangular yarn bunting across the top rafters
    const flagColors = ["#ff7b8a", "#ffd166", "#5ce6ff", "#c58cff", "#4fe0a7"];
    for (let i = 0; i < 14; i += 1) {
      const fx = 58 + i * 62;
      const sway = Math.sin(state.time * 1.5 + i * 0.6) * 2.5;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(fx, 28);
      ctx.lineTo(fx + 38, 28);
      ctx.lineTo(fx + 19 + sway, 62);
      ctx.closePath();
      ctx.fill();
    }

    // 10. Diagonal golden sunbeams from the stained-glass window
    ctx.save();
    const beam = ctx.createLinearGradient(wx, 140, wx + 120, WORLD_HEIGHT);
    beam.addColorStop(0, "rgba(255, 232, 158, 0.24)");
    beam.addColorStop(1, "rgba(255, 232, 158, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(wx - 85, 145);
    ctx.lineTo(wx + 85, 145);
    ctx.lineTo(wx + 270, WORLD_HEIGHT);
    ctx.lineTo(wx - 220, WORLD_HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 11. Floating spectral dust motes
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

  function drawTapestry(x, y, w, h, c1, c2, c3) {
    // Hanging rod
    ctx.fillStyle = "#f6c453";
    ctx.fillRect(x - 8, y - 6, w + 16, 7);

    // Cloth body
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

    // Diamond emblem
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 36);
    ctx.lineTo(x + w - 22, y + 78);
    ctx.lineTo(x + w / 2, y + 120);
    ctx.lineTo(x + 22, y + 78);
    ctx.closePath();
    ctx.stroke();
  }

  function drawGiantLoom(x, y) {
    // Wooden frame
    ctx.fillStyle = "#4d2b24";
    ctx.fillRect(x, y, 12, 165);
    ctx.fillRect(x + 118, y, 12, 165);
    ctx.fillRect(x - 6, y, 142, 14);
    ctx.fillRect(x - 6, y + 128, 142, 14);

    // Shimmering rainbow warp threads
    const threadColors = ["#ff7b8a", "#ffd166", "#4fe0a7", "#5ce6ff", "#c58cff"];
    for (let i = 0; i < 12; i += 1) {
      const tx = x + 18 + i * 9;
      ctx.strokeStyle = threadColors[i % threadColors.length];
      ctx.globalAlpha = 0.75 + Math.sin(state.time * 2 + i) * 0.2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, y + 14);
      ctx.lineTo(tx, y + 128);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawDyeJars(x, y) {
    const jars = [
      { dx: 0, h: 34, color: "#ff7b8a" },
      { dx: 28, h: 42, color: "#5ce6ff" },
      { dx: 58, h: 30, color: "#ffd166" },
      { dx: 84, h: 38, color: "#c58cff" },
    ];
    for (const j of jars) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.fillRect(x + j.dx, y - j.h, 20, j.h);
      ctx.fillStyle = j.color;
      ctx.fillRect(x + j.dx + 2, y - j.h + 10, 16, j.h - 12);
      ctx.fillStyle = "#d99f5e";
      ctx.fillRect(x + j.dx + 2, y - j.h - 5, 16, 6);
    }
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
    const { x, y, radius } = state.player;

    const glow = ctx.createRadialGradient(x, y, 4, x, y, 80);
    glow.addColorStop(0, lens.glow);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 80, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff7e8";
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#f6c453";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = lens.color;
    ctx.beginPath();
    ctx.arc(
      x + state.player.facingX * 4,
      y + state.player.facingY * 4,
      6,
      0,
      Math.PI * 2
    );
    ctx.fill();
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
    ctx.save();
    ctx.fillStyle = "rgba(34, 21, 56, 0.84)";
    ctx.fillRect(0, WORLD_HEIGHT / 2 - 58, WORLD_WIDTH, 116);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe08a";
    ctx.font = "700 32px Georgia, serif";
    ctx.fillText("Tapestry Restored!", WORLD_WIDTH / 2, WORLD_HEIGHT / 2 - 8);
    ctx.fillStyle = "#e6d8f7";
    ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Press R to replay or Esc for Main Menu", WORLD_WIDTH / 2, WORLD_HEIGHT / 2 + 26);
    ctx.restore();
  }

  function render() {
    drawWeavingLoft();
    if (state.screen === "playing") {
      drawPulses();
      drawShards();
      drawPlayer();
      drawParticles();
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
  menuBtn.addEventListener("click", () => showScreen("menu"));

  levelCards.forEach((card, index) => {
    card.addEventListener("click", () => loadLevel(index));
  });

  lensButtons.forEach((btn) => {
    btn.addEventListener("click", () => setLens(btn.dataset.lens));
  });

  canvas.addEventListener("pointerdown", () => {
    if (state.screen !== "playing") return;
    emitPulse();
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
