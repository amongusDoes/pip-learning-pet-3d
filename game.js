/* =====================================================================
   Terra Pixel — 2:1 Isometric Pixel-Art Earth Sandbox
   Built on nb3-pixel-scene-craft V6.2 assets (640x360 logical canvas)
   ===================================================================== */
(() => {
  "use strict";

  const W = 640;
  const H = 360;
  const WATER_FPS = 7;

  const ERAS = [
    { name: "Era 1 · Dawn", need: 0, desc: "Campfire & foraging" },
    { name: "Era 2 · Timber Village", need: 60, desc: "Huts, farms & boats" },
    { name: "Era 3 · Stone Valley", need: 165, desc: "Cottages & windmill" },
    { name: "Era 4 · Trade Town", need: 310, desc: "Market stalls & bustling trade" },
    { name: "Era 5 · Solar Harbor", need: 500, desc: "Lighthouse & clean solar homes" },
  ];

  const SEASONS = ["Spr", "Sum", "Aut", "Win"];
  const NAMES = [
    "Aria", "Bram", "Cora", "Dax", "Elin", "Finn", "Gwen", "Hale", "Iris", "Juno",
    "Kip", "Lena", "Milo", "Nora", "Owen", "Pipa", "Reed", "Sora", "Taro", "Una",
    "Vera", "Wren", "Zeke", "Asha", "Ravi", "Meera", "Kavi", "Dev", "Tia", "Nia",
  ];
  const ROLES = ["gatherer", "builder", "farmer", "explorer"];
  const ROLE_COLORS = {
    gatherer: "Forager",
    builder: "Builder",
    farmer: "Farmer",
    explorer: "Explorer",
  };

  // Sub-tool palette definitions
  const TOOL_VARIANTS = {
    inspect: [],
    human: [],
    animal: [
      { id: "deer", label: "Deer", icon: "🦌" },
      { id: "sheep", label: "Sheep", icon: "🐑" },
      { id: "rabbit", label: "Rabbit", icon: "🐇" },
      { id: "wolf", label: "Wolf", icon: "🐺" },
      { id: "bird", label: "Bird", icon: "🕊" },
    ],
    flora: [
      { id: "oak", label: "Oak", icon: "🌳" },
      { id: "pine", label: "Pine", icon: "🌲" },
      { id: "maple", label: "Maple", icon: "🍁" },
      { id: "palm", label: "Palm", icon: "🌴" },
      { id: "cactus", label: "Cactus", icon: "🌵" },
      { id: "berry", label: "Berry", icon: "🫐" },
      { id: "ore_rock", label: "Ore", icon: "⛏" },
    ],
    terrain: [
      { id: "grass", label: "Grass", icon: "🟩" },
      { id: "water", label: "Water", icon: "🌊" },
      { id: "stone", label: "Stone Path", icon: "🧱" },
      { id: "sand", label: "Sand", icon: "🟨" },
      { id: "snow", label: "Snow", icon: "⬜" },
    ],
    build: [
      { id: "campfire", label: "Campfire", icon: "🔥" },
      { id: "tent", label: "Tent", icon: "⛺" },
      { id: "hut", label: "Hut", icon: "🛖" },
      { id: "farm", label: "Farm", icon: "🌾" },
      { id: "cottage", label: "Cottage", icon: "🏡" },
      { id: "windmill", label: "Windmill", icon: "🌬" },
      { id: "market", label: "Market", icon: "🏪" },
      { id: "solar_house", label: "Solar Home", icon: "☀" },
      { id: "lighthouse", label: "Lighthouse", icon: "🗼" },
    ],
    weather: [
      { id: "clear", label: "Clear", icon: "☀" },
      { id: "rain", label: "Rain", icon: "🌧" },
      { id: "snow", label: "Snow", icon: "❄" },
      { id: "storm", label: "Storm", icon: "⛈" },
      { id: "bless", label: "Blessing", icon: "✨" },
    ],
    disaster: [
      { id: "meteor", label: "Meteor", icon: "☄" },
      { id: "lightning", label: "Lightning", icon: "⚡" },
    ],
  };

  // DOM references
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;

  const viewport = document.getElementById("viewport");
  const loader = document.getElementById("loader");
  const subbar = document.getElementById("subbar");
  const inspector = document.getElementById("inspector");
  const inspTitle = document.getElementById("inspTitle");
  const inspSub = document.getElementById("inspSub");
  const inspBody = document.getElementById("inspBody");
  const toastStack = document.getElementById("toastStack");

  const elEraName = document.getElementById("eraName");
  const elEraPct = document.getElementById("eraPct");
  const elEraFill = document.getElementById("eraFill");
  const elEraBar = document.getElementById("eraBar");
  const elTime = document.getElementById("statTime");
  const elHumans = document.getElementById("statHumans");
  const elAnimals = document.getElementById("statAnimals");
  const elWood = document.getElementById("statWood");
  const elFood = document.getElementById("statFood");
  const elStone = document.getElementById("statStone");

  // Offscreen canvases for static master + dynamic terrain edits + water tint
  const terrainCanvas = document.createElement("canvas");
  terrainCanvas.width = W;
  terrainCanvas.height = H;
  const tctx = terrainCanvas.getContext("2d");
  tctx.imageSmoothingEnabled = false;

  const decalCanvas = document.createElement("canvas");
  decalCanvas.width = W;
  decalCanvas.height = H;
  const dctx = decalCanvas.getContext("2d");
  dctx.imageSmoothingEnabled = false;

  // Dynamic simulation state
  const state = {
    speed: 1,
    dayCycle: true,
    tod: 0.28, // 0=midnight, 0.25=dawn, 0.5=noon, 0.75=sunset
    year: 1,
    season: 0,
    dayTime: 0,
    weather: "clear", // clear | rain | snow | storm
    lightningFlash: 0,
    shake: 0,
    soundOn: false,
    toolCat: "inspect",
    toolSub: {
      animal: "deer",
      flora: "oak",
      terrain: "grass",
      build: "hut",
      weather: "rain",
      disaster: "meteor",
    },
    zoom: 1,
    panX: 0,
    panY: 0,
    era: 0,
    progress: 0,
    stock: { wood: 14, food: 24, stone: 6, ore: 0 },
    entities: [],
    particles: [],
    meteors: [],
    birds: [],
    boats: [],
    fish: [],
    rainDrops: [],
    stars: [],
    selected: null,
    nextId: 1,
    waterFrame: 0,
    waterAcc: 0,
    simTime: 0,
    birthTimer: 16,
    buildTimer: 7,
    stormTimer: 3,
    toastTimer: 0,
    hudAcc: 0,
    saveAcc: 0,
    lastActiveAt: Date.now(),
    terrainDirty: false,
    decalDirty: false,
    cachedTerrainUrl: null,
    cachedDecalUrl: null,
    audioCtx: null,
  };

  // Runtime assets loaded from assets/
  let masterImg = null;
  let atlasImg = null;
  let manifest = null;
  let sceneMeta = null;
  let waterMask = new Uint8Array(W * H); // 1 = water, 2 = waterfall
  let walkMask = new Uint8Array(W * H);  // 1 = walkable land
  let waterCoords = [];                  // sparse water pixel coords for fast stepped glints
  let fallCoords = [];                   // waterfall pixel coords

  // ---------------- Web Audio Synth (subtle, zero external files) ----------------
  function initAudio() {
    if (!state.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) state.audioCtx = new AC();
    }
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, dur = 0.08, type = "sine", vol = 0.05, slideTo = null) {
    if (!state.soundOn || !state.audioCtx) return;
    const now = state.audioCtx.currentTime;
    const osc = state.audioCtx.createOscillator();
    const g = state.audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(state.audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playNoise(dur = 0.25, vol = 0.06) {
    if (!state.soundOn || !state.audioCtx) return;
    const len = Math.floor(state.audioCtx.sampleRate * dur);
    const buf = state.audioCtx.createBuffer(1, len, state.audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = state.audioCtx.createBufferSource();
    src.buffer = buf;
    const g = state.audioCtx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(state.audioCtx.destination);
    src.start();
  }

  function sfxPop() { playTone(460, 0.06, "triangle", 0.045, 620); }
  function sfxBuild() { playTone(260, 0.09, "square", 0.035, 390); }
  function sfxEra() {
    playTone(392, 0.16, "triangle", 0.06);
    setTimeout(() => playTone(523.25, 0.18, "triangle", 0.06), 110);
    setTimeout(() => playTone(659.25, 0.28, "triangle", 0.07), 230);
  }
  function sfxThunder() { playNoise(0.5, 0.09); playTone(95, 0.35, "sawtooth", 0.05, 36); }
  function sfxMeteor() { playNoise(0.65, 0.12); playTone(120, 0.45, "sawtooth", 0.07, 28); }

  // ---------------- Toast Notifications ----------------
  function toast(msg, milestone = false) {
    const el = document.createElement("div");
    el.className = "toast" + (milestone ? " milestone" : "");
    el.textContent = msg;
    toastStack.appendChild(el);
    while (toastStack.children.length > 4) toastStack.firstChild.remove();
    setTimeout(() => el.remove(), milestone ? 4800 : 3000);
  }

  // ---------------- Utilities ----------------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

  function idxOf(x, y) {
    const ix = clamp(x | 0, 0, W - 1);
    const iy = clamp(y | 0, 0, H - 1);
    return iy * W + ix;
  }
  function isWater(x, y) { return waterMask[idxOf(x, y)] > 0; }
  function isWalkable(x, y) {
    if (x < 6 || x > W - 6 || y < 6 || y > H - 6) return false;
    return walkMask[idxOf(x, y)] === 1;
  }

  function loadImage(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    });
  }

  // ---------------- Asset Boot & Mask Extraction ----------------
  async function loadAssets() {
    const [master, atlas, wImg, nImg, man, meta] = await Promise.all([
      loadImage("assets/earth_master.png"),
      loadImage("assets/sprites_atlas.png"),
      loadImage("assets/earth_water_mask.png"),
      loadImage("assets/earth_walk_nav.png"),
      fetch("assets/sprites_manifest.json").then((r) => r.json()),
      fetch("assets/scene_meta.json").then((r) => r.json()),
    ]);
    masterImg = master;
    atlasImg = atlas;
    manifest = man;
    sceneMeta = meta;

    // Draw base master onto dynamic terrain canvas
    tctx.clearRect(0, 0, W, H);
    tctx.drawImage(masterImg, 0, 0);

    // Extract water mask pixels from 06_water_map.png
    const tmp = document.createElement("canvas");
    tmp.width = W; tmp.height = H;
    const xctx = tmp.getContext("2d");
    xctx.drawImage(wImg, 0, 0);
    const wd = xctx.getImageData(0, 0, W, H).data;
    waterCoords = [];
    fallCoords = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = (y * W + x) * 4;
        if (wd[p] > 128) {
          const isFall = wd[p + 2] > 128;
          waterMask[y * W + x] = isFall ? 2 : 1;
          if (isFall && x % 2 === 0 && y % 3 === 0) fallCoords.push([x, y]);
          else if (!isFall && (x + y * 3) % 29 === 0) waterCoords.push([x, y]);
        } else {
          waterMask[y * W + x] = 0;
        }
      }
    }

    // Extract walkability from 05_walk_nav.png (R >= 128 = walkable)
    xctx.clearRect(0, 0, W, H);
    xctx.drawImage(nImg, 0, 0);
    const nd = xctx.getImageData(0, 0, W, H).data;
    for (let i = 0; i < W * H; i++) {
      walkMask[i] = nd[i * 4] >= 128 ? 1 : 0;
    }

    // Seed decorative starry sky for night mode
    state.stars = [];
    for (let i = 0; i < 65; i++) {
      state.stars.push({
        x: Math.random() * W,
        y: Math.random() * (H * 0.65),
        p: Math.random() * Math.PI * 2,
      });
    }
    state.rainDrops = [];
    for (let i = 0; i < 140; i++) {
      state.rainDrops.push({
        x: Math.random() * W,
        y: Math.random() * H,
        s: rand(120, 210),
      });
    }
  }

  // ---------------- Entity Constructors ----------------
  function addEntity(obj) {
    obj.id = state.nextId++;
    state.entities.push(obj);
    return obj;
  }

  function spawnFlora(kind, x, y, hp = 100) {
    return addEntity({
      cat: "flora",
      kind,
      x: clamp(x, 8, W - 8),
      y: clamp(y, 8, H - 8),
      hp,
      phase: Math.random() * Math.PI * 2,
      burning: 0,
      scale: kind === "berry" || kind === "boulder" || kind === "ore_rock" ? 1 : rand(0.92, 1.08),
      food: kind === "berry" ? 28 : 0,
      wood: ["oak", "pine", "maple", "palm"].includes(kind) ? 35 : 0,
      stone: kind === "boulder" || kind === "ore_rock" ? 40 : 0,
      ore: kind === "ore_rock" ? 18 : 0,
    });
  }

  function spawnBuilding(kind, x, y) {
    return addEntity({
      cat: "building",
      kind,
      x,
      y,
      hp: 100,
      builtAt: state.simTime,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function spawnHuman(x, y, role = null) {
    const r = role || pick(ROLES);
    const name = pick(NAMES);
    return addEntity({
      cat: "human",
      name,
      role: r,
      x,
      y,
      tx: x,
      ty: y,
      speed: rand(14, 21),
      dir: 1,
      step: Math.random() * 6,
      hunger: rand(80, 100),
      energy: rand(82, 100),
      age: Math.floor(rand(16, 36)),
      task: "Exploring",
      taskTimer: 0,
      targetId: null,
      carry: null,
      mood: "Happy",
    });
  }

  function spawnAnimal(kind, x, y) {
    if (kind === "bird") {
      state.birds.push({
        id: state.nextId++,
        kind: "bird",
        x,
        y: clamp(y, 20, H - 40),
        alt: rand(24, 52),
        vx: rand(14, 26) * (Math.random() < 0.5 ? 1 : -1),
        vy: rand(-5, 5),
        phase: Math.random() * Math.PI * 2,
      });
      return;
    }
    return addEntity({
      cat: "animal",
      kind,
      x,
      y,
      tx: x,
      ty: y,
      speed: kind === "rabbit" ? 26 : kind === "wolf" ? 24 : 14,
      dir: Math.random() < 0.5 ? 1 : -1,
      step: Math.random() * 6,
      wait: rand(0.5, 2.5),
      hp: kind === "wolf" ? 100 : 60,
    });
  }

  function spawnParticle(x, y, vx, vy, color, life = 0.6, size = 2, grav = 45) {
    state.particles.push({ x, y, vx, vy, color, life, maxLife: life, size, grav });
  }

  function burst(x, y, color, count = 8, speed = 28) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(speed * 0.35, speed);
      spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s - 16, color, rand(0.35, 0.8), Math.random() < 0.4 ? 2 : 1, 55);
    }
  }

  // ---------------- World Initialization ----------------
  function initWorld() {
    state.entities = [];
    state.particles = [];
    state.meteors = [];
    state.birds = [];
    state.boats = [];
    state.fish = [];
    state.selected = null;
    state.era = 0;
    state.progress = 0;
    state.stock = { wood: 14, food: 24, stone: 8, ore: 0 };
    state.year = 1;
    state.season = 0;
    state.dayTime = 0;
    state.tod = 0.28;
    state.weather = "clear";
    state.birthTimer = 16;
    state.buildTimer = 7;

    // Reset master terrain & decals
    if (masterImg) {
      tctx.clearRect(0, 0, W, H);
      tctx.drawImage(masterImg, 0, 0);
    }
    dctx.clearRect(0, 0, W, H);
    inspector.hidden = true;

    // Route A: drop crisp 1:1 2.5D trees directly into empty circular stone-rimmed soil pits!
    for (const pit of sceneMeta.tree_pits) {
      spawnFlora(pit.kind, pit.x, pit.y);
    }

    // Extra lush alpine pines along NW mountain edge & NE hill
    const extraFlora = [
      ["pine", 232, 68], ["pine", 268, 72], ["pine", 306, 56], ["pine", 362, 46],
      ["pine", 422, 48], ["pine", 494, 52], ["pine", 522, 82], ["pine", 614, 96],
      ["oak", 590, 148], ["oak", 564, 178], ["maple", 358, 254], ["oak", 266, 258],
      ["berry", 364, 186], ["berry", 458, 178], ["berry", 274, 214], ["berry", 336, 240],
      ["boulder", 568, 72], ["ore_rock", 588, 62], ["ore_rock", 234, 98], ["boulder", 252, 114],
      ["cactus", 62, 272], ["cactus", 118, 294], ["palm", 506, 266], ["palm", 520, 316],
    ];
    for (const [k, x, y] of extraFlora) {
      if (!isWater(x, y)) spawnFlora(k, x, y);
    }

    // Starting Dawn settlement right on the cool-grey limestone plateau!
    const vc = sceneMeta.village_center;
    spawnBuilding("campfire", vc.x, vc.y);
    spawnBuilding("tent", vc.x - 32, vc.y - 14);
    spawnBuilding("tent", vc.x + 30, vc.y - 10);

    // Starting band of humans
    spawnHuman(vc.x - 10, vc.y + 16, "builder");
    spawnHuman(vc.x + 14, vc.y + 14, "gatherer");
    spawnHuman(vc.x + 2, vc.y + 24, "farmer");
    spawnHuman(vc.x - 22, vc.y + 20, "explorer");
    spawnHuman(vc.x + 22, vc.y + 26, "gatherer");

    // Starting real Earth wildlife
    const spawns = [
      ["deer", 236, 212], ["deer", 260, 232], ["deer", 476, 170], ["deer", 502, 134],
      ["sheep", 342, 248], ["sheep", 362, 254], ["sheep", 378, 242], ["sheep", 326, 260],
      ["rabbit", 288, 244], ["rabbit", 412, 248], ["rabbit", 436, 224], ["rabbit", 312, 294],
      ["wolf", 198, 128], ["wolf", 542, 92],
    ];
    for (const [k, x, y] of spawns) {
      if (!isWater(x, y)) spawnAnimal(k, x, y);
    }

    // Soaring coastal gulls & mountain birds
    for (let i = 0; i < 6; i++) {
      spawnAnimal("bird", rand(60, W - 60), rand(35, H - 90));
    }

    // Subtle river fish shadows
    for (let i = 0; i < 7; i++) {
      const rx = rand(185, 520);
      const t = (rx - 140) / 440;
      const ry = 118 + t * 195 + Math.sin(t * Math.PI * 1.9 + 0.25) * 26;
      state.fish.push({ x: rx, y: ry, dir: 1, p: Math.random() * 6 });
    }

    updateHUD();
    toast("Welcome to Terra Pixel! Guide your valley through 5 eras.", true);
  }

  // ---------------- Civilization Progression ----------------
  function addProgress(pts) {
    state.progress = Math.min(ERAS[ERAS.length - 1].need + 40, state.progress + pts);
    let newEra = 0;
    for (let i = 0; i < ERAS.length; i++) {
      if (state.progress >= ERAS[i].need) newEra = i;
    }
    if (newEra > state.era) {
      state.era = newEra;
      sfxEra();
      toast(`🎉 ${ERAS[newEra].name} reached! (${ERAS[newEra].desc})`, true);
      onEraAdvance(newEra);
    }
  }

  function hasBuilding(kind) {
    return state.entities.some((e) => e.cat === "building" && e.kind === kind);
  }

  function countBuilding(kind) {
    return state.entities.filter((e) => e.cat === "building" && e.kind === kind).length;
  }

  function onEraAdvance(era) {
    const vc = sceneMeta.village_center;
    if (era === 1) {
      if (countBuilding("hut") < 1) spawnBuilding("hut", vc.x - 32, vc.y - 14);
      if (!hasBuilding("farm")) spawnBuilding("farm", vc.x + 36, vc.y + 18);
      if (state.boats.length === 0) state.boats.push({ x: 545, y: 298, dir: 1, p: 0 });
    } else if (era === 2) {
      if (!hasBuilding("windmill")) spawnBuilding("windmill", vc.x - 54, vc.y + 8);
      if (!hasBuilding("cottage")) spawnBuilding("cottage", vc.x + 30, vc.y - 10);
    } else if (era === 3) {
      if (!hasBuilding("market")) spawnBuilding("market", vc.x + 56, vc.y + 10);
      if (!hasBuilding("dock")) spawnBuilding("dock", 514, 266);
      if (state.boats.length < 2) state.boats.push({ x: 585, y: 318, dir: -1, p: 2 });
    } else if (era === 4) {
      if (!hasBuilding("lighthouse")) spawnBuilding("lighthouse", 522, 244);
      if (!hasBuilding("solar_house")) spawnBuilding("solar_house", vc.x - 10, vc.y - 32);
    }
  }

  function tryAutoBuild() {
    const vc = sceneMeta.village_center;
    const plots = sceneMeta.build_plots;
    const pickFree = (role) => {
      const p = plots.find((pl) => pl.role === role);
      if (!p) return null;
      const occupied = state.entities.some((e) => e.cat === "building" && dist(e.x, e.y, p.x, p.y) < 16);
      return occupied ? null : p;
    };

    if (state.stock.wood >= 16 && countBuilding("hut") < 2) {
      const p = pickFree("hut") || { x: vc.x + rand(-48, 48), y: vc.y + rand(-24, 24) };
      if (!isWater(p.x, p.y)) {
        state.stock.wood -= 16;
        spawnBuilding("hut", p.x, p.y);
        addProgress(28);
        sfxBuild();
        burst(p.x, p.y, "#e8c468", 10);
        toast("Humans built a Timber Hut!");
        return;
      }
    }
    if (state.era >= 1 && state.stock.wood >= 12 && countBuilding("farm") < 2) {
      const p = pickFree("farm") || { x: vc.x - 24, y: vc.y + 26 };
      if (!isWater(p.x, p.y)) {
        state.stock.wood -= 12;
        spawnBuilding("farm", p.x, p.y);
        addProgress(30);
        sfxBuild();
        toast("A new Wheat Farm plot was tilled!");
        return;
      }
    }
    if (state.era >= 2 && state.stock.stone >= 10 && state.stock.wood >= 14 && countBuilding("cottage") < 2) {
      state.stock.stone -= 10; state.stock.wood -= 14;
      const p = { x: vc.x + rand(-50, 50), y: vc.y + rand(-26, 22) };
      if (!isWater(p.x, p.y)) {
        spawnBuilding("cottage", p.x, p.y);
        addProgress(45);
        sfxBuild();
        toast("A Stone Cottage rose in the valley!");
        return;
      }
    }
    if (state.era >= 4 && state.stock.ore >= 6 && countBuilding("solar_house") < 3) {
      state.stock.ore -= 6;
      const p = { x: vc.x + rand(-52, 52), y: vc.y + rand(-30, 20) };
      if (!isWater(p.x, p.y)) {
        spawnBuilding("solar_house", p.x, p.y);
        addProgress(55);
        sfxBuild();
        toast("A clean Solar Home joined the harbor!");
      }
    }
  }

  // ---------------- Terrain Sculpting ----------------
  function sculptTerrain(kind, wx, wy) {
    const r = kind === "stone" ? 8 : 11;
    const x0 = Math.max(0, Math.floor(wx - r));
    const y0 = Math.max(0, Math.floor(wy - r * 0.72));
    const x1 = Math.min(W - 1, Math.ceil(wx + r));
    const y1 = Math.min(H - 1, Math.ceil(wy + r * 0.72));

    const palettes = {
      grass: ["#56884c", "#669856", "#76a65e"],
      water: ["#3b93a8", "#2d7b94", "#4baac0"],
      stone: ["#aaa9a5", "#b6b4b0", "#96989c"],
      sand: ["#d8c28c", "#ceb27e", "#e2ce9e"],
      snow: ["#dde4ee", "#cfdbe8", "#ebf0f6"],
    };
    const pal = palettes[kind];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - wx) / r;
        const dy = (y - wy) / (r * 0.68);
        if (dx * dx + dy * dy <= 1.0) {
          const n = ((Math.sin(x * 0.6 + y * 1.3) + 1) * 0.5) * pal.length;
          tctx.fillStyle = pal[Math.min(pal.length - 1, n | 0)];
          tctx.fillRect(x, y, 1, 1);
          const idx = y * W + x;
          if (kind === "water") {
            waterMask[idx] = 1;
            walkMask[idx] = 0;
          } else {
            waterMask[idx] = 0;
            walkMask[idx] = 1;
          }
        }
      }
    }
    state.terrainDirty = true;
    // Clean tiny brush feedback particles
    if (Math.random() < 0.45) spawnParticle(wx, wy, rand(-14, 14), rand(-22, -6), pal[1], 0.35, 2, 40);
  }

  // ---------------- God Powers ----------------
  function summonLightning(wx, wy) {
    state.lightningFlash = 1.0;
    state.shake = 5;
    sfxThunder();
    burst(wx, wy, "#f6ee9a", 16, 48);
    // Draw jagged scorch mark
    dctx.fillStyle = "rgba(42, 34, 38, 0.55)";
    dctx.beginPath();
    dctx.ellipse(wx, wy, 7, 4, 0, 0, Math.PI * 2);
    dctx.fill();
    state.decalDirty = true;
    // Ignite closest flora
    for (const e of state.entities) {
      if (e.cat === "flora" && e.wood > 0 && dist(e.x, e.y, wx, wy) < 28) {
        e.burning = 8;
        break;
      }
    }
    // Draw transient bolt particle marker
    state.particles.push({ kind: "bolt", x: wx, y: wy, life: 0.22, maxLife: 0.22 });
    toast("Lightning struck the valley!");
  }

  function summonMeteor(wx, wy) {
    state.meteors.push({
      x: wx - 110,
      y: wy - 140,
      tx: wx,
      ty: wy,
      t: 0,
      dur: 0.72,
    });
    toast("Incoming meteor!", true);
  }

  function impactMeteor(tx, ty) {
    state.shake = 9;
    state.lightningFlash = 0.75;
    sfxMeteor();
    // Crater decal
    dctx.fillStyle = "rgba(56, 44, 42, 0.85)";
    dctx.beginPath();
    dctx.ellipse(tx, ty, 17, 10, 0, 0, Math.PI * 2);
    dctx.fill();
    dctx.fillStyle = "rgba(32, 24, 28, 0.85)";
    dctx.beginPath();
    dctx.ellipse(tx, ty + 1, 11, 6, 0, 0, Math.PI * 2);
    dctx.fill();
    state.decalDirty = true;
    burst(tx, ty, "#f29446", 26, 65);
    burst(tx, ty, "#ffd876", 14, 45);
    // Destroy trees inside blast radius and deposit ore!
    state.entities = state.entities.filter((e) => {
      if (e.cat === "flora" && dist(e.x, e.y, tx, ty) < 22) return false;
      return true;
    });
    if (!isWater(tx, ty)) {
      spawnFlora("ore_rock", tx - 5, ty + 2);
      spawnFlora("ore_rock", tx + 6, ty - 2);
    }
  }

  function applyBlessing(wx, wy) {
    sfxPop();
    burst(wx, wy, "#f6e47c", 18, 36);
    state.stock.food += 18;
    state.stock.wood += 12;
    addProgress(18);
    for (const e of state.entities) {
      if (e.cat === "flora" && dist(e.x, e.y, wx, wy) < 60) {
        e.burning = 0;
        e.food = 30;
        e.wood = 40;
      }
      if (e.cat === "human" && dist(e.x, e.y, wx, wy) < 70) {
        e.hunger = 100;
        e.energy = 100;
        e.mood = "Inspired";
      }
    }
    toast("Blessing boosted growth & villagers!");
  }

  // ---------------- Simulation Tick ----------------
  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05);
    const sdt = dt * state.speed;
    state.simTime += sdt;

    // Stepped 7 FPS water shader clock
    state.waterAcc += dt;
    if (state.waterAcc >= 1 / WATER_FPS) {
      state.waterAcc -= 1 / WATER_FPS;
      state.waterFrame = (state.waterFrame + 1) & 255;
    }

    // Screen shake & flash decay
    state.shake = Math.max(0, state.shake - dt * 18);
    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 3.2);

    // Day/night + season progression
    if (sdt > 0) {
      if (state.dayCycle) {
        state.tod = (state.tod + sdt * 0.012) % 1;
      }
      state.dayTime += sdt;
      if (state.dayTime >= 42) {
        state.dayTime -= 42;
        state.season = (state.season + 1) % 4;
        if (state.season === 0) state.year++;
      }

      // Periodic rain growth bonus & weather storm lightning
      if (state.weather === "rain" || state.weather === "storm") {
        for (const e of state.entities) {
          if (e.cat === "flora" && e.burning > 0) e.burning = 0;
        }
        if (state.weather === "storm") {
          state.stormTimer -= sdt;
          if (state.stormTimer <= 0) {
            state.stormTimer = rand(3.5, 7.5);
            const lx = rand(90, W - 90), ly = rand(80, H - 70);
            if (!isWater(lx, ly)) summonLightning(lx, ly);
          }
        }
      }

      // Population growth
      state.birthTimer -= sdt;
      const humans = state.entities.filter((e) => e.cat === "human");
      if (state.birthTimer <= 0) {
        state.birthTimer = rand(22, 34);
        if (state.stock.food >= 18 && humans.length < 24) {
          state.stock.food -= 8;
          const vc = sceneMeta.village_center;
          spawnHuman(vc.x + rand(-18, 18), vc.y + rand(8, 26));
          addProgress(12);
          toast("A new villager joined the settlement!");
        }
      }

      // Auto-build progression
      state.buildTimer -= sdt;
      if (state.buildTimer <= 0) {
        state.buildTimer = rand(10, 16);
        tryAutoBuild();
      }

      // Update entities
      updateEntities(sdt);
      updateBirdsAndBoats(sdt);
    }

    // Update meteors & particles (even slightly lively while paused at 0?)
    for (let i = state.meteors.length - 1; i >= 0; i--) {
      const m = state.meteors[i];
      m.t += dt;
      const u = clamp(m.t / m.dur, 0, 1);
      const cx = m.x + (m.tx - m.x) * u;
      const cy = m.y + (m.ty - m.y) * u;
      spawnParticle(cx, cy, rand(-16, 16), rand(-16, 16), Math.random() < 0.5 ? "#ffae42" : "#ff5a36", 0.35, 2, 10);
      if (u >= 1) {
        impactMeteor(m.tx, m.ty);
        state.meteors.splice(i, 1);
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      if (p.kind !== "bolt") {
        p.vy += p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    // Update rain/snow screen particles
    if (state.weather === "rain" || state.weather === "storm" || state.weather === "snow" || state.season === 3) {
      const isSnow = state.weather === "snow" || (state.weather === "clear" && state.season === 3);
      for (const r of state.rainDrops) {
        r.y += (isSnow ? 24 : r.s) * dt;
        r.x += (isSnow ? Math.sin(state.simTime + r.y * 0.05) * 10 : -36) * dt;
        if (r.y > H) { r.y = -4; r.x = Math.random() * (W + 40); }
        if (r.x < -10) r.x += W + 20;
      }
    }

    // Throttle HUD DOM updates
    state.hudAcc += dt;
    if (state.hudAcc >= 0.2) {
      state.hudAcc = 0;
      updateHUD();
      if (state.selected) refreshInspector();
    }

    // Periodic autosave (every 5s)
    state.saveAcc += dt;
    if (state.saveAcc >= 5.0) {
      state.saveAcc = 0;
      saveGame();
    }
  }

  function updateEntities(dt) {
    const vc = sceneMeta.village_center;
    const toRemove = new Set();

    for (const e of state.entities) {
      if (e.cat === "flora") {
        if (e.burning > 0) {
          e.burning -= dt;
          if (Math.random() < dt * 8) {
            spawnParticle(e.x + rand(-5, 5), e.y - rand(6, 18), rand(-6, 6), -18, Math.random() < 0.5 ? "#ff9234" : "#ffd25a", 0.45, 2, -12);
          }
          if (e.burning <= 0) toRemove.add(e.id);
        }
        // Rain/clear slowly regenerates berries & trees
        if (e.kind === "berry" && e.food < 28) e.food += dt * (state.weather === "rain" ? 1.8 : 0.6);
        continue;
      }

      if (e.cat === "human") {
        e.step += dt * 7;
        e.hunger = Math.max(15, e.hunger - dt * 0.55);
        e.energy = Math.max(20, e.energy - dt * 0.25);

        // Move toward target
        const dx = e.tx - e.x;
        const dy = e.ty - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 3) {
          const nx = e.x + (dx / d) * e.speed * dt;
          const ny = e.y + (dy / d) * e.speed * dt;
          if (isWalkable(nx, ny)) {
            e.x = nx;
            e.y = ny;
          } else {
            // Try sliding around river bank
            if (isWalkable(nx, e.y)) e.x = nx;
            else if (isWalkable(e.x, ny)) e.y = ny;
            else e.taskTimer = 0;
          }
          if (Math.abs(dx) > 0.2) e.dir = dx >= 0 ? 1 : -1;
        } else {
          // Arrived at target! Perform job
          e.taskTimer -= dt;
          if (e.taskTimer <= 0) {
            if (e.carry) {
              // Delivered to village
              state.stock[e.carry.type] += e.carry.amt;
              addProgress(e.carry.amt * 0.65);
              if (e.carry.type === "food") e.hunger = Math.min(100, e.hunger + 30);
              e.carry = null;
              e.task = "Resting";
              e.mood = "Content";
              e.taskTimer = rand(0.6, 1.5);
            } else {
              // Pick next meaningful job
              assignHumanJob(e, vc);
            }
          }
        }
        continue;
      }

      if (e.cat === "animal") {
        e.step += dt * (e.kind === "rabbit" ? 10 : 6);
        e.wait -= dt;
        const dx = e.tx - e.x;
        const dy = e.ty - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 2.5) {
          const nx = e.x + (dx / d) * e.speed * dt;
          const ny = e.y + (dy / d) * e.speed * dt;
          if (isWalkable(nx, ny)) {
            e.x = nx; e.y = ny;
            if (Math.abs(dx) > 0.1) e.dir = dx >= 0 ? 1 : -1;
          } else {
            e.wait = 0;
          }
        } else if (e.wait <= 0) {
          e.wait = rand(1.4, 4.2);
          // Try picking nearby walkable spot
          for (let tries = 0; tries < 6; tries++) {
            const tx = clamp(e.x + rand(-48, 48), 16, W - 16);
            const ty = clamp(e.y + rand(-34, 34), 60, H - 16);
            if (isWalkable(tx, ty)) { e.tx = tx; e.ty = ty; break; }
          }
        }
      }
    }

    if (toRemove.size > 0) {
      state.entities = state.entities.filter((e) => !toRemove.has(e.id));
    }
  }

  function assignHumanJob(e, vc) {
    const pickNearest = (pred) => {
      let best = null, bd = 9999;
      for (const o of state.entities) {
        if (!pred(o)) continue;
        const dd = dist(e.x, e.y, o.x, o.y);
        if (dd < bd) { bd = dd; best = o; }
      }
      return best;
    };

    if (e.hunger < 55 || e.role === "farmer") {
      const farm = pickNearest((o) => o.cat === "building" && o.kind === "farm");
      const berry = pickNearest((o) => o.cat === "flora" && o.kind === "berry" && o.food >= 8);
      const tgt = farm || berry;
      if (tgt) {
        e.tx = tgt.x + rand(-6, 6); e.ty = tgt.y + rand(-4, 4);
        e.task = farm ? "Harvesting wheat" : "Picking berries";
        e.carry = { type: "food", amt: farm ? 9 : 6 };
        e.taskTimer = rand(1.2, 2.2);
        return;
      }
    }

    if (e.role === "gatherer") {
      const tree = pickNearest((o) => o.cat === "flora" && ["oak", "pine", "maple", "palm"].includes(o.kind));
      if (tree && Math.random() < 0.72) {
        e.tx = tree.x + rand(-6, 6); e.ty = tree.y + 4;
        e.task = "Gathering wood";
        e.carry = { type: "wood", amt: 5 };
        e.taskTimer = rand(1.4, 2.4);
        return;
      }
    }

    if (e.role === "builder" || e.role === "explorer") {
      const ore = pickNearest((o) => o.cat === "flora" && (o.kind === "ore_rock" || o.kind === "boulder"));
      if (ore && Math.random() < 0.65) {
        e.tx = ore.x + rand(-5, 5); e.ty = ore.y + 4;
        e.task = ore.kind === "ore_rock" ? "Mining ore" : "Quarrying stone";
        e.carry = { type: ore.kind === "ore_rock" ? "ore" : "stone", amt: ore.kind === "ore_rock" ? 3 : 4 };
        e.taskTimer = rand(1.5, 2.6);
        return;
      }
    }

    // Default: stroll near the village clearing or drop off
    if (dist(e.x, e.y, vc.x, vc.y) > 70) {
      e.tx = vc.x + rand(-34, 34);
      e.ty = vc.y + rand(-18, 22);
      e.task = "Returning home";
    } else {
      for (let t = 0; t < 6; t++) {
        const tx = clamp(vc.x + rand(-88, 88), 24, W - 24);
        const ty = clamp(vc.y + rand(-52, 70), 68, H - 24);
        if (isWalkable(tx, ty)) { e.tx = tx; e.ty = ty; break; }
      }
      e.task = "Patrolling valley";
    }
    e.taskTimer = rand(1.0, 2.4);
  }

  function updateBirdsAndBoats(dt) {
    for (const b of state.birds) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.phase += dt * 7;
      if (b.x > W + 24) b.x = -20;
      if (b.x < -24) b.x = W + 20;
      if (b.y < 18 || b.y > H - 40) b.vy *= -1;
    }
    for (const bt of state.boats) {
      bt.p += dt * 1.4;
      bt.x += Math.cos(bt.p * 0.45) * 6 * dt;
      bt.y += Math.sin(bt.p * 0.9) * 2.5 * dt;
    }
    for (const f of state.fish) {
      f.p += dt * 2.0;
    }
  }

  // ---------------- Rendering ----------------
  function drawSprite(name, x, y, flip = false, alpha = 1.0, scale = 1.0) {
    const m = manifest[name];
    if (!m) return;
    const dw = Math.round(m.w * scale);
    const dh = Math.round(m.h * scale);
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    if (flip) {
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(-1, 1);
      ctx.drawImage(atlasImg, m.x, m.y, m.w, m.h, -Math.round(dw / 2), -dh, dw, dh);
    } else {
      ctx.drawImage(atlasImg, m.x, m.y, m.w, m.h, Math.round(x - dw / 2), Math.round(y - dh), dw, dh);
    }
    ctx.restore();
  }

  function drawWaterAnimation() {
    const f = state.waterFrame;
    // Cascading waterfall foam streaks (7 FPS stepped animation!)
    ctx.fillStyle = "rgba(232, 248, 252, 0.85)";
    for (let i = 0; i < fallCoords.length; i++) {
      const [x, y] = fallCoords[i];
      const oy = (y + f * 3) % 10;
      if (oy < 3) ctx.fillRect(x, y, 1, 3);
    }
    // Twinkling river & ocean stepped glints
    ctx.fillStyle = "rgba(202, 240, 248, 0.65)";
    for (let i = 0; i < waterCoords.length; i++) {
      const [x, y] = waterCoords[i];
      if (((i + f) % 7) === 0) {
        ctx.fillRect(x + ((f & 1) ? 1 : 0), y, 3, 1);
      }
    }
    // Tiny fish shadows swimming beneath river surface
    ctx.fillStyle = "rgba(24, 72, 92, 0.55)";
    for (const fi of state.fish) {
      const fx = Math.round(fi.x + Math.sin(fi.p) * 9);
      const fy = Math.round(fi.y + Math.cos(fi.p * 0.7) * 3);
      if (isWater(fx, fy)) {
        ctx.fillRect(fx, fy, 3, 1);
      }
    }
  }

  function drawDayNightOverlay() {
    // 0 = midnight, 0.25 = dawn, 0.5 = noon, 0.75 = sunset
    const sun = Math.sin((state.tod - 0.15) * Math.PI * 2); // -1..1
    const dusk = Math.max(0, 1 - Math.abs(state.tod - 0.74) * 8);
    const dawn = Math.max(0, 1 - Math.abs(state.tod - 0.24) * 8);
    const night = clamp((-sun + 0.15) * 0.85, 0, 1);

    // Subtle real-time color grading over neutral cool-grey V6.2 albedo!
    if (dawn > 0.02) {
      ctx.fillStyle = `rgba(242, 168, 132, ${dawn * 0.16})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (dusk > 0.02) {
      ctx.fillStyle = `rgba(238, 128, 72, ${dusk * 0.24})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (night > 0.04) {
      ctx.fillStyle = `rgba(18, 28, 56, ${night * 0.52})`;
      ctx.fillRect(0, 0, W, H);

      // Subtle stars twinkling across top sky corner
      ctx.fillStyle = `rgba(242, 246, 255, ${night * 0.7})`;
      for (const s of state.stars) {
        if ((Math.sin(state.simTime * 2 + s.p) > 0.15) && s.y < 140) {
          ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
        }
      }

      // Warm flickering point lights (campfires, huts, cottages, solar homes, lighthouse beam!)
      for (const e of state.entities) {
        if (e.cat !== "building") continue;
        if (e.kind === "campfire") {
          const rad = 32 + Math.sin(state.simTime * 11 + e.phase) * 3;
          const g = ctx.createRadialGradient(e.x, e.y - 6, 2, e.x, e.y - 6, rad);
          g.addColorStop(0, `rgba(255, 198, 92, ${0.42 * night})`);
          g.addColorStop(1, "rgba(255, 120, 32, 0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(e.x, e.y - 6, rad, 0, Math.PI * 2); ctx.fill();
        } else if (["hut", "cottage", "solar_house", "market"].includes(e.kind)) {
          const g = ctx.createRadialGradient(e.x, e.y - 12, 2, e.x, e.y - 12, 26);
          g.addColorStop(0, `rgba(255, 224, 134, ${0.30 * night})`);
          g.addColorStop(1, "rgba(255, 196, 86, 0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(e.x, e.y - 12, 26, 0, Math.PI * 2); ctx.fill();
        } else if (e.kind === "lighthouse") {
          // Rotating coastal lighthouse search beam!
          const ang = state.simTime * 1.1;
          ctx.save();
          ctx.translate(e.x, e.y - 46);
          ctx.rotate(ang);
          const g = ctx.createLinearGradient(0, 0, 120, 0);
          g.addColorStop(0, `rgba(255, 244, 166, ${0.48 * night})`);
          g.addColorStop(1, "rgba(255, 244, 166, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(120, -18);
          ctx.lineTo(120, 18);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Seasonal frost veil in Winter
    if (state.season === 3 || state.weather === "snow") {
      ctx.fillStyle = "rgba(218, 234, 248, 0.14)";
      ctx.fillRect(0, 0, W, H);
    }
    // Overcast cool tint in Rain/Storm
    if (state.weather === "rain" || state.weather === "storm") {
      ctx.fillStyle = "rgba(38, 56, 78, 0.22)";
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render() {
    ctx.save();
    if (state.shake > 0.2) {
      ctx.translate(Math.round(rand(-state.shake, state.shake)), Math.round(rand(-state.shake, state.shake)));
    }

    // 1. Base V6.2 Master Terrain + Sculpted Overlays
    ctx.drawImage(terrainCanvas, 0, 0);
    ctx.drawImage(decalCanvas, 0, 0);

    // 2. Stepped 7 FPS Pixel Water Shader
    drawWaterAnimation();

    // 3. Coastal wooden boats
    for (const bt of state.boats) {
      drawSprite("boat", bt.x, bt.y + Math.sin(bt.p) * 1.2, bt.dir < 0);
    }

    // 4. Y-sorted 2.5D sprites (Trees, Buildings, Humans, Animals) with shadows & X-Ray canopy!
    const actors = state.entities.filter((e) => e.cat === "human" || e.cat === "animal");
    const sorted = state.entities.slice().sort((a, b) => a.y - b.y);
    const shadowShift = Math.cos(state.tod * Math.PI * 2) * 5;

    for (const e of sorted) {
      // Grounded elliptical shadow
      if (e.cat === "flora" && ["oak", "pine", "maple", "palm"].includes(e.kind)) {
        ctx.fillStyle = "rgba(26, 36, 30, 0.28)";
        ctx.beginPath();
        ctx.ellipse(e.x + shadowShift, e.y + 1, 10, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Check if any human/animal is directly behind this canopy -> Bayer-style X-Ray alpha!
        let behind = false;
        for (const a of actors) {
          if (a.y < e.y && a.y > e.y - 34 && Math.abs(a.x - e.x) < 13) { behind = true; break; }
        }
        const sway = Math.round(Math.sin(state.simTime * 1.8 + e.phase) * 0.7);
        drawSprite(e.kind, e.x + sway, e.y + 4, false, behind ? 0.56 : 1.0, e.scale);
      } else if (e.cat === "flora") {
        ctx.fillStyle = "rgba(26, 36, 30, 0.24)";
        ctx.beginPath();
        ctx.ellipse(e.x + 1, e.y + 1, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        drawSprite(e.kind, e.x, e.y + 3);
      } else if (e.cat === "building") {
        ctx.fillStyle = "rgba(26, 36, 30, 0.26)";
        const rx = e.kind === "campfire" ? 9 : e.kind === "farm" ? 18 : 16;
        ctx.beginPath();
        ctx.ellipse(e.x + shadowShift * 0.4, e.y + 2, rx, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        drawSprite(e.kind, e.x, e.y + 6);
        // Animated spinning sails on Windmill!
        if (e.kind === "windmill") {
          ctx.save();
          ctx.translate(Math.round(e.x), Math.round(e.y - 34));
          ctx.rotate(state.simTime * 1.4 + e.phase);
          for (let k = 0; k < 4; k++) {
            ctx.rotate(Math.PI / 2);
            ctx.fillStyle = "#523828";
            ctx.fillRect(-1, 0, 2, 17);
            ctx.fillStyle = "#efe8d4";
            ctx.fillRect(1, 3, 4, 13);
          }
          ctx.restore();
        }
        // Subtle rising campfire smoke
        if (e.kind === "campfire" && Math.random() < 0.14) {
          spawnParticle(e.x + rand(-2, 2), e.y - 10, rand(-3, 5), -14, "rgba(218,220,224,0.65)", 1.0, 2, -6);
        }
      } else if (e.cat === "human") {
        ctx.fillStyle = "rgba(22, 28, 28, 0.34)";
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 1, 4, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        const frame = Math.floor(e.step) & 1;
        drawSprite(`human_${e.role}_${frame}`, e.x, e.y + 2, e.dir < 0);
        // Highlight ring when selected
        if (state.selected && state.selected.id === e.id) {
          ctx.strokeStyle = "#f2d672";
          ctx.lineWidth = 1;
          ctx.strokeRect(Math.round(e.x - 7), Math.round(e.y - 19), 14, 21);
        }
      } else if (e.cat === "animal") {
        ctx.fillStyle = "rgba(22, 28, 28, 0.28)";
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 1, e.kind === "rabbit" ? 3 : 6, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        const hop = e.kind === "rabbit" ? Math.abs(Math.sin(e.step)) * 2.5 : 0;
        drawSprite(e.kind, e.x, e.y + 2 - hop, e.dir < 0);
        if (state.selected && state.selected.id === e.id) {
          ctx.strokeStyle = "#f2d672";
          ctx.lineWidth = 1;
          ctx.strokeRect(Math.round(e.x - 9), Math.round(e.y - 18), 18, 20);
        }
      }
    }

    // 5. Soaring birds & ground shadows
    for (const b of state.birds) {
      ctx.fillStyle = "rgba(22, 30, 32, 0.16)";
      ctx.fillRect(Math.round(b.x), Math.round(b.y), 4, 2);
      const wing = Math.sin(b.phase) * 2;
      drawSprite("bird", b.x, b.y - b.alt + wing, b.vx < 0);
    }

    // 6. Meteors
    for (const m of state.meteors) {
      const u = clamp(m.t / m.dur, 0, 1);
      const cx = m.x + (m.tx - m.x) * u;
      const cy = m.y + (m.ty - m.y) * u;
      ctx.fillStyle = "#ffae42";
      ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff1b8";
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    }

    // 7. Particles & Lightning bolts
    for (const p of state.particles) {
      if (p.kind === "bolt") {
        ctx.strokeStyle = `rgba(255, 250, 198, ${p.life / p.maxLife})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x + 12, 0);
        ctx.lineTo(p.x - 6, p.y * 0.35);
        ctx.lineTo(p.x + 8, p.y * 0.68);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        continue;
      }
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 8. Rain / Snow overlay
    if (state.weather === "rain" || state.weather === "storm") {
      ctx.fillStyle = "rgba(186, 224, 248, 0.55)";
      for (const r of state.rainDrops) {
        ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 5);
      }
    } else if (state.weather === "snow" || (state.weather === "clear" && state.season === 3)) {
      ctx.fillStyle = "rgba(242, 248, 255, 0.85)";
      for (const r of state.rainDrops) {
        ctx.fillRect(Math.round(r.x), Math.round(r.y), 2, 2);
      }
    }

    // 9. Real-Time Day / Night / Season Grading
    drawDayNightOverlay();

    // 10. Lightning / Meteor white flash
    if (state.lightningFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 250, 225, ${state.lightningFlash * 0.55})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  // ---------------- HUD & Inspector ----------------
  function updateHUD() {
    const curEra = ERAS[state.era];
    const nextEra = ERAS[state.era + 1];
    elEraName.textContent = curEra.name;
    let pct = 100;
    if (nextEra) {
      pct = clamp(((state.progress - curEra.need) / (nextEra.need - curEra.need)) * 100, 0, 100);
    }
    elEraPct.textContent = `${Math.round(pct)}%`;
    elEraFill.style.width = `${pct}%`;
    elEraBar.setAttribute("aria-valuenow", String(Math.round(pct)));

    const humans = state.entities.filter((e) => e.cat === "human").length;
    const animals = state.entities.filter((e) => e.cat === "animal").length + state.birds.length;
    elTime.textContent = `Y${state.year} ${SEASONS[state.season]}`;
    elHumans.textContent = String(humans);
    elAnimals.textContent = String(animals);
    elWood.textContent = String(Math.floor(state.stock.wood));
    elFood.textContent = String(Math.floor(state.stock.food));
    elStone.textContent = `${Math.floor(state.stock.stone)}${state.stock.ore > 0 ? `+${Math.floor(state.stock.ore)}` : ""}`;
  }

  function refreshInspector() {
    const e = state.selected;
    if (!e || !state.entities.includes(e)) {
      inspector.hidden = true;
      state.selected = null;
      return;
    }
    inspector.hidden = false;
    if (e.cat === "human") {
      inspTitle.textContent = e.name;
      inspSub.textContent = `${ROLE_COLORS[e.role]} · ${e.mood}`;
      inspBody.innerHTML =
        `<div class="insp-row"><span>Task</span><span>${e.task}</span></div>` +
        `<div class="insp-row"><span>Age</span><span>${e.age} yrs</span></div>` +
        `<div class="insp-row"><span>Hunger</span><span>${Math.round(e.hunger)}%</span></div>` +
        `<div class="insp-row"><span>Energy</span><span>${Math.round(e.energy)}%</span></div>` +
        `<div class="insp-row"><span>Carrying</span><span>${e.carry ? `${e.carry.amt} ${e.carry.type}` : "Nothing"}</span></div>`;
    } else if (e.cat === "animal") {
      inspTitle.textContent = e.kind[0].toUpperCase() + e.kind.slice(1);
      inspSub.textContent = "Wild Fauna";
      inspBody.innerHTML =
        `<div class="insp-row"><span>Status</span><span>Grazing & roaming</span></div>` +
        `<div class="insp-row"><span>Health</span><span>${Math.round(e.hp)}%</span></div>`;
    } else if (e.cat === "building") {
      inspTitle.textContent = e.kind.replace("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());
      inspSub.textContent = "Settlement Structure";
      inspBody.innerHTML =
        `<div class="insp-row"><span>Era</span><span>${ERAS[state.era].name}</span></div>` +
        `<div class="insp-row"><span>Condition</span><span>100%</span></div>`;
    } else {
      inspTitle.textContent = e.kind.replace("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());
      inspSub.textContent = "Natural Resource";
      inspBody.innerHTML =
        `<div class="insp-row"><span>Wood</span><span>${e.wood}</span></div>` +
        `<div class="insp-row"><span>Food</span><span>${Math.round(e.food)}</span></div>` +
        `<div class="insp-row"><span>Stone/Ore</span><span>${e.stone}/${e.ore}</span></div>`;
    }
  }

  // ---------------- Responsive Viewport Layout ----------------
  function layoutCanvas() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fit = Math.min(vw / W, vh / H);
    const scale = Math.max(0.45, fit * state.zoom);
    canvas.style.width = `${Math.round(W * scale)}px`;
    canvas.style.height = `${Math.round(H * scale)}px`;
    canvas.style.transform = `translate(${Math.round(state.panX)}px, ${Math.round(state.panY)}px)`;
  }

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  // ---------------- Pointer Interactions ----------------
  let painting = false;
  let panning = false;
  let panStartX = 0, panStartY = 0, startPanX = 0, startPanY = 0;

  function applyToolAt(wx, wy, isDrag = false) {
    if (wx < 0 || wx >= W || wy < 0 || wy >= H) return;
    const cat = state.toolCat;
    const sub = state.toolSub[cat];

    if (cat === "inspect" && !isDrag) {
      let best = null, bd = 20;
      for (const e of state.entities) {
        const d = dist(wx, wy, e.x, e.y - (e.cat === "flora" ? 10 : 8));
        if (d < bd) { bd = d; best = e; }
      }
      state.selected = best;
      refreshInspector();
      if (best) sfxPop();
      return;
    }

    if (cat === "terrain") {
      sculptTerrain(sub, wx, wy);
      return;
    }

    if (isDrag) return;

    if (cat === "human") {
      if (isWater(wx, wy)) { toast("Place humans on dry land!"); return; }
      spawnHuman(wx, wy);
      burst(wx, wy, "#e8c468", 8);
      addProgress(6);
      sfxPop();
    } else if (cat === "animal") {
      if (sub !== "bird" && isWater(wx, wy)) { toast("Place land animals on dry ground!"); return; }
      spawnAnimal(sub, wx, wy);
      burst(wx, wy, "#9fd89c", 7);
      sfxPop();
    } else if (cat === "flora") {
      if (isWater(wx, wy)) { toast("Cannot plant trees in water!"); return; }
      spawnFlora(sub, wx, wy);
      burst(wx, wy, "#72bf78", 8);
      sfxPop();
    } else if (cat === "build") {
      if (isWater(wx, wy) && sub !== "dock") { toast("Build structures on land!"); return; }
      spawnBuilding(sub, wx, wy);
      addProgress(22);
      burst(wx, wy, "#e8c468", 12);
      sfxBuild();
    } else if (cat === "weather") {
      if (sub === "bless") applyBlessing(wx, wy);
      else {
        state.weather = sub;
        toast(`Weather changed to ${sub}.`);
        sfxPop();
      }
    } else if (cat === "disaster") {
      if (sub === "meteor") summonMeteor(wx, wy);
      else summonLightning(wx, wy);
    }
  }

  canvas.addEventListener("pointerdown", (ev) => {
    initAudio();
    if (ev.button === 1 || ev.button === 2 || ev.shiftKey) {
      panning = true;
      panStartX = ev.clientX; panStartY = ev.clientY;
      startPanX = state.panX; startPanY = state.panY;
      return;
    }
    const { x, y } = clientToWorld(ev.clientX, ev.clientY);
    painting = true;
    applyToolAt(x, y, false);
  });

  window.addEventListener("pointermove", (ev) => {
    if (panning) {
      state.panX = startPanX + (ev.clientX - panStartX);
      state.panY = startPanY + (ev.clientY - panStartY);
      layoutCanvas();
      return;
    }
    if (painting && state.toolCat === "terrain") {
      const { x, y } = clientToWorld(ev.clientX, ev.clientY);
      applyToolAt(x, y, true);
    }
  });

  window.addEventListener("pointerup", () => { painting = false; panning = false; });
  canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());

  viewport.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const factor = ev.deltaY < 0 ? 1.15 : 1 / 1.15;
    state.zoom = clamp(state.zoom * factor, 0.75, 4.0);
    layoutCanvas();
  }, { passive: false });

  // ---------------- UI Dock Wiring ----------------
  function renderSubbar() {
    const vars = TOOL_VARIANTS[state.toolCat] || [];
    if (!vars.length) {
      subbar.hidden = true;
      subbar.innerHTML = "";
      return;
    }
    subbar.hidden = false;
    subbar.innerHTML = "";
    for (const v of vars) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sub-btn" + (state.toolSub[state.toolCat] === v.id ? " active" : "");
      btn.innerHTML = `<span aria-hidden="true">${v.icon}</span><span>${v.label}</span>`;
      btn.addEventListener("click", () => {
        initAudio();
        state.toolSub[state.toolCat] = v.id;
        if (state.toolCat === "weather" && v.id !== "bless") {
          state.weather = v.id;
          toast(`Weather: ${v.label}`);
        }
        renderSubbar();
      });
      subbar.appendChild(btn);
    }
  }

  document.querySelectorAll(".tool-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      initAudio();
      document.querySelectorAll(".tool-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.toolCat = btn.dataset.cat;
      renderSubbar();
    });
  });

  document.querySelectorAll("[data-speed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      initAudio();
      setSpeed(Number(btn.dataset.speed));
    });
  });

  function setSpeed(s) {
    state.speed = s;
    document.querySelectorAll("[data-speed]").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.speed) === s);
    });
  }

  document.getElementById("btnDayCycle").addEventListener("click", () => {
    state.dayCycle = !state.dayCycle;
    if (!state.dayCycle) state.tod = 0.45;
    toast(state.dayCycle ? "Day/night cycle ON" : "Locked to bright daylight");
  });

  document.getElementById("btnSound").addEventListener("click", (ev) => {
    initAudio();
    state.soundOn = !state.soundOn;
    ev.currentTarget.textContent = state.soundOn ? "🔊" : "🔇";
    if (state.soundOn) sfxPop();
  });

  document.getElementById("btnCenter").addEventListener("click", () => {
    state.zoom = 1; state.panX = 0; state.panY = 0; layoutCanvas();
  });

  document.getElementById("btnReset").addEventListener("click", () => {
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
    state.terrainDirty = false;
    state.decalDirty = false;
    state.cachedTerrainUrl = null;
    state.cachedDecalUrl = null;
    initWorld();
    saveGame();
  });

  document.getElementById("inspClose").addEventListener("click", () => {
    state.selected = null;
    inspector.hidden = true;
  });

  window.addEventListener("keydown", (ev) => {
    if (ev.key === " ") { ev.preventDefault(); setSpeed(state.speed === 0 ? 1 : 0); }
    else if (ev.key === "1") setSpeed(1);
    else if (ev.key === "2") setSpeed(2);
    else if (ev.key === "4") setSpeed(4);
    else if (ev.key === "r" || ev.key === "R") { state.zoom = 1; state.panX = 0; state.panY = 0; layoutCanvas(); }
    else if (ev.key === "Escape") {
      state.toolCat = "inspect";
      document.querySelectorAll(".tool-btn").forEach((b) => b.classList.toggle("active", b.dataset.cat === "inspect"));
      renderSubbar();
    } else if (ev.key === "+" || ev.key === "=") {
      state.zoom = clamp(state.zoom * 1.15, 0.75, 4.0); layoutCanvas();
    } else if (ev.key === "-") {
      state.zoom = clamp(state.zoom / 1.15, 0.75, 4.0); layoutCanvas();
    } else if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") { state.panX += 24; layoutCanvas(); }
    else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") { state.panX -= 24; layoutCanvas(); }
    else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") { state.panY += 24; layoutCanvas(); }
    else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") { state.panY -= 24; layoutCanvas(); }
  });

  window.addEventListener("resize", layoutCanvas);

  // ---------------- Save Persistence & Background/Offline Progression ----------------
  const SAVE_KEY = "terra_pixel_save_v1";
  const MAX_OFFLINE_SEC = 86400; // cap catch-up at 24 hours

  function formatDuration(sec) {
    if (sec < 60) return `${Math.round(sec)}s`;
    const m = Math.floor(sec / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
  }

  function saveGame() {
    if (!masterImg || !sceneMeta) return;
    try {
      if (state.terrainDirty) {
        state.cachedTerrainUrl = terrainCanvas.toDataURL("image/png");
        state.terrainDirty = false;
      }
      if (state.decalDirty) {
        state.cachedDecalUrl = decalCanvas.toDataURL("image/png");
        state.decalDirty = false;
      }
      state.lastActiveAt = Date.now();
      const payload = {
        v: 1,
        savedAt: state.lastActiveAt,
        speed: state.speed,
        dayCycle: state.dayCycle,
        tod: state.tod,
        year: state.year,
        season: state.season,
        dayTime: state.dayTime,
        weather: state.weather,
        era: state.era,
        progress: state.progress,
        stock: state.stock,
        entities: state.entities,
        birds: state.birds,
        boats: state.boats,
        fish: state.fish,
        nextId: state.nextId,
        simTime: state.simTime,
        birthTimer: state.birthTimer,
        buildTimer: state.buildTimer,
        terrainUrl: state.cachedTerrainUrl,
        decalUrl: state.cachedDecalUrl,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (err) {
      // If quota exceeded, retry without cached terrain/decal image blobs
      try {
        const lean = {
          v: 1,
          savedAt: Date.now(),
          speed: state.speed,
          dayCycle: state.dayCycle,
          tod: state.tod,
          year: state.year,
          season: state.season,
          dayTime: state.dayTime,
          weather: state.weather,
          era: state.era,
          progress: state.progress,
          stock: state.stock,
          entities: state.entities,
          birds: state.birds,
          boats: state.boats,
          fish: state.fish,
          nextId: state.nextId,
          simTime: state.simTime,
          birthTimer: state.birthTimer,
          buildTimer: state.buildTimer,
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(lean));
      } catch (_) {}
    }
  }

  function applyOfflineProgress(rawSec) {
    if (state.speed === 0) return;
    const elapsed = clamp(rawSec, 0, MAX_OFFLINE_SEC);
    if (elapsed < 5) return;

    const effSec = elapsed * clamp(state.speed, 1, 2);
    const startEra = state.era;

    // 1. Advance time of day, seasons & years
    if (state.dayCycle) {
      state.tod = (state.tod + effSec * 0.012) % 1;
    }
    state.dayTime += effSec;
    while (state.dayTime >= 42) {
      state.dayTime -= 42;
      state.season = (state.season + 1) % 4;
      if (state.season === 0) state.year++;
    }
    state.simTime += effSec;

    // 2. Simulate resource gathering by living humans & farms
    const humans = state.entities.filter((e) => e.cat === "human");
    const farms = countBuilding("farm");
    const gatherers = humans.filter((h) => h.role === "gatherer").length;
    const farmers = humans.filter((h) => h.role === "farmer").length;
    const builders = humans.filter((h) => h.role === "builder" || h.role === "explorer").length;

    const cycles = effSec / 9.0; // ~1 delivery per 9 seconds per worker
    const woodGain = Math.round(cycles * gatherers * 2.4);
    const foodGain = Math.round(cycles * (farmers * 3.0 + farms * 1.8));
    const stoneGain = Math.round(cycles * builders * 1.3);
    const oreGain = Math.round(cycles * builders * 0.45);

    state.stock.wood += woodGain;
    state.stock.food += foodGain;
    state.stock.stone += stoneGain;
    state.stock.ore += oreGain;

    // 3. Simulate offline population growth (capped at 24)
    const births = Math.min(
      Math.max(0, 24 - humans.length),
      Math.floor(effSec / 55),
      Math.floor(state.stock.food / 24)
    );
    const vc = sceneMeta.village_center;
    for (let i = 0; i < births; i++) {
      state.stock.food -= 8;
      spawnHuman(vc.x + rand(-18, 18), vc.y + rand(8, 26));
    }

    // 4. Advance civilization progress & auto-build structures
    const progGain = (woodGain + foodGain + stoneGain) * 0.32 + births * 12 + oreGain * 0.8;
    addProgress(progGain);
    const buildTries = Math.min(6, Math.floor(effSec / 25));
    for (let i = 0; i < buildTries; i++) {
      tryAutoBuild();
    }

    // 5. Regenerate berries & clear fires if long enough passed
    for (const e of state.entities) {
      if (e.cat === "flora") {
        e.burning = 0;
        if (e.kind === "berry") e.food = 28;
      } else if (e.cat === "human") {
        e.hunger = Math.min(100, e.hunger + 20);
        e.energy = 100;
      }
    }

    // 6. Summary notification
    const parts = [];
    if (woodGain > 0) parts.push(`+${woodGain} wood`);
    if (foodGain > 0) parts.push(`+${foodGain} food`);
    if (stoneGain > 0) parts.push(`+${stoneGain} stone`);
    if (births > 0) parts.push(`+${births} villagers`);
    if (state.era > startEra) parts.push(`reached ${ERAS[state.era].name}`);
    const summary = parts.length ? parts.join(", ") : "peaceful valley";
    toast(`⏳ Away ${formatDuration(elapsed)}: ${summary}`, true);
    updateHUD();
    saveGame();
  }

  async function loadGame() {
    let raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (_) { return false; }
    if (!raw) return false;
    try {
      const d = JSON.parse(raw);
      if (!d || d.v !== 1 || !Array.isArray(d.entities)) return false;

      state.speed = typeof d.speed === "number" ? d.speed : 1;
      state.dayCycle = typeof d.dayCycle === "boolean" ? d.dayCycle : true;
      state.tod = typeof d.tod === "number" ? d.tod : 0.28;
      state.year = d.year || 1;
      state.season = d.season || 0;
      state.dayTime = d.dayTime || 0;
      state.weather = d.weather || "clear";
      state.era = d.era || 0;
      state.progress = d.progress || 0;
      state.stock = Object.assign({ wood: 14, food: 24, stone: 8, ore: 0 }, d.stock || {});
      state.entities = d.entities;
      state.birds = Array.isArray(d.birds) ? d.birds : [];
      state.boats = Array.isArray(d.boats) ? d.boats : [];
      state.fish = Array.isArray(d.fish) ? d.fish : [];
      state.nextId = d.nextId || (state.entities.length + 10);
      state.simTime = d.simTime || 0;
      state.birthTimer = typeof d.birthTimer === "number" ? d.birthTimer : 16;
      state.buildTimer = typeof d.buildTimer === "number" ? d.buildTimer : 7;
      state.cachedTerrainUrl = d.terrainUrl || null;
      state.cachedDecalUrl = d.decalUrl || null;

      // Sync speed buttons in UI
      setSpeed(state.speed);

      // Restore sculpted terrain & decals if present
      if (d.terrainUrl) {
        try {
          const im = await loadImage(d.terrainUrl);
          tctx.clearRect(0, 0, W, H);
          tctx.drawImage(im, 0, 0);
        } catch (_) {}
      }
      if (d.decalUrl) {
        try {
          const dm = await loadImage(d.decalUrl);
          dctx.clearRect(0, 0, W, H);
          dctx.drawImage(dm, 0, 0);
        } catch (_) {}
      }

      updateHUD();
      const elapsedSec = (Date.now() - (d.savedAt || Date.now())) / 1000;
      if (elapsedSec >= 5) {
        applyOfflineProgress(elapsedSec);
      } else {
        toast("Welcome back! Valley loaded.", true);
      }
      state.lastActiveAt = Date.now();
      return true;
    } catch (err) {
      console.warn("Could not load save:", err);
      return false;
    }
  }

  // Save on exit / background and catch up when returning!
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      saveGame();
    } else {
      const elapsed = (Date.now() - state.lastActiveAt) / 1000;
      state.lastActiveAt = Date.now();
      lastT = performance.now();
      if (elapsed >= 5) applyOfflineProgress(elapsed);
    }
  });
  window.addEventListener("pagehide", saveGame);
  window.addEventListener("beforeunload", saveGame);

  // Capacitor native Android lifecycle hook (no-op on web)
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    window.Capacitor.Plugins.App.addListener("appStateChange", ({ isActive }) => {
      if (!isActive) {
        saveGame();
      } else {
        const elapsed = (Date.now() - state.lastActiveAt) / 1000;
        state.lastActiveAt = Date.now();
        lastT = performance.now();
        if (elapsed >= 5) applyOfflineProgress(elapsed);
      }
    });
  }

  // ---------------- Main Loop ----------------
  let lastT = performance.now();
  function loop(now) {
    const dt = (now - lastT) / 1000;
    lastT = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Expose tiny read-only debug handle for testing
  window.__terra = { state, applyToolAt, addProgress, summonMeteor, initWorld, saveGame, applyOfflineProgress };

  loadAssets()
    .then(async () => {
      const loaded = await loadGame();
      if (!loaded) {
        initWorld();
        saveGame();
      }
      renderSubbar();
      layoutCanvas();
      loader.classList.add("done");
      setTimeout(() => loader.remove(), 350);
      requestAnimationFrame(loop);
    })
    .catch((err) => {
      console.error("Terra Pixel failed to load assets:", err);
      loader.querySelector(".loader-sub").textContent = "Failed to load assets. Refresh to retry.";
    });
})();
