// FIGHTER — complete fixed first-person game

(() => {
  const CDN_FALLBACK =
    "https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js";

  function showError(message) {
    document.body.innerHTML = "";
    document.body.style.cssText =
      "margin:0;min-height:100vh;display:grid;place-items:center;" +
      "background:#07101a;color:#dff5ff;font:18px Arial;text-align:center;padding:24px";
    document.body.textContent = message;
  }

  if (!window.THREE) {
    const script = document.createElement("script");
    script.src = CDN_FALLBACK;
    script.onload = () => location.reload();
    script.onerror = () =>
      showError("Three.js could not load. Check your internet connection.");
    document.head.appendChild(script);
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (error) {
    showError("WebGL could not start. Enable hardware acceleration and reload.");
    return;
  }

  document.title = "FIGHTER";
  document.body.style.cssText =
    "margin:0;overflow:hidden;background:#07101a;font-family:Arial,sans-serif";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101a);
  scene.fog = new THREE.Fog(0x07101a, 24, 62);

  const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  camera.rotation.order = "YXZ";
  scene.add(camera);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  // ---------- Interface ----------

  const style = document.createElement("style");
  style.textContent = `
    * { box-sizing: border-box; }

    #hud {
      position:fixed;z-index:3;top:12px;left:50%;display:none;
      width:min(440px,calc(100vw - 20px));padding:12px 15px;
      transform:translateX(-50%);color:#edf7ff;
      background:linear-gradient(135deg,rgba(6,20,31,.96),rgba(12,31,45,.88));
      border:1px solid rgba(120,215,255,.48);
      border-left:4px solid #8ddfff;
      clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);
      box-shadow:0 10px 35px #0009,inset 0 0 22px #72cbff12;
      font:12px Arial,sans-serif;
    }

    #hud-title {
      margin-bottom:8px;color:#aeeaff;text-align:center;
      font-size:17px;font-weight:bold;letter-spacing:5px;
      text-transform:uppercase;text-shadow:0 0 12px #70d8ff;
    }

    .stat {
      display:grid;grid-template-columns:58px 1fr 66px;
      gap:8px;align-items:center;margin:5px 0;
    }

    .bar {
      height:10px;overflow:hidden;
      background:#ffffff16;
      clip-path:polygon(4px 0,100% 0,100% 100%,0 100%,0 4px);
    }

    .fill { width:100%;height:100%;transition:width .15s; }
    #health-fill { background:linear-gradient(90deg,#8b2635,#ff5d66); }
    #mana-fill { background:linear-gradient(90deg,#1f5b99,#67d8ff); }
    #xp-fill { background:linear-gradient(90deg,#2e65a2,#88caff); }
    #boss-fill { background:linear-gradient(90deg,#78213a,#ff4b67); }

    #level-text {
      color:#b8eaff;font-weight:bold;text-shadow:0 0 8px #70d8ff55;
    }

    #info {
      display:flex;justify-content:space-between;gap:8px;
      margin-top:8px;color:#b6cddd;
    }

    #boss-box { display:none;margin-top:9px; }
    #boss-name {
      margin-bottom:4px;color:#ff8398;text-align:center;
      font-weight:bold;letter-spacing:1px;
    }
    #target-box { display:none;margin-top:9px; }
    #target-name {
      margin-bottom:4px;color:#c9efff;text-align:center;
      font-weight:bold;letter-spacing:1px;
    }
    #target-fill {
      background:linear-gradient(90deg,#217cad,#6edfff);
    }

    #notice {
      position:fixed;z-index:30;top:145px;left:50%;display:none;
      max-width:90vw;padding:9px 14px;transform:translateX(-50%);
      color:#dff8ff;background:rgba(5,21,32,.92);
      border:1px solid #79dfff55;
      clip-path:polygon(8px 0,100% 0,100% 100%,0 100%,0 8px);
      text-align:center;font-size:14px;pointer-events:none;
      box-shadow:0 8px 25px #0008;
    }

    #hint {
      position:fixed;z-index:3;bottom:12px;left:50%;display:none;
      max-width:95vw;padding:8px 12px;transform:translateX(-50%);
      color:#cfe9f4;background:rgba(5,16,25,.86);
      border:1px solid #78ceea44;border-radius:3px;
      text-align:center;font-size:12px;pointer-events:none;
    }

    #crosshair {
      position:fixed;z-index:2;left:50%;top:50%;display:none;
      width:9px;height:9px;transform:translate(-50%,-50%);
      border:1px solid #dff9ffb0;border-radius:50%;pointer-events:none;
    }

    #pause {
      position:fixed;z-index:15;right:18px;top:18px;display:none;
      padding:9px 14px;color:#cbefff;
      background:rgba(5,20,32,.92);
      border:1px solid #78dfff88;border-radius:3px;
      cursor:pointer;text-transform:uppercase;letter-spacing:1px;
    }

    #fps-counter {
      position:fixed;z-index:25;top:58px;right:18px;
      padding:6px 9px;color:#bcecff;
      background:rgba(5,20,32,.82);
      border:1px solid #78dfff55;border-radius:3px;
      font:12px/1.2 monospace;letter-spacing:1px;
      pointer-events:none;
    }

    #overlay {
      position:fixed;z-index:20;inset:0;display:flex;
      align-items:center;justify-content:center;padding:14px;
      color:#edf9ff;
      background:
        radial-gradient(circle at 70% 45%,rgba(42,112,156,.12),transparent 30%),
        linear-gradient(90deg,rgba(3,12,20,.97),rgba(5,16,26,.92));
    }

    #card {
      width:min(540px,100%);max-height:92vh;overflow:auto;
      padding:28px;background:rgba(5,19,30,.97);
      border:1px solid #78dfff66;border-left:5px solid #83dcff;
      clip-path:polygon(18px 0,100% 0,100% calc(100% - 18px),calc(100% - 18px) 100%,0 100%,0 18px);
      box-shadow:0 22px 80px #000c,inset 0 0 40px #70cfff08;
    }

    #card h1 {
      margin:0;color:#dff8ff;
      font-size:clamp(30px,7vw,48px);
      letter-spacing:5px;text-transform:uppercase;
      text-shadow:0 0 18px #74dafb88;
    }

    #card p { color:#adc4d0;line-height:1.5; }

    .button {
      width:100%;margin-top:9px;padding:13px;border:0;
      border-radius:2px;color:#09202d;
      background:linear-gradient(90deg,#86dbff,#c9efff);
      font-size:14px;font-weight:bold;cursor:pointer;
      letter-spacing:1px;text-transform:uppercase;
    }

    .button:hover {
      background:#e0f7ff;
      box-shadow:0 0 18px #87dcff55;
    }

    .secondary {
      color:#bfeaff;
      background:rgba(89,175,218,.12);
      border:1px solid #78ceec55;
    }

    .breath-select {
      width:100%;margin-top:8px;padding:12px;
      color:#edf9ff;background:#0b2637;
      border:1px solid #78ceec88;border-radius:2px;
      font-size:15px;
    }

    .breath-move {
      margin:6px 0;padding:8px 10px;
      color:#cfe9f4;background:#ffffff0b;
      border-left:2px solid #83dcff;
      font-size:13px;
    }

    .bind-row {
      display:flex;justify-content:space-between;align-items:center;
      gap:10px;margin:8px 0;color:#cee6f1;font-size:13px;
    }

    #replay-floor {
      width:110px;padding:8px;color:#d9eff8;color-scheme:dark;
      background:#102938;border:1px solid #69bfe155;border-radius:3px;
    }

    .bind-button,.upgrade {
      padding:8px;color:#cdefff;background:#102938;
      border:1px solid #69bfe155;border-radius:3px;cursor:pointer;
    }

    .upgrade {
      display:block;width:100%;margin:7px 0;padding:12px;
      color:#d8eff8;text-align:left;
    }

    .upgrade.selected {
      border-color:#87dcff;
      background:#173c51;
      box-shadow:inset 3px 0 #91dfff;
    }

    .upgrade:disabled { cursor:not-allowed;opacity:.5; }

    #fighter-menu {
      position:fixed;z-index:8;left:0;top:0;bottom:0;
      display:none;width:min(460px,38vw);min-width:340px;
      padding:28px 25px 25px 38px;
      color:#d9eff8;
      background:linear-gradient(90deg,rgba(2,11,18,.96),rgba(3,14,23,.82) 78%,transparent);
      text-shadow:0 1px 3px #000;
    }

    #fighter-logo {
      margin:0 0 14px;color:#effaff;
      font-size:clamp(34px,5vw,72px);line-height:.9;
      letter-spacing:10px;text-transform:uppercase;
      text-shadow:0 0 2px #dffaff,0 0 14px #55caff,8px 8px 0 rgba(39,99,128,.22);
    }

    #fighter-subtitle {
      margin:0 0 24px;color:#65b8db;
      font-size:12px;letter-spacing:5px;text-transform:uppercase;
    }

    .fighter-section {
      margin:6px 0;color:#5d9ab6;
      font-size:11px;letter-spacing:3px;text-transform:uppercase;
    }

    .fighter-option {
      width:100%;margin:2px 0;padding:8px 8px 8px 0;
      border:0;background:transparent;text-align:left;
      color:#668ba0;font-size:22px;text-transform:uppercase;
      cursor:pointer;text-shadow:0 1px 4px #000;
      transition:color .12s,padding .12s,text-shadow .12s;
    }

    .fighter-option:hover,.fighter-option.active {
      padding-left:12px;color:#f1fbff;
      text-shadow:0 0 12px #72d8ff;
    }

    .fighter-option.active::before {
      content:"";display:inline-block;width:7px;height:7px;
      margin-right:12px;vertical-align:3px;
      border:1px solid #dffaff;transform:rotate(45deg);
      box-shadow:0 0 8px #75d6ff;
    }

    #fighter-footer {
      position:absolute;left:38px;bottom:24px;
      color:#7898a7;font-size:11px;letter-spacing:1px;
    }

    #fighter-status {
      position:absolute;right:-330px;top:32px;
      width:300px;padding:16px;
      color:#cbe4ef;
      background:linear-gradient(135deg,rgba(4,17,27,.88),rgba(8,29,42,.72));
      border-left:2px solid #66bee155;
      font-size:12px;pointer-events:none;
    }

    .fighter-stat {
      display:flex;justify-content:space-between;margin:7px 0;
    }

    .fighter-stat strong { color:#effaff; }

    #fighter-status h3 {
      margin:0 0 10px;color:#87d8f9;
      font-size:12px;letter-spacing:3px;text-transform:uppercase;
    }

    @media(max-width:700px) {
      #hud { top:6px;padding:8px 10px; }
      #hint { bottom:6px;font-size:10px; }
      #card { padding:18px; }
      #fighter-menu {
        width:100%;min-width:0;padding:22px 20px;
        background:linear-gradient(90deg,rgba(2,11,18,.97),rgba(3,14,23,.82));
      }
      #fighter-status {
        position:static;width:auto;margin-top:18px;
      }
    }
  `;
  document.head.appendChild(style);

  const hud = document.createElement("div");
  hud.id = "hud";
  hud.innerHTML = `
    <div id="hud-title">FIGHTER</div>
    <div class="stat"><strong>HEALTH</strong><div class="bar"><div id="health-fill" class="fill"></div></div><span id="health-text"></span></div>
    <div class="stat"><strong>MANA</strong><div class="bar"><div id="mana-fill" class="fill"></div></div><span id="mana-text"></span></div>
    <div class="stat"><strong>XP</strong><div class="bar"><div id="xp-fill" class="fill"></div></div><span id="level-text"></span></div>
    <div id="info"><span id="floor-text"></span><span id="enemy-count"></span><span id="gold-text"></span></div>
    <div id="target-box">
      <div id="target-name"></div>
      <div class="stat"><strong>ENEMY</strong><div class="bar"><div id="target-fill" class="fill"></div></div><span id="target-health"></span></div>
    </div>
    <div id="boss-box"><div id="boss-name"></div><div class="bar"><div id="boss-fill" class="fill"></div></div></div>
  `;
  document.body.appendChild(hud);

  const fighterMenu = document.createElement("aside");
  fighterMenu.id = "fighter-menu";
  fighterMenu.style.display = "none";
  document.body.appendChild(fighterMenu);

  const notice = document.createElement("div");
  notice.id = "notice";
  document.body.appendChild(notice);

  const hint = document.createElement("div");
  hint.id = "hint";
  document.body.appendChild(hint);

  const crosshair = document.createElement("div");
  crosshair.id = "crosshair";
  document.body.appendChild(crosshair);

  const pauseButton = document.createElement("button");
  pauseButton.id = "pause";
  pauseButton.textContent = "Pause";
  document.body.appendChild(pauseButton);

  const fpsCounter = document.createElement("div");
  fpsCounter.id = "fps-counter";
  fpsCounter.textContent = "FPS: --";
  document.body.appendChild(fpsCounter);

  const overlay = document.createElement("div");
  overlay.id = "overlay";
  overlay.innerHTML = '<section id="card"></section>';
  document.body.appendChild(overlay);
  const card = document.getElementById("card");

  // ---------- Lighting ----------

  scene.add(new THREE.HemisphereLight(0xb7c9ff, 0x302719, 1.35));

  const sun = new THREE.DirectionalLight(0xffdfad, 1.8);
  sun.position.set(-10, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const ambientBlue = new THREE.PointLight(0x457bff, 1.1, 32);
  ambientBlue.position.set(-8, 5, -8);
  scene.add(ambientBlue);

  // ---------- Room ----------

  const ROOM_RADIUS = 18;
  const MAX_DUNGEON_FLOOR = 500;
  const DUNGEON_MAPS = [
    {
      name: "Whispering Caverns",
      feature: "stalactites",
      background: 0x07101a,
      floor: 0x343542,
      wall: 0x272a36,
      glow: 0xffbd63,
      rune: 0x8870df
    },
    {
      name: "Ember Grotto",
      feature: "ember",
      background: 0x170a08,
      floor: 0x38332f,
      wall: 0x302620,
      glow: 0xff843d,
      rune: 0xd89052
    },
    {
      name: "Prism Cavern",
      feature: "crystals",
      background: 0x06161a,
      floor: 0x29383a,
      wall: 0x202c30,
      glow: 0x60d6d1,
      rune: 0x55bdb2
    },
    {
      name: "Mushroom Hollow",
      feature: "fungal",
      background: 0x071810,
      floor: 0x3c3039,
      wall: 0x30202c,
      glow: 0xff658c,
      rune: 0xd25b91
    },
    {
      name: "Forgotten Ruins",
      feature: "ruins",
      background: 0x100b1b,
      floor: 0x342d43,
      wall: 0x251e35,
      glow: 0xc07bff,
      rune: 0xa477ff
    }
  ];
  let roomObjects = [];
  let torchLights = [];

  function makeStoneTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    context.fillStyle = "#b5b4b1";
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 1800; i++) {
      const shade = 155 + Math.floor(Math.random() * 85);
      const size = 1 + Math.random() * 3;
      context.fillStyle = `rgba(${shade},${shade},${shade},${Math.random() * 0.22})`;
      context.fillRect(
        Math.random() * canvas.width,
        Math.random() * canvas.height,
        size,
        size
      );
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return texture;
  }

  const stoneTexture = makeStoneTexture();
  const disposedGeometries = new WeakSet();
  const disposedMaterials = new WeakSet();

  function disposeObject3D(object) {
    object.traverse(part => {
      if (part.geometry && !disposedGeometries.has(part.geometry)) {
        disposedGeometries.add(part.geometry);
        part.geometry.dispose();
      }
      if (part.material) {
        const materials = Array.isArray(part.material)
          ? part.material
          : [part.material];
        for (const material of materials) {
          if (disposedMaterials.has(material)) continue;
          disposedMaterials.add(material);
          material.dispose();
        }
      }
    });
  }

  function clearRoom() {
    for (const object of roomObjects) {
      scene.remove(object);
      disposeObject3D(object);
    }
    roomObjects = [];
    torchLights = [];
  }

  function addRoomObject(object) {
    scene.add(object);
    roomObjects.push(object);
  }

  function buildRoom(floorNumber) {
    clearRoom();

    const theme = DUNGEON_MAPS[(floorNumber - 1) % DUNGEON_MAPS.length];
    scene.background.setHex(theme.background);
    scene.fog.color.setHex(theme.background);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(ROOM_RADIUS, ROOM_RADIUS, 0.8, 64),
      new THREE.MeshStandardMaterial({
        color: theme.floor,
        map: stoneTexture,
        bumpMap: stoneTexture,
        bumpScale: 0.08,
        roughness: 0.96
      })
    );
    floor.position.y = -0.45;
    floor.receiveShadow = true;
    addRoomObject(floor);

    const tileA = new THREE.MeshStandardMaterial({
      color: 0x77716b,
      map: stoneTexture,
      bumpMap: stoneTexture,
      bumpScale: 0.055,
      roughness: 0.96
    });
    const tileB = new THREE.MeshStandardMaterial({
      color: 0x615d5c,
      map: stoneTexture,
      bumpMap: stoneTexture,
      bumpScale: 0.055,
      roughness: 0.98
    });

    const tileGeometry = new THREE.BoxGeometry(1.92, 0.07, 1.92);
    const tileMeshes = [
      new THREE.InstancedMesh(tileGeometry, tileA, 289),
      new THREE.InstancedMesh(tileGeometry, tileB, 289)
    ];
    const tileCounts = [0, 0];
    const tileTransform = new THREE.Object3D();

    for (let x = -16; x <= 16; x += 2) {
      for (let z = -16; z <= 16; z += 2) {
        if (Math.hypot(x, z) > 17) continue;
        const materialIndex = Math.random() < 0.18 ? 1 : 0;
        tileTransform.position.set(x, 0.005, z);
        tileTransform.updateMatrix();
        tileMeshes[materialIndex].setMatrixAt(
          tileCounts[materialIndex]++,
          tileTransform.matrix
        );
      }
    }

    for (let i = 0; i < tileMeshes.length; i++) {
      tileMeshes[i].count = tileCounts[i];
      tileMeshes[i].instanceMatrix.needsUpdate = true;
      tileMeshes[i].computeBoundingSphere();
      tileMeshes[i].receiveShadow = true;
      addRoomObject(tileMeshes[i]);
    }

    const runeMaterial = new THREE.MeshStandardMaterial({
      color: theme.rune,
      emissive: theme.rune,
      emissiveIntensity: 0.55,
      metalness: 0.3
    });

    for (const radius of [3.2, 4.1, 5.2, 8.4, 12.6]) {
      const rune = new THREE.Mesh(
        new THREE.TorusGeometry(radius, radius > 6 ? 0.035 : 0.055, 8, 64),
        runeMaterial
      );
      rune.rotation.x = Math.PI / 2;
      rune.position.y = 0.09;
      addRoomObject(rune);
    }

    const radialInlayMaterial = new THREE.MeshBasicMaterial({
      color: theme.rune,
      transparent: true,
      opacity: 0.62
    });
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const inlay = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.018, 7.2),
        radialInlayMaterial
      );
      inlay.position.set(
        Math.sin(angle) * 8.9,
        0.055,
        Math.cos(angle) * 8.9
      );
      inlay.rotation.y = angle;
      addRoomObject(inlay);
    }

    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(19.5, 19.5, 7, 64, 1, true),
      new THREE.MeshStandardMaterial({
        color: theme.wall,
        map: stoneTexture,
        bumpMap: stoneTexture,
        bumpScale: 0.12,
        side: THREE.DoubleSide,
        roughness: 0.92
      })
    );
    wall.position.y = 2.8;
    addRoomObject(wall);

    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const x = Math.cos(angle) * 15.8;
      const z = Math.sin(angle) * 15.8;

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.95, 5.6, 8),
        new THREE.MeshStandardMaterial({
          color: 0x514b50,
          map: stoneTexture,
          bumpMap: stoneTexture,
          bumpScale: 0.1,
          roughness: 0.92
        })
      );
      pillar.position.set(x, 2.8, z);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      addRoomObject(pillar);

      for (const y of [0.15, 5.45]) {
        const capital = new THREE.Mesh(
          new THREE.CylinderGeometry(1.05, 1.05, 0.3, 8),
          pillar.material
        );
        capital.position.set(x, y, z);
        capital.castShadow = true;
        capital.receiveShadow = true;
        addRoomObject(capital);
      }

      const torch = new THREE.Group();
      torch.position.set(x, 4.8, z);

      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.4, 0.35, 8),
        new THREE.MeshStandardMaterial({
          color: 0x55515a,
          metalness: 0.45,
          roughness: 0.55
        })
      );
      torch.add(bowl);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.62, 7),
        new THREE.MeshStandardMaterial({
          color: theme.glow,
          emissive: theme.glow,
          emissiveIntensity: 1.3
        })
      );
      flame.position.y = 0.38;
      flame.rotation.x = Math.PI;
      torch.add(flame);

      const light = new THREE.PointLight(theme.glow, 1.15, 11);
      light.position.y = 0.45;
      torch.add(light);
      torchLights.push({
        light,
        flame,
        baseIntensity: light.intensity,
        phase: Math.random() * Math.PI * 2
      });
      addRoomObject(torch);
    }

    const formationMaterial = new THREE.MeshStandardMaterial({
      color: theme.wall,
      roughness: 0.94,
      metalness: 0.08
    });
    const crystalMaterial = new THREE.MeshStandardMaterial({
      color: theme.rune,
      emissive: theme.rune,
      emissiveIntensity: 0.65,
      metalness: 0.35,
      roughness: 0.3
    });

    for (let i = 0; i < 8; i++) {
      const angle = (i + 0.5) * Math.PI / 4;
      const radius = theme.feature === "crystals" ? 14.8 : 16.5;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (theme.feature === "stalactites") {
        const stalagmite = new THREE.Mesh(
          new THREE.ConeGeometry(0.5 + (i % 3) * 0.1, 2.4 + (i % 2) * 0.8, 6),
          formationMaterial
        );
        stalagmite.position.set(x, 1.2, z);
        stalagmite.castShadow = true;
        addRoomObject(stalagmite);

        const stalactite = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, 2.2 + (i % 3) * 0.35, 6),
          formationMaterial
        );
        stalactite.position.set(x, 5.7, z);
        stalactite.rotation.x = Math.PI;
        stalactite.castShadow = true;
        addRoomObject(stalactite);
      } else if (theme.feature === "ember") {
        const boulder = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.8 + (i % 2) * 0.25, 0),
          formationMaterial
        );
        boulder.position.set(x, 0.65, z);
        boulder.scale.set(1.3, 0.9, 1);
        boulder.rotation.set(i * 0.3, angle, i * 0.16);
        boulder.castShadow = true;
        addRoomObject(boulder);

        const ember = new THREE.Mesh(
          new THREE.ConeGeometry(0.22, 0.75, 5),
          crystalMaterial
        );
        ember.position.set(x, 1.15, z);
        addRoomObject(ember);
      } else if (theme.feature === "crystals") {
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.8 + (i % 3) * 0.18, 0),
          crystalMaterial
        );
        crystal.position.set(x, 1.5, z);
        crystal.scale.set(0.7, 2.4, 0.7);
        crystal.rotation.y = angle;
        crystal.castShadow = true;
        addRoomObject(crystal);
      } else if (theme.feature === "fungal") {
        const mushroom = new THREE.Group();
        mushroom.position.set(x, 0, z);
        mushroom.rotation.y = angle;
        mushroom.add(
          new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.24, 0.85, 8),
            formationMaterial
          )
        );
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.58, 12, 8),
          crystalMaterial
        );
        cap.position.y = 0.72;
        cap.scale.y = 0.58;
        mushroom.add(cap);
        mushroom.traverse(part => {
          if (part.isMesh) {
            part.castShadow = true;
            part.receiveShadow = true;
          }
        });
        addRoomObject(mushroom);
      } else {
        const brokenColumn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.58, 2.1 + (i % 3) * 0.35, 7),
          formationMaterial
        );
        brokenColumn.position.set(x, 0.8, z);
        brokenColumn.rotation.z = (i % 2 ? 1 : -1) * 0.16;
        brokenColumn.castShadow = true;
        addRoomObject(brokenColumn);
      }
    }
  }

  function buildHub() {
    clearRoom();
    scene.background.setHex(0x07101a);
    scene.fog.color.setHex(0x07101a);

    const stone = new THREE.MeshStandardMaterial({
      color: 0x454451,
      map: stoneTexture,
      bumpMap: stoneTexture,
      bumpScale: 0.08,
      roughness: 0.9
    });
    const trim = new THREE.MeshStandardMaterial({
      color: 0xb28b4c,
      metalness: 0.55,
      roughness: 0.4
    });

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(ROOM_RADIUS, ROOM_RADIUS, 0.8, 48),
      stone
    );
    floor.position.y = -0.45;
    floor.receiveShadow = true;
    addRoomObject(floor);

    for (const radius of [3.5, 5]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.1, 8, 48),
        new THREE.MeshStandardMaterial({
          color: 0xb28b4c,
          emissive: 0x3a2607,
          metalness: 0.4
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.05;
      addRoomObject(ring);
    }

    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(19.5, 19.5, 7, 48, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x292a36,
        map: stoneTexture,
        bumpMap: stoneTexture,
        bumpScale: 0.12,
        side: THREE.DoubleSide,
        roughness: 0.9
      })
    );
    wall.position.y = 2.8;
    addRoomObject(wall);

    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const x = Math.cos(angle) * 15.5;
      const z = Math.sin(angle) * 15.5;

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.8, 4.5, 8),
        stone
      );
      pillar.position.set(x, 2.25, z);
      pillar.castShadow = true;
      addRoomObject(pillar);

      const torch = new THREE.PointLight(0xffbd63, 1.1, 11);
      torch.position.set(x, 4.2, z);
      addRoomObject(torch);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.62, 7),
        new THREE.MeshStandardMaterial({
          color: 0xffbd63,
          emissive: 0xff7a2c,
          emissiveIntensity: 1.2
        })
      );
      flame.position.set(x, 4.25, z);
      addRoomObject(flame);
      torchLights.push({
        light: torch,
        flame,
        baseIntensity: torch.intensity,
        phase: Math.random() * Math.PI * 2
      });
    }

    const gate = new THREE.Group();
    gate.position.set(0, 0, -11);

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.22, 10, 40),
      trim
    );
    arch.position.y = 2.25;
    gate.add(arch);

    const portal = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 32),
      new THREE.MeshBasicMaterial({
        color: 0x286ec2,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide
      })
    );
    portal.position.set(0, 2.25, 0);
    gate.add(portal);

    const gateLight = new THREE.PointLight(0x54aaff, 2, 12);
    gateLight.position.set(0, 2.5, -0.3);
    gate.add(gateLight);
    addRoomObject(gate);

    for (const x of [-7, 7]) {
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1.25, 0.75, 12),
        trim
      );
      pedestal.position.set(x, 0.38, 1);
      addRoomObject(pedestal);

      const glow = new THREE.PointLight(
        x < 0 ? 0xff694d : 0x65aaff,
        0.85,
        8
      );
      glow.position.set(x, 1.5, 1);
      addRoomObject(glow);
    }
  }

  // ---------- Sword ----------

  const viewSword = new THREE.Group();
  const swordRestPosition = new THREE.Vector3(0.48, -0.43, -0.85);
  viewSword.position.copy(swordRestPosition);
  viewSword.rotation.set(-0.12, 0.12, -0.38);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dde3,
    metalness: 0.88,
    roughness: 0.2
  });
  bladeMat.emissive = new THREE.Color(0x000000);
  bladeMat.emissiveIntensity = 0.2;

  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    metalness: 0.9,
    roughness: 0.18
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x24262b,
    metalness: 0.65,
    roughness: 0.35
  });

  const goldMetal = new THREE.MeshStandardMaterial({
    color: 0xb7823e,
    metalness: 0.78,
    roughness: 0.26
  });

  const rubyMat = new THREE.MeshStandardMaterial({
    color: 0xff4257,
    emissive: 0x761525,
    emissiveIntensity: 0.8,
    metalness: 0.25,
    roughness: 0.2
  });

  const redWrap = new THREE.MeshStandardMaterial({
    color: 0x9b1726,
    roughness: 0.88
  });

  const blackGrip = new THREE.MeshStandardMaterial({
    color: 0x171719,
    roughness: 0.85
  });

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.075, 0.02);
  bladeShape.lineTo(-0.12, 0.18);
  bladeShape.lineTo(-0.105, 0.82);
  bladeShape.lineTo(0, 1.08);
  bladeShape.lineTo(0.105, 0.82);
  bladeShape.lineTo(0.12, 0.18);
  bladeShape.lineTo(0.075, 0.02);
  bladeShape.closePath();

  const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.01
  });
  bladeGeometry.translate(0, 0, -0.0225);
  viewSword.add(new THREE.Mesh(bladeGeometry, bladeMat));

  const fuller = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.62, 0.006),
    darkMetal
  );
  fuller.position.set(0, 0.51, 0.035);
  viewSword.add(fuller);

  for (const side of [-1, 1]) {
    const bladeEdge = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.66, 0.008),
      edgeMat
    );
    bladeEdge.position.set(side * 0.088, 0.51, 0.033);
    viewSword.add(bladeEdge);
  }

  const guardShape = new THREE.Shape();
  guardShape.moveTo(-0.3, -0.1);
  guardShape.lineTo(-0.25, -0.015);
  guardShape.lineTo(-0.12, 0.055);
  guardShape.lineTo(-0.08, 0.015);
  guardShape.lineTo(0.08, 0.015);
  guardShape.lineTo(0.12, 0.055);
  guardShape.lineTo(0.25, -0.015);
  guardShape.lineTo(0.3, -0.1);
  guardShape.lineTo(0.22, -0.14);
  guardShape.lineTo(0.1, -0.065);
  guardShape.lineTo(-0.1, -0.065);
  guardShape.lineTo(-0.22, -0.14);
  guardShape.closePath();

  const guardGeometry = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.015,
    bevelThickness: 0.012
  });
  guardGeometry.translate(0, 0, -0.045);
  const guard = new THREE.Mesh(guardGeometry, goldMetal);
  guard.position.y = -0.08;
  viewSword.add(guard);

  const guardCenter = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.075, 0),
    rubyMat
  );
  guardCenter.position.set(0, -0.04, 0.075);
  viewSword.add(guardCenter);

  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.06, 0.48, 10),
    blackGrip
  );
  grip.position.y = -0.34;
  viewSword.add(grip);

  for (let i = 0; i < 6; i++) {
    const wrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.061, 0.012, 6, 12),
      redWrap
    );
    wrap.rotation.x = Math.PI / 2;
    wrap.rotation.z = i % 2 ? 0.45 : -0.45;
    wrap.position.y = -0.15 - i * 0.065;
    viewSword.add(wrap);
  }

  const pommel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.08, 0.12, 8),
    goldMetal
  );
  pommel.position.y = -0.64;
  viewSword.add(pommel);
  const pommelGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 8),
    rubyMat
  );
  pommelGem.position.set(0, -0.64, 0.055);
  viewSword.add(pommelGem);
  camera.add(viewSword);

  // ---------- State ----------

  const player = {
    position: new THREE.Vector3(0, 0, 5),
    velocity: new THREE.Vector3(),
    damageBonus: 0,
    speedBonus: 0,
    manaDiscount: 0,
    magicRadius: 0,
    armorReduction: 0,
    weaponLevel: 0,
    magicDamageBonus: 0
  };

  let audioContext = null;
  let ambienceGain = null;
  let lastAudioGameState = null;
  let noiseBuffer = null;
  let footstepDistance = 0;
  const lastFootstepPosition = player.position.clone();

  const SAVE_KEY = "fighterCampaignSave";

  let yaw = 0;
  let pitch = -0.12;
  const mouseSensitivity = 0.0022;

  let floorNumber = 1;
  let highestFloorUnlocked = 1;
  let floorAdvanceTimer = 0;
  let level = 1;
  let xp = 0;
  let xpNeeded = 100;
  let health = 100;
  let maxHealth = 100;
  let mana = 100;
  let maxMana = 100;
  let gold = 75;
  let kills = 0;
  let gameState = "menu";
  let pausedGameState = "playing";

  let enemies = [];
  let projectiles = [];
  let bossProjectiles = [];
  let pickups = [];
  let swordWaves = [];
  let spawnEffects = [];
  let magicEffects = [];
  let comboCinematic = null;
  let playerAvatar = null;

  let elapsed = 0;
  let lastTime = 0;
  let fpsFrameCount = 0;
  let fpsUpdateTime = 0;
  let noticeTimer = 0;
  let attackTimer = 0;
  let heavyTimer = 0;
  let magicTimer = 0;
  let dodgeTimer = 0;
  let comboTimer = 0;
  let invulnerable = 0;
  let swingTime = 0;
  let swingDuration = 0;
  let swingHeavy = false;
  let cameraShake = 0;
  let waitingForBind = null;
  let saveTimer = 0;
  let saveWarningShown = false;

  const keysDown = Object.create(null);

  const BREATH_ACTIONS = ["breath1", "breath2", "breath3", "breath4"];
  const DEFAULT_BREATH_BINDINGS = {
    breath1: "Digit1",
    breath2: "Digit2",
    breath3: "Digit3",
    breath4: "Digit4"
  };

  const bindings = {
    forward: "KeyW",
    backward: "KeyS",
    left: "KeyA",
    right: "KeyD",
    light: "KeyJ",
    heavy: "KeyK",
    magic: "KeyL",
    dodge: "Space",
    block: "ShiftLeft",
    interact: "KeyE",
    shop: "KeyB",
    pause: "Escape",
    ...DEFAULT_BREATH_BINDINGS
  };

  const bindingNames = {
    forward: "Move forward",
    backward: "Move backward",
    left: "Move left",
    right: "Move right",
    light: "Quick sword",
    heavy: "Heavy sword",
    magic: "Magic",
    dodge: "Dodge",
    block: "Block",
    interact: "Enter dungeon",
    shop: "Open armory",
    pause: "Pause",
    breath1: "Breathing form 1",
    breath2: "Breathing form 2",
    breath3: "Breathing form 3",
    breath4: "Breathing form 4"
  };

  const breathStyles = [
    {
      id: "tide",
      name: "Tide Breathing",
      description: "Fluid cuts that flow into sweeping water-like attacks."
    },
    {
      id: "storm",
      name: "Storm Breathing",
      description: "Quick, forceful strikes built around sudden bursts of speed."
    },
    {
      id: "ember",
      name: "Ember Breathing",
      description: "Heavy, fiery slashes that flare around nearby enemies."
    },
    {
      id: "sunfire",
      name: "Sunfire Breathing",
      description: "A radiant sword style with broad, blazing arcs."
    }
  ];
  let selectedBreath = "tide";

  const combos = [
    {
      name: "Tide Breathing: First Current",
      breath: "tide",
      unlockLevel: 2,
      radius: 4.5,
      baseDamage: 30,
      levelDamage: 5,
      color: 0x62aaff,
      cooldown: 1.2,
      magic: false
    },
    {
      name: "Tide Breathing: Turning Current",
      breath: "tide",
      unlockLevel: 3,
      radius: 5,
      baseDamage: 39,
      levelDamage: 6,
      color: 0x67dcff,
      cooldown: 1.6,
      magic: false
    },
    {
      name: "Tide Breathing: Maelstrom",
      breath: "tide",
      unlockLevel: 4,
      radius: 5.5,
      baseDamage: 42,
      levelDamage: 7,
      color: 0x7dcfff,
      cooldown: 2.4,
      manaCost: 16,
      magic: true
    },
    {
      name: "Tide Breathing: Double Breaker",
      breath: "tide",
      unlockLevel: 5,
      radius: 6.5,
      baseDamage: 60,
      levelDamage: 8,
      color: 0x78d6ff,
      cooldown: 3.2,
      manaCost: 22,
      magic: true
    },
    {
      name: "Storm Breathing: Thunder Step",
      breath: "storm",
      unlockLevel: 2,
      radius: 6.5,
      baseDamage: 40,
      levelDamage: 7,
      color: 0xffdc62,
      cooldown: 1.6,
      magic: false
    },
    {
      name: "Storm Breathing: Crosswind",
      breath: "storm",
      unlockLevel: 3,
      radius: 7,
      baseDamage: 50,
      levelDamage: 8,
      color: 0xffe98a,
      cooldown: 2.4,
      manaCost: 20,
      magic: true
    },
    {
      name: "Storm Breathing: Gale Sweep",
      breath: "storm",
      unlockLevel: 4,
      radius: 5.5,
      baseDamage: 48,
      levelDamage: 7,
      color: 0xf6edb0,
      cooldown: 1.8,
      magic: false
    },
    {
      name: "Storm Breathing: Bolt Circuit",
      breath: "storm",
      unlockLevel: 5,
      radius: 7.5,
      baseDamage: 64,
      levelDamage: 9,
      color: 0xffdf59,
      cooldown: 3.2,
      manaCost: 24,
      magic: true
    },
    {
      name: "Ember Breathing: Cinder Arc",
      breath: "ember",
      unlockLevel: 2,
      radius: 5,
      baseDamage: 38,
      levelDamage: 6,
      color: 0xff8a4c,
      cooldown: 1.6,
      manaCost: 14,
      magic: true
    },
    {
      name: "Ember Breathing: Furnace Sweep",
      breath: "ember",
      unlockLevel: 3,
      radius: 5.5,
      baseDamage: 44,
      levelDamage: 7,
      color: 0xff6845,
      cooldown: 2,
      magic: false
    },
    {
      name: "Ember Breathing: Rising Spiral",
      breath: "ember",
      unlockLevel: 4,
      radius: 6,
      baseDamage: 53,
      levelDamage: 8,
      color: 0xffa04b,
      cooldown: 2.4,
      magic: false
    },
    {
      name: "Ember Breathing: Ash Comet",
      breath: "ember",
      unlockLevel: 5,
      radius: 7,
      baseDamage: 65,
      levelDamage: 9,
      color: 0xff593f,
      cooldown: 3.2,
      manaCost: 24,
      magic: true
    },
    {
      name: "Sunfire Breathing: Dawn Wheel",
      breath: "sunfire",
      unlockLevel: 2,
      radius: 6.5,
      baseDamage: 45,
      levelDamage: 7,
      color: 0xffc24b,
      cooldown: 2,
      manaCost: 20,
      magic: true
    },
    {
      name: "Sunfire Breathing: Solar Crossing",
      breath: "sunfire",
      unlockLevel: 3,
      radius: 5,
      baseDamage: 38,
      levelDamage: 6,
      color: 0xffe17a,
      cooldown: 1.5,
      magic: false
    },
    {
      name: "Sunfire Breathing: Halo Sweep",
      breath: "sunfire",
      unlockLevel: 4,
      radius: 6,
      baseDamage: 48,
      levelDamage: 8,
      color: 0xffd05a,
      cooldown: 2.2,
      magic: false
    },
    {
      name: "Sunfire Breathing: Sunburst",
      breath: "sunfire",
      unlockLevel: 5,
      radius: 8,
      baseDamage: 70,
      levelDamage: 10,
      color: 0xffef91,
      cooldown: 3.6,
      manaCost: 30,
      magic: true
    }
  ];

  function getBreathForms() {
    return combos
      .filter(combo => combo.breath === selectedBreath)
      .sort((a, b) => a.unlockLevel - b.unlockLevel);
  }

  function keyName(code) {
    if (code === "Space") return "Space";
    if (code === "Escape") return "Escape";
    if (code.startsWith("Key")) return code.slice(3);
    if (code.startsWith("Digit")) return code.slice(5);
    return code;
  }

  function showNotice(text, seconds = 1.5) {
    notice.textContent = text;
    notice.style.display = "block";
    noticeTimer = seconds;
  }

  function ensureAudio() {
    const AudioContextConstructor =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;

    if (!audioContext) {
      audioContext = new AudioContextConstructor();

      const ambience = audioContext.createOscillator();
      ambience.type = "sine";
      ambience.frequency.value = 52;
      ambienceGain = audioContext.createGain();
      ambienceGain.gain.value = 0.006;
      ambience.connect(ambienceGain);
      ambienceGain.connect(audioContext.destination);
      ambience.start();

      noiseBuffer = audioContext.createBuffer(
        1,
        Math.floor(audioContext.sampleRate * 0.25),
        audioContext.sampleRate
      );
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = Math.random() * 2 - 1;
      }

      const roomNoise = audioContext.createBufferSource();
      roomNoise.buffer = noiseBuffer;
      roomNoise.loop = true;
      const lowPass = audioContext.createBiquadFilter();
      lowPass.type = "lowpass";
      lowPass.frequency.value = 170;
      const noiseGain = audioContext.createGain();
      noiseGain.gain.value = 0.006;
      roomNoise.connect(lowPass);
      lowPass.connect(noiseGain);
      noiseGain.connect(audioContext.destination);
      roomNoise.start();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
  }

  function playTone(startFrequency, endFrequency, duration, type, volume) {
    if (!audioContext) return;

    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(1, endFrequency),
      now + duration
    );
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function playNoise(duration, volume, cutoff) {
    if (!audioContext || !noiseBuffer) return;

    const now = audioContext.currentTime;
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = noiseBuffer;
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    source.start(now);
    source.stop(now + duration);
  }

  function getSaveData() {
    return {
      version: 4,
      savedAt: Date.now(),
      floorNumber,
      highestFloorUnlocked,
      breath: selectedBreath,
      level,
      xp,
      xpNeeded,
      health,
      maxHealth,
      mana,
      maxMana,
      gold,
      kills,
      player: {
        damageBonus: player.damageBonus,
        speedBonus: player.speedBonus,
        manaDiscount: player.manaDiscount,
        magicRadius: player.magicRadius,
        armorReduction: player.armorReduction,
        weaponLevel: player.weaponLevel,
        magicDamageBonus: player.magicDamageBonus
      },
      bindings: { ...bindings }
    };
  }

  function isValidSaveData(data) {
    if (
      !data ||
      (data.version !== 1 &&
        data.version !== 2 &&
        data.version !== 3 &&
        data.version !== 4) ||
      !data.player ||
      typeof data.player !== "object" ||
      Array.isArray(data.player) ||
      !data.bindings ||
      typeof data.bindings !== "object" ||
      Array.isArray(data.bindings)
    ) {
      return false;
    }
    if (
      data.version >= 3 &&
      !breathStyles.some(style => style.id === data.breath)
    ) {
      return false;
    }

    const playerFields = [
      "damageBonus",
      "speedBonus",
      "manaDiscount",
      "magicRadius",
      "armorReduction",
      "weaponLevel",
      "magicDamageBonus"
    ];
    if (!playerFields.every(field => Number.isFinite(data.player[field]))) {
      return false;
    }

    const values = [
      data.floorNumber,
      ...(data.version >= 2 ? [data.highestFloorUnlocked] : []),
      data.level,
      data.xp,
      data.xpNeeded,
      data.health,
      data.maxHealth,
      data.mana,
      data.maxMana,
      data.gold,
      data.kills,
      ...Object.values(data.player)
    ];
    if (!values.every(Number.isFinite)) return false;
    if (
      !Number.isInteger(data.floorNumber) ||
      data.floorNumber < 1 ||
      data.floorNumber > MAX_DUNGEON_FLOOR ||
      data.level < 1 ||
      data.xp < 0 ||
      data.xpNeeded < 1 ||
      data.health < 0 ||
      data.maxHealth < 1 ||
      data.health > data.maxHealth ||
      data.mana < 0 ||
      data.maxMana < 1 ||
      data.mana > data.maxMana ||
      data.gold < 0 ||
      data.kills < 0 ||
      data.player.weaponLevel < 0 ||
      data.player.weaponLevel > 3
    ) {
      return false;
    }
    if (
      data.version >= 2 &&
      (!Number.isInteger(data.highestFloorUnlocked) ||
        data.highestFloorUnlocked < data.floorNumber ||
        data.highestFloorUnlocked > MAX_DUNGEON_FLOOR)
    ) {
      return false;
    }

    const actions = Object.keys(bindings).filter(
      action => data.version >= 4 || !BREATH_ACTIONS.includes(action)
    );
    const savedBindings = actions.map(action => data.bindings[action]);
    return (
      savedBindings.every(code => typeof code === "string" && code.length > 0) &&
      new Set(savedBindings).size === savedBindings.length
    );
  }

  function getSavedBindings(data) {
    if (data.version >= 4) return data.bindings;

    const migrated = { ...data.bindings };
    const usedCodes = new Set(
      Object.entries(data.bindings)
        .filter(([action]) => !BREATH_ACTIONS.includes(action))
        .map(([, code]) => code)
    );
    const fallbackCodes = [
      "Numpad1", "Numpad2", "Numpad3", "Numpad4",
      "F1", "F2", "F3", "F4", "F5", "F6",
      "F7", "F8", "F9", "F10", "F11", "F12"
    ];

    for (const action of BREATH_ACTIONS) {
      const preferred = DEFAULT_BREATH_BINDINGS[action];
      const code = usedCodes.has(preferred)
        ? fallbackCodes.find(candidate => !usedCodes.has(candidate))
        : preferred;
      if (!code) {
        throw new Error("Could not migrate breathing key bindings.");
      }
      migrated[action] = code;
      usedCodes.add(code);
    }

    return migrated;
  }

  function readSavedGame() {
    try {
      const saved = window.localStorage.getItem(SAVE_KEY);
      if (!saved) return null;

      const data = JSON.parse(saved);
      if (!isValidSaveData(data)) {
        throw new Error("Saved campaign data is invalid.");
      }
      return data;
    } catch (error) {
      console.error("Could not load the saved campaign.", error);
      showNotice("Could not load the saved campaign.", 3);
      return null;
    }
  }

  function saveGame() {
    try {
      window.localStorage.setItem(
        SAVE_KEY,
        JSON.stringify(getSaveData())
      );
      saveWarningShown = false;
    } catch (error) {
      console.error("Could not save the campaign.", error);
      if (!saveWarningShown) {
        showNotice("Autosave failed. Check your browser storage settings.", 3);
        saveWarningShown = true;
      }
    }
  }

  function restoreSavedGame(data) {
    floorNumber = Math.min(data.floorNumber, MAX_DUNGEON_FLOOR);
    highestFloorUnlocked = Math.max(
      floorNumber,
      data.version >= 2 ? data.highestFloorUnlocked : floorNumber
    );
    selectedBreath =
      data.version >= 3 ? data.breath : "tide";
    level = data.level;
    xp = data.xp;
    xpNeeded = Math.min(data.xpNeeded, 1200);
    maxHealth = data.maxHealth;
    health = Math.max(1, data.health);
    maxMana = data.maxMana;
    mana = data.mana;
    gold = data.gold;
    kills = data.kills;
    Object.assign(player, data.player);
    Object.assign(bindings, getSavedBindings(data));

    if (player.weaponLevel === 1) {
      bladeMat.color.setHex(0xd8dde3);
      bladeMat.emissive.setHex(0x11151c);
    } else if (player.weaponLevel === 2) {
      bladeMat.color.setHex(0xff9270);
      bladeMat.emissive.setHex(0x401008);
    } else if (player.weaponLevel === 3) {
      bladeMat.color.setHex(0x8deaff);
      bladeMat.emissive.setHex(0x123850);
    } else {
      bladeMat.color.setHex(0xd8dde3);
      bladeMat.emissive.setHex(0x000000);
    }

    updateHint();
  }

  function updateHint() {
    const formHint = getBreathForms()
      .map((combo, index) =>
        `${keyName(bindings[BREATH_ACTIONS[index]])}:L${combo.unlockLevel}`
      )
      .join(" · ");
    const breathName =
      breathStyles.find(style => style.id === selectedBreath)?.name ??
      "Breathing";
    hint.textContent =
      "WASD walk · Mouse look · J/Left sword · " +
      `${keyName(bindings.heavy)} heavy · ${keyName(bindings.magic)} magic · ` +
      `${keyName(bindings.dodge)} dodge · Shift block · E enter · B armory` +
      ` | ${breathName}: ${formHint}`;
  }

  // ---------- HUD ----------

  function showMenu(
    title,
    description,
    buttonText,
    action,
    settings = false,
    secondaryAction = null
  ) {
    fighterMenu.style.display = "none";
    card.innerHTML = `
      <h1>${title}</h1>
      <p>${description}</p>
      <button id="main-button" class="button">${buttonText}</button>
      ${secondaryAction ? '<button id="secondary-button" class="button secondary">Start a new campaign</button>' : ""}
      ${settings ? '<button id="settings-button" class="button secondary">Controls & keybinds</button>' : ""}
    `;
    overlay.style.display = "flex";

    document.getElementById("main-button").addEventListener("click", action);
    const secondaryButton = document.getElementById("secondary-button");
    if (secondaryButton) {
      secondaryButton.addEventListener("click", secondaryAction);
    }
    const settingsButton = document.getElementById("settings-button");
    if (settingsButton) settingsButton.addEventListener("click", showSettings);
  }

  function showBreathSelection() {
    fighterMenu.style.display = "none";
    card.innerHTML = `
      <h1>Choose Your Breath</h1>
      <p>Select a sword style for this campaign. Only its forms will be available.</p>
      <label for="breath-select">Breathing style</label>
      <select id="breath-select" class="breath-select">
        ${breathStyles.map(style =>
          `<option value="${style.id}">${style.name}</option>`
        ).join("")}
      </select>
      <p id="breath-description"></p>
      <div id="breath-moves"></div>
      <button id="breath-confirm" class="button">Begin campaign</button>
      <button id="breath-back" class="button secondary">Back</button>
    `;
    overlay.style.display = "flex";

    const select = document.getElementById("breath-select");
    const description = document.getElementById("breath-description");
    const moveList = document.getElementById("breath-moves");
    select.value = selectedBreath;

    const updateSelection = () => {
      selectedBreath = select.value;
      const style = breathStyles.find(item => item.id === selectedBreath);
      description.textContent = style.description;
      moveList.replaceChildren();

      getBreathForms().forEach((combo, index) => {
        const move = document.createElement("div");
        move.className = "breath-move";
        move.textContent =
          `Level ${combo.unlockLevel} · ` +
          `${keyName(bindings[BREATH_ACTIONS[index]])} · ` +
          combo.name;
        moveList.appendChild(move);
      });
      updateHint();
    };

    select.addEventListener("change", updateSelection);
    updateSelection();

    document.getElementById("breath-confirm").addEventListener("click", startRun);
    document.getElementById("breath-back").addEventListener("click", showStartMenu);
  }

  function showStartMenu() {
    const saved = readSavedGame();
    if (saved) {
      if (saved.version >= 3) selectedBreath = saved.breath;
      const savedStyle =
        breathStyles.find(style => style.id === saved.breath)?.name ??
        "Tide Breathing";
      showMenu(
        "FIGHTER",
        `Saved trek: floor ${saved.floorNumber}/${MAX_DUNGEON_FLOOR}, level ${saved.level}, ${savedStyle}.`,
        "Continue campaign",
        continueRun,
        true,
        showBreathSelection
      );
    } else {
      showMenu(
        "FIGHTER",
        "Choose a breathing style, then explore a 500-floor dungeon through changing caves.",
        "Choose your breath",
        showBreathSelection,
        true
      );
    }
  }

  function showSettings() {
    card.innerHTML = `
      <h1>Controls</h1>
      <p>Click a control, then press the key you want to use.</p>
      <div id="bind-list"></div>
      <button id="settings-done" class="button">Done</button>
    `;

    const list = document.getElementById("bind-list");

    for (const action of Object.keys(bindings)) {
      const row = document.createElement("div");
      row.className = "bind-row";

      const label = document.createElement("span");
      label.textContent = bindingNames[action];

      const button = document.createElement("button");
      button.className = "bind-button";
      button.textContent =
        waitingForBind === action
          ? "Press a key..."
          : keyName(bindings[action]);

      button.addEventListener("click", () => {
        waitingForBind = action;
        showSettings();
      });

      row.append(label, button);
      list.appendChild(row);
    }

    document.getElementById("settings-done").addEventListener("click", () => {
      waitingForBind = null;
      if (gameState === "menu") {
        showStartMenu();
      } else if (gameState === "hub") {
        showFighterMenu();
      } else {
        overlay.style.display = "none";
      }
    });
  }

  function updateHud() {
    document.getElementById("health-fill").style.width =
      `${Math.max(0, health / maxHealth * 100)}%`;
    document.getElementById("health-text").textContent =
      `${Math.ceil(health)} / ${maxHealth}`;

    document.getElementById("mana-fill").style.width =
      `${Math.max(0, mana / maxMana * 100)}%`;
    document.getElementById("mana-text").textContent =
      `${Math.ceil(mana)} / ${maxMana}`;

    document.getElementById("xp-fill").style.width =
      `${Math.min(100, xp / xpNeeded * 100)}%`;
    document.getElementById("level-text").textContent = `LEVEL ${level}`;
    const mapName =
      DUNGEON_MAPS[(floorNumber - 1) % DUNGEON_MAPS.length].name;
    document.getElementById("floor-text").textContent =
      gameState === "hub"
        ? `Next: ${floorNumber}/${MAX_DUNGEON_FLOOR} · ${mapName}`
        : `Floor ${floorNumber}/${MAX_DUNGEON_FLOOR} · ${mapName}`;
    document.getElementById("enemy-count").textContent =
      `Enemies: ${enemies.filter(enemy => enemy.alive).length}`;
    document.getElementById("gold-text").textContent = `Gold: ${gold}`;

    const target = gameState === "playing" ? nearestEnemy().enemy : null;
    document.getElementById("target-box").style.display =
      target ? "block" : "none";
    if (target) {
      document.getElementById("target-name").textContent =
        target.name.toUpperCase();
      document.getElementById("target-fill").style.width =
        `${Math.max(0, target.health / target.maxHealth * 100)}%`;
      document.getElementById("target-health").textContent =
        `${Math.ceil(Math.max(0, target.health))} / ${target.maxHealth}`;
    }

    const boss = enemies.find(enemy => enemy.alive && enemy.boss);
    document.getElementById("boss-box").style.display =
      boss ? "block" : "none";

    if (boss) {
      document.getElementById("boss-name").textContent = boss.name.toUpperCase();
      document.getElementById("boss-fill").style.width =
        `${Math.max(0, boss.health / boss.maxHealth * 100)}%`;
    }
  }

  // ---------- FIGHTER menu ----------

  function enterHub() {
    gameState = "hub";

    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    clearCombatObjects();
    buildHub();

    player.position.set(0, 0, 5);
    player.velocity.set(0, 0, 0);
    lastFootstepPosition.copy(player.position);
    footstepDistance = 0;
    yaw = 0;
    pitch = -0.08;

    crosshair.style.display = "none";
    pauseButton.style.display = "none";
    hud.style.display = "block";
    hint.style.display = "block";

    showFighterMenu();
    lastTime = performance.now();
    updateHud();
    saveGame();
  }

  function showFighterMenu() {
    overlay.style.display = "none";
    fighterMenu.style.display = "block";

    const weaponNames = [
      "Training Blade",
      "Warden Katana",
      "Emberblade",
      "Storm Katana"
    ];
    const equippedWeapon =
      weaponNames[
        Math.max(
          0,
          Math.min(player.weaponLevel, weaponNames.length - 1)
        )
      ];

    fighterMenu.innerHTML = `
      <div id="fighter-logo">FIGHTER</div>
      <div id="fighter-subtitle">COMBAT NETWORK</div>

      <div class="fighter-section">Campaign</div>
      <button id="fighter-enter" class="fighter-option active">Continue trek</button>
      <button id="fighter-replay" class="fighter-option">Replay a floor</button>
      <button id="fighter-shop" class="fighter-option">Armory</button>
      <button id="fighter-status" class="fighter-option">Loadout</button>

      <div class="fighter-section" style="margin-top:18px">System</div>
      <button id="fighter-controls" class="fighter-option">Controls</button>

      <div id="fighter-status">
        <h3>Fighter Status</h3>
        <div class="fighter-stat"><span>Level</span><strong>${level}</strong></div>
        <div class="fighter-stat"><span>Next floor</span><strong>${floorNumber}/${MAX_DUNGEON_FLOOR}</strong></div>
        <div class="fighter-stat"><span>Unlocked</span><strong>${highestFloorUnlocked}/${MAX_DUNGEON_FLOOR}</strong></div>
        <div class="fighter-stat"><span>Gold</span><strong>${gold}</strong></div>
        <div class="fighter-stat"><span>Kills</span><strong>${kills}</strong></div>
        <div class="fighter-stat"><span>Health</span><strong>${Math.ceil(health)} / ${maxHealth}</strong></div>
        <div class="fighter-stat"><span>Mana</span><strong>${Math.ceil(mana)} / ${maxMana}</strong></div>
        <div class="fighter-stat"><span>Weapon</span><strong>${equippedWeapon}</strong></div>
        <div class="fighter-stat"><span>Sword</span><strong>${Math.round(player.damageBonus * 100)}%</strong></div>
        <div class="fighter-stat"><span>Armor</span><strong>${Math.round(player.armorReduction * 100)}%</strong></div>
        <div class="fighter-stat"><span>Magic</span><strong>${Math.round(player.magicDamageBonus * 100)}%</strong></div>
      </div>

      <div id="fighter-footer">
        WASD MOVE · MOUSE LOOK · E ENTER · B ARMORY
      </div>
    `;

    document.getElementById("fighter-enter").addEventListener("click", enterDungeon);
    document.getElementById("fighter-replay").addEventListener("click", showFloorSelect);
    document.getElementById("fighter-shop").addEventListener("click", openHubShop);
    document.getElementById("fighter-status").addEventListener("click", showFighterMenu);
    document.getElementById("fighter-controls").addEventListener("click", showSettings);
    updateHud();
  }

  function showFloorSelect() {
    fighterMenu.style.display = "none";
    card.innerHTML = `
      <h1>Replay a Floor</h1>
      <p>Choose any floor you have reached, from 1 to ${highestFloorUnlocked}. Earn XP and rewards again as you fight through the dungeon.</p>
      <label class="bind-row" for="replay-floor">
        <span>Floor</span>
        <input id="replay-floor" type="number" min="1" max="${highestFloorUnlocked}" value="${Math.min(floorNumber, highestFloorUnlocked)}">
      </label>
      <button id="replay-start" class="button">Enter floor</button>
      <button id="replay-back" class="button secondary">Back to sanctuary</button>
    `;
    overlay.style.display = "flex";

    document.getElementById("replay-start").addEventListener("click", () => {
      const selectedFloor = Number(
        document.getElementById("replay-floor").value
      );
      if (
        !Number.isInteger(selectedFloor) ||
        selectedFloor < 1 ||
        selectedFloor > highestFloorUnlocked
      ) {
        showNotice(`Choose a floor from 1 to ${highestFloorUnlocked}.`, 2);
        return;
      }

      floorNumber = selectedFloor;
      enterDungeon();
    });
    document.getElementById("replay-back").addEventListener("click", () => {
      overlay.style.display = "none";
      showFighterMenu();
    });
  }

  const shopItems = [
    {
      name: "Warden Katana",
      description: "Sword damage +25%.",
      cost: 60,
      available: () => player.weaponLevel < 1,
      buy() {
        player.weaponLevel = 1;
        player.damageBonus += 0.25;
        bladeMat.color.setHex(0xd8dde3);
        bladeMat.emissive.setHex(0x11151c);
      }
    },
    {
      name: "Emberblade",
      description: "Sword damage +45%.",
      cost: 110,
      available: () => player.weaponLevel < 2,
      buy() {
        player.weaponLevel = 2;
        player.damageBonus += 0.45;
        bladeMat.color.setHex(0xff9270);
        bladeMat.emissive.setHex(0x401008);
      }
    },
    {
      name: "Storm Katana",
      description: "Sword damage +70%.",
      cost: 180,
      available: () => player.weaponLevel < 3,
      buy() {
        player.weaponLevel = 3;
        player.damageBonus += 0.7;
        bladeMat.color.setHex(0x8deaff);
        bladeMat.emissive.setHex(0x123850);
      }
    },
    {
      name: "Ironbound Armor",
      description: "Reduce enemy damage by 20%.",
      cost: 85,
      available: () => player.armorReduction < 0.4,
      buy() {
        player.armorReduction = Math.min(0.4, player.armorReduction + 0.2);
      }
    },
    {
      name: "Arcane Focus",
      description: "Magic damage +35%.",
      cost: 100,
      available: () => player.magicDamageBonus < 0.7,
      buy() {
        player.magicDamageBonus += 0.35;
      }
    },
    {
      name: "Mana Crystal",
      description: "Increase maximum mana by 20.",
      cost: 75,
      available: () => true,
      buy() {
        maxMana += 20;
        mana = Math.min(maxMana, mana + 20);
      }
    }
  ];

  function openHubShop() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    fighterMenu.style.display = "none";
    showShop();
  }

  function showShop() {
    card.innerHTML = `
      <h1>Armory</h1>
      <p>Gold: <strong>${gold}</strong>. Select and purchase fighter equipment.</p>
      <div id="shop-items"></div>
      <button id="shop-back" class="button secondary">Back to FIGHTER menu</button>
    `;

    const list = document.getElementById("shop-items");

    shopItems.forEach(item => {
      const button = document.createElement("button");
      button.className = "upgrade";
      const canBuy = item.available();
      button.disabled = !canBuy || gold < item.cost;
      button.innerHTML =
        `<strong>${item.name}</strong> — ` +
        `${canBuy ? `${item.cost} gold` : "Owned / unavailable"}` +
        `<br>${item.description}`;

      button.addEventListener("click", () => {
        if (!item.available() || gold < item.cost) return;
        gold -= item.cost;
        item.buy();
        saveGame();
        showShop();
        updateHud();
      });

      list.appendChild(button);
    });

    overlay.style.display = "flex";
    document.getElementById("shop-back").addEventListener("click", showFighterMenu);
  }

  function enterDungeon() {
    if (gameState !== "hub") return;
    fighterMenu.style.display = "none";
    overlay.style.display = "none";
    crosshair.style.display = "block";
    pauseButton.style.display = "block";
    spawnFloor();
    lastTime = performance.now();
    lockMouse();
  }

  // ---------- Boss models ----------

  const monsterLooks = [
    { name: "Cave Piglin", armor: 0x874c3b, accent: 0xd18a43, glow: 0xffc15d },
    { name: "Tunnel Spider", armor: 0x292d38, accent: 0x5d416f, glow: 0xe875ff },
    { name: "Stone Brute", armor: 0x55545a, accent: 0x9c7658, glow: 0xff8d4a },
    { name: "Mushroom Stalker", armor: 0x53334d, accent: 0xb94f83, glow: 0x7affb5 },
    { name: "Crystal Wraith", armor: 0x28505b, accent: 0x68c9d6, glow: 0x9bffff }
  ];

  const bossLooks = [
    { name: "The Iron Warden", armor: 0x191a20, accent: 0x9b1726, glow: 0xff413d },
    { name: "Ashfang", armor: 0x382019, accent: 0xff652f, glow: 0xffa13d },
    { name: "The Hollow Knight", armor: 0x211c38, accent: 0x7555ce, glow: 0xb18cff },
    { name: "The Blood Ronin", armor: 0x25151c, accent: 0xc0183a, glow: 0xff244d },
    { name: "The Storm Titan", armor: 0x152b37, accent: 0x2ba6d8, glow: 0x72e4ff }
  ];

  function makeEnemyModel(isBoss, bossType = 0, monsterType = 0) {
    const group = new THREE.Group();
    const look = bossLooks[bossType % bossLooks.length];
    const monsterLook = monsterLooks[monsterType % monsterLooks.length];
    const animation = {
      kind: isBoss ? "boss" : monsterType,
      torso: null,
      head: null,
      arms: [],
      legs: [],
      cape: null,
      aura: null,
      weapon: null
    };
    group.userData.animation = animation;

    const armor = new THREE.MeshStandardMaterial({
      color: isBoss ? look.armor : monsterLook.armor,
      metalness: isBoss ? 0.72 : [0.08, 0.28, 0.12, 0.05, 0.35][monsterType],
      roughness: isBoss ? 0.32 : [0.82, 0.48, 0.9, 0.78, 0.32][monsterType],
      transparent: !isBoss && monsterType === 4,
      opacity: !isBoss && monsterType === 4 ? 0.78 : 1,
      depthWrite: isBoss || monsterType !== 4
    });
    const trim = new THREE.MeshStandardMaterial({
      color: isBoss ? look.accent : monsterLook.accent,
      metalness: 0.62,
      roughness: 0.36
    });
    const dark = new THREE.MeshStandardMaterial({
      color: 0x28232b,
      metalness: 0.35,
      roughness: 0.72
    });
    const eyes = new THREE.MeshStandardMaterial({
      color: isBoss ? look.glow : monsterLook.glow,
      emissive: isBoss ? look.glow : monsterLook.glow,
      emissiveIntensity: 1.3
    });
    const capeMat = new THREE.MeshStandardMaterial({
      color: isBoss ? look.armor : 0x25151c,
      metalness: 0.25,
      roughness: 0.78,
      side: THREE.DoubleSide
    });

    function add(geometry, material, x, y, z, parent = group) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function pivot(x, y, z, parent = group) {
      const joint = new THREE.Group();
      joint.position.set(x, y, z);
      parent.add(joint);
      return joint;
    }

    if (!isBoss) {
      if (monsterType === 0) {
        animation.torso = pivot(0, 1.05, 0);
        const body = add(
          new THREE.DodecahedronGeometry(0.52, 0),
          armor,
          0,
          0,
          0,
          animation.torso
        );
        body.scale.set(1, 1.12, 0.72);
        animation.head = pivot(0, 1.88, 0);
        add(new THREE.SphereGeometry(0.34, 12, 10), armor, 0, 0, 0, animation.head);
        const snout = add(
          new THREE.SphereGeometry(0.19, 10, 8),
          trim,
          0,
          -0.07,
          -0.29,
          animation.head
        );
        snout.scale.set(1.15, 0.75, 0.72);
        for (const side of [-1, 1]) {
          const ear = add(
            new THREE.ConeGeometry(0.11, 0.32, 5),
            armor,
            side * 0.22,
            0.3,
            0.02,
            animation.head
          );
          ear.rotation.z = side * 0.25;
          add(
            new THREE.SphereGeometry(0.035, 8, 6),
            dark,
            side * 0.065,
            -0.05,
            -0.42,
            animation.head
          );
          add(
            new THREE.SphereGeometry(0.055, 8, 6),
            eyes,
            side * 0.14,
            0.14,
            -0.26,
            animation.head
          );
          const tusk = add(
            new THREE.ConeGeometry(0.045, 0.16, 5),
            trim,
            side * 0.22,
            -0.2,
            -0.2,
            animation.head
          );
          tusk.rotation.z = side * -0.25;

          const arm = pivot(side * 0.48, 1.2, 0);
          animation.arms.push({ pivot: arm, side });
          add(new THREE.DodecahedronGeometry(0.22, 0), armor, 0, 0.02, 0, arm);
          add(new THREE.BoxGeometry(0.19, 0.5, 0.22), dark, 0, -0.3, 0, arm);
          add(new THREE.SphereGeometry(0.13, 8, 6), trim, 0, -0.58, -0.02, arm);

          const leg = pivot(side * 0.24, 0.72, 0);
          animation.legs.push({ pivot: leg, side });
          add(new THREE.BoxGeometry(0.2, 0.66, 0.23), dark, 0, -0.32, 0, leg);
          add(new THREE.BoxGeometry(0.23, 0.18, 0.34), armor, 0, -0.66, -0.06, leg);
        }
      } else if (monsterType === 1) {
        animation.torso = pivot(0, 0.78, 0);
        const abdomen = add(
          new THREE.SphereGeometry(0.38, 12, 10),
          armor,
          0,
          0,
          0.08,
          animation.torso
        );
        abdomen.scale.set(1.15, 0.85, 1.25);
        animation.head = pivot(0, 1.08, -0.22);
        add(new THREE.SphereGeometry(0.25, 10, 8), armor, 0, 0, 0, animation.head);
        add(new THREE.SphereGeometry(0.08, 8, 6), eyes, -0.1, 0.03, -0.2, animation.head);
        add(new THREE.SphereGeometry(0.08, 8, 6), eyes, 0.1, 0.03, -0.2, animation.head);
        for (const side of [-1, 1]) {
          for (let leg = 0; leg < 4; leg++) {
            const limb = pivot(
              side * 0.27,
              0.76,
              -0.42 + leg * 0.28
            );
            limb.rotation.z = -side * 0.45;
            const upper = add(
              new THREE.CylinderGeometry(0.035, 0.065, 0.58, 5),
              dark,
              side * 0.15,
              -0.12,
              0,
              limb
            );
            upper.rotation.z = -side * 0.55;
            const knee = pivot(side * 0.28, -0.34, 0, limb);
            const lower = add(
              new THREE.CylinderGeometry(0.025, 0.045, 0.5, 5),
              dark,
              side * 0.12,
              -0.2,
              0,
              knee
            );
            lower.rotation.z = -side * 0.45;
            limb.userData.knee = knee;
            animation.legs.push({
              pivot: limb,
              side,
              index: leg,
              baseRotationZ: limb.rotation.z
            });
          }
        }
      } else if (monsterType === 2) {
        animation.torso = pivot(0, 1.22, 0);
        const torso = add(
          new THREE.DodecahedronGeometry(0.68, 0),
          armor,
          0,
          0,
          0,
          animation.torso
        );
        torso.scale.set(1.2, 1.15, 0.88);
        animation.head = pivot(0, 2.16, -0.03);
        add(new THREE.DodecahedronGeometry(0.33, 0), armor, 0, 0, 0, animation.head);
        add(new THREE.BoxGeometry(0.52, 0.19, 0.15), dark, 0, -0.12, -0.31, animation.head);
        for (const side of [-1, 1]) {
          add(new THREE.SphereGeometry(0.07, 8, 6), eyes, side * 0.14, -0.02, -0.31, animation.head);
          const arm = pivot(side * 0.76, 1.55, 0);
          animation.arms.push({ pivot: arm, side });
          const shoulder = add(
            new THREE.DodecahedronGeometry(0.34, 0),
            armor,
            0,
            0.08,
            0,
            arm
          );
          shoulder.scale.set(1, 1.4, 1);
          add(new THREE.BoxGeometry(0.36, 0.62, 0.4), dark, 0, -0.42, 0, arm);
          add(new THREE.SphereGeometry(0.22, 8, 6), trim, 0, -0.78, -0.02, arm);

          const leg = pivot(side * 0.28, 0.72, 0);
          animation.legs.push({ pivot: leg, side });
          add(new THREE.BoxGeometry(0.38, 0.72, 0.4), dark, 0, -0.34, 0, leg);
          add(new THREE.BoxGeometry(0.42, 0.2, 0.5), trim, 0, -0.69, -0.06, leg);
        }
      } else if (monsterType === 3) {
        animation.torso = pivot(0, 0.78, 0);
        add(new THREE.CylinderGeometry(0.2, 0.34, 1.2, 8), armor, 0, 0, 0, animation.torso);
        animation.head = pivot(0, 1.55, 0);
        add(new THREE.SphereGeometry(0.28, 10, 8), dark, 0, 0, 0, animation.head);
        const cap = add(
          new THREE.SphereGeometry(0.48, 12, 8),
          trim,
          0,
          0.27,
          0,
          animation.head
        );
        cap.scale.set(1.3, 0.56, 1.1);
        for (const side of [-1, 1]) {
          add(new THREE.SphereGeometry(0.055, 8, 6), eyes, side * 0.12, 0.02, -0.24, animation.head);
          const arm = pivot(side * 0.34, 1.08, 0);
          animation.arms.push({ pivot: arm, side });
          add(new THREE.CylinderGeometry(0.08, 0.12, 0.5, 7), armor, 0, -0.2, 0, arm);
          add(new THREE.SphereGeometry(0.11, 8, 6), trim, 0, -0.48, -0.06, arm);

          const leg = pivot(side * 0.16, 0.45, 0);
          animation.legs.push({ pivot: leg, side });
          add(new THREE.CylinderGeometry(0.1, 0.13, 0.55, 7), dark, 0, -0.22, 0, leg);
        }
      } else {
        animation.torso = pivot(0, 0.86, 0);
        const spectralBody = add(
          new THREE.ConeGeometry(0.48, 1.5, 7),
          armor,
          0,
          0,
          0,
          animation.torso
        );
        spectralBody.rotation.x = Math.PI;
        animation.head = pivot(0, 1.8, 0);
        add(new THREE.IcosahedronGeometry(0.34, 0), armor, 0, 0, 0, animation.head);
        add(new THREE.BoxGeometry(0.48, 0.18, 0.12), dark, 0, -0.11, -0.25, animation.head);
        for (const side of [-1, 1]) {
          add(new THREE.SphereGeometry(0.06, 8, 6), eyes, side * 0.13, 0.02, -0.3, animation.head);
          const wisp = pivot(side * 0.42, 1.16, 0.02);
          animation.arms.push({ pivot: wisp, side });
          const wispMesh = add(
            new THREE.ConeGeometry(0.13, 0.72, 5),
            trim,
            0,
            0,
            0,
            wisp
          );
          wispMesh.rotation.z = side * 0.7;
        }
      }
      return group;
    }

    const capeShape = new THREE.Shape();
    capeShape.moveTo(-0.48, 0.45);
    capeShape.lineTo(0.48, 0.45);
    capeShape.lineTo(0.72, -1.05);
    capeShape.lineTo(0.18, -0.84);
    capeShape.lineTo(0, -1.18);
    capeShape.lineTo(-0.2, -0.84);
    capeShape.lineTo(-0.72, -1.05);
    capeShape.closePath();
    const cape = add(
      new THREE.ShapeGeometry(capeShape),
      capeMat,
      0,
      1.7,
      0.34
    );
    cape.rotation.x = 0.04;
    animation.cape = cape;

    animation.torso = pivot(0, 1.55, 0);
    add(new THREE.DodecahedronGeometry(0.62, 0), armor, 0, 0, 0, animation.torso);
    add(new THREE.BoxGeometry(0.72, 0.55, 0.12), dark, 0, 0.27, -0.34, animation.torso);
    add(new THREE.BoxGeometry(0.12, 0.9, 0.08), trim, 0, 0, -0.42, animation.torso);
    add(new THREE.BoxGeometry(0.95, 0.28, 0.58), dark, 0, 0.82, 0);

    const chestPlate = add(
      new THREE.OctahedronGeometry(0.34, 0),
      trim,
      0,
      0.03,
      -0.39,
      animation.torso
    );
    chestPlate.scale.set(0.85, 1.1, 0.5);
    add(new THREE.OctahedronGeometry(0.12, 0), eyes, 0, 0.03, -0.56, animation.torso);

    for (const side of [-1, 0, 1]) {
      const plate = add(
        new THREE.BoxGeometry(0.32, 0.62, 0.14),
        side === 0 ? trim : armor,
        side * 0.32,
        0.48,
        -0.34
      );
      plate.rotation.z = side * -0.08;
    }

    for (const side of [-1, 1]) {
      const arm = pivot(side * 0.72, 1.92, 0);
      animation.arms.push({ pivot: arm, side });
      const shoulder = add(
        new THREE.DodecahedronGeometry(0.4, 0),
        armor,
        0,
        0.05,
        0,
        arm
      );
      shoulder.scale.set(1.25, 0.86, 1);
      const spike = add(
        new THREE.ConeGeometry(0.16, 0.48, 5),
        trim,
        side * 0.18,
        0.25,
        -0.04,
        arm
      );
      spike.rotation.z = -side * 0.9;

      add(new THREE.BoxGeometry(0.24, 0.82, 0.28), dark, 0, -0.46, 0, arm);
      add(new THREE.SphereGeometry(0.19, 8, 6), trim, 0, -0.91, -0.02, arm);

      const leg = pivot(side * 0.25, 0.68, 0);
      animation.legs.push({ pivot: leg, side });
      add(new THREE.BoxGeometry(0.31, 0.72, 0.34), armor, 0, -0.32, 0, leg);
      add(new THREE.BoxGeometry(0.38, 0.2, 0.46), dark, 0, -0.68, -0.04, leg);
    }

    animation.head = pivot(0, 2.55, 0);
    add(new THREE.IcosahedronGeometry(0.43, 0), armor, 0, 0, 0, animation.head);
    add(new THREE.BoxGeometry(0.56, 0.34, 0.16), dark, 0, -0.2, -0.31, animation.head);
    add(new THREE.SphereGeometry(0.055, 8, 6), eyes, -0.15, -0.01, -0.36, animation.head);
    add(new THREE.SphereGeometry(0.055, 8, 6), eyes, 0.15, -0.01, -0.36, animation.head);
    add(new THREE.BoxGeometry(0.62, 0.09, 0.14), trim, 0, 0.22, -0.3, animation.head);

    for (const side of [-1, 1]) {
      const horn = add(
        new THREE.ConeGeometry(0.17, bossType === 4 ? 0.55 : 0.75, 6),
        trim,
        side * 0.32,
        0.43,
        0.02,
        animation.head
      );
      horn.rotation.z = side * -0.55;
    }

    add(new THREE.BoxGeometry(0.08, 0.64, 0.09), trim, 0, 0.43, 0.02, animation.head);

    const aura = add(
      new THREE.TorusGeometry(1.05, 0.035, 8, 48),
      eyes,
      0,
      0.07,
      0
    );
    aura.rotation.x = Math.PI / 2;
    animation.aura = aura;

    const bossSword = new THREE.Group();
    bossSword.position.set(0.11, -0.74, -0.12);
    bossSword.rotation.z = -0.2;
    animation.arms[1].pivot.add(bossSword);
    animation.weapon = bossSword;

    add(new THREE.CylinderGeometry(0.07, 0.08, 0.48, 8), dark, 0, -0.22, 0, bossSword);
    add(new THREE.BoxGeometry(0.42, 0.09, 0.12), trim, 0, 0.03, 0, bossSword);
    const bossBladeShape = new THREE.Shape();
    bossBladeShape.moveTo(-0.08, 0.06);
    bossBladeShape.lineTo(-0.105, 0.2);
    bossBladeShape.lineTo(-0.075, 1.02);
    bossBladeShape.lineTo(0, 1.22);
    bossBladeShape.lineTo(0.075, 1.02);
    bossBladeShape.lineTo(0.105, 0.2);
    bossBladeShape.lineTo(0.08, 0.06);
    bossBladeShape.closePath();
    const bossBladeGeometry = new THREE.ExtrudeGeometry(bossBladeShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.01
    });
    bossBladeGeometry.translate(0, 0, -0.0275);
    add(bossBladeGeometry, trim, 0, 0, 0, bossSword);
    add(
      new THREE.BoxGeometry(0.018, 0.76, 0.008),
      eyes,
      0,
      0.66,
      -0.04,
      bossSword
    );

    group.scale.setScalar(1.25);
    return group;
  }

  function createSpawnEffect(position, color) {
    const group = new THREE.Group();
    group.position.set(position.x, 0, position.z);

    const ringMaterial = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9
    });
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.9, 0.09, 8, 32),
      ringMaterial
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    group.add(ring);

    const beamMaterial = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    });
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.9, 4, 12, 1, true),
      beamMaterial
    );
    beam.position.y = 2;
    group.add(beam);

    scene.add(group);
    spawnEffects.push({
      mesh: group,
      ring,
      ringMaterial,
      beamMaterial,
      age: 0
    });
  }

  function createMagicBurst(position, radius, color = 0x76aaff) {
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8
    });
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 14, 12),
      material
    );
    mesh.position.copy(position);
    scene.add(mesh);
    magicEffects.push({
      mesh,
      material,
      age: 0,
      duration: 0.38,
      radius,
      opacity: 0.8,
      rotationSpeed: 0
    });
  }

  function createComboAnimation(position, combo, facingYaw = yaw) {
    const material = new THREE.MeshBasicMaterial({
      color: combo.color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Group();
    const style = combo.breath;

    function addArc(radius, arc, rotation, y = 0) {
      const streak = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.045, 8, 48, arc),
        material
      );
      streak.position.y = y;
      streak.rotation.z = rotation;
      mesh.add(streak);
    }

    function addSlash(length, width, rotation, y = 0) {
      const shape = new THREE.Shape();
      shape.moveTo(-width * 0.15, -length * 0.5);
      shape.lineTo(width * 0.5, length * 0.35);
      shape.lineTo(width * 0.12, length * 0.5);
      shape.lineTo(-width * 0.5, -length * 0.28);
      shape.closePath();
      const slash = new THREE.Mesh(
        new THREE.ShapeGeometry(shape),
        material
      );
      slash.position.y = y;
      slash.rotation.z = rotation;
      mesh.add(slash);
    }

    if (style === "tide") {
      addArc(0.65, Math.PI * 1.55, -0.5, -0.2);
      addArc(0.95, Math.PI * 1.45, 1.2, 0.12);
      addArc(1.25, Math.PI * 1.3, 2.4);
    } else if (style === "storm") {
      addSlash(2.6, 0.22, -0.55);
      addSlash(2.2, 0.16, 0.8);
      addArc(0.58, Math.PI * 1.6, 0.2);
    } else if (style === "ember") {
      addArc(0.7, Math.PI * 1.45, -0.8, -0.15);
      addArc(1.05, Math.PI * 1.3, 0.85, 0.1);
      addSlash(2.2, 0.34, -0.3);
      addSlash(1.8, 0.25, 0.9, 0.2);
    } else {
      addArc(1.05, Math.PI * 2, 0);
      addArc(0.62, Math.PI * 2, 0);
      for (let i = 0; i < 8; i++) {
        addSlash(2.4, 0.16, i * Math.PI / 4);
      }
    }

    mesh.position.copy(position);
    mesh.rotation.y = facingYaw;
    scene.add(mesh);
    magicEffects.push({
      mesh,
      material,
      age: 0,
      duration: style === "storm" ? 0.28 : 0.55,
      radius: combo.radius,
      opacity: 0.95,
      rotationSpeed: style === "storm" ? 12 : style === "sunfire" ? 3 : 6
    });
  }

  function createPlayerAvatar() {
    const root = new THREE.Group();
    root.visible = false;

    const coat = new THREE.MeshStandardMaterial({
      color: 0x16344d,
      roughness: 0.72
    });
    const trim = new THREE.MeshStandardMaterial({
      color: 0x63cfff,
      emissive: 0x12354d,
      roughness: 0.42
    });
    const skin = new THREE.MeshStandardMaterial({
      color: 0xe7b994,
      roughness: 0.82
    });
    const hair = new THREE.MeshStandardMaterial({
      color: 0x17202c,
      roughness: 0.9
    });
    const pants = new THREE.MeshStandardMaterial({
      color: 0x18212a,
      roughness: 0.9
    });
    const blade = new THREE.MeshStandardMaterial({
      color: 0xe5f7ff,
      emissive: 0x397999,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.25
    });

    function add(geometry, material, position, parent = root) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(position[0], position[1], position[2]);
      parent.add(mesh);
      return mesh;
    }

    const torso = new THREE.Group();
    torso.position.y = 1.08;
    root.add(torso);
    add(new THREE.BoxGeometry(0.62, 0.82, 0.38), coat, [0, 0, 0], torso);
    add(new THREE.BoxGeometry(0.68, 0.14, 0.43), trim, [0, -0.32, 0], torso);
    add(new THREE.BoxGeometry(0.13, 0.66, 0.025), trim, [0, 0, -0.2], torso);

    const head = new THREE.Group();
    head.position.set(0, 1.72, 0);
    root.add(head);
    add(new THREE.SphereGeometry(0.23, 12, 10), skin, [0, 0, 0], head);
    add(new THREE.SphereGeometry(0.245, 12, 8), hair, [0, 0.12, 0.035], head);
    add(new THREE.BoxGeometry(0.31, 0.08, 0.17), hair, [0, -0.08, -0.19], head);
    add(new THREE.SphereGeometry(0.035, 8, 6), trim, [-0.08, 0.015, -0.21], head);
    add(new THREE.SphereGeometry(0.035, 8, 6), trim, [0.08, 0.015, -0.21], head);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.38, 1.38, 0);
    root.add(leftArm);
    add(new THREE.CylinderGeometry(0.105, 0.12, 0.56, 8), coat, [0, -0.2, 0], leftArm);
    add(new THREE.SphereGeometry(0.11, 8, 6), skin, [0, -0.51, -0.015], leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.38, 1.38, 0);
    root.add(rightArm);
    add(new THREE.CylinderGeometry(0.105, 0.12, 0.56, 8), coat, [0, -0.2, 0], rightArm);
    add(new THREE.SphereGeometry(0.11, 8, 6), skin, [0, -0.51, -0.015], rightArm);

    const sword = new THREE.Group();
    sword.position.set(0, -0.53, -0.04);
    rightArm.add(sword);
    add(new THREE.CylinderGeometry(0.045, 0.05, 0.28, 8), hair, [0, -0.05, 0], sword);
    add(new THREE.BoxGeometry(0.32, 0.055, 0.07), trim, [0, 0.12, 0], sword);
    add(new THREE.BoxGeometry(0.075, 0.9, 0.035), blade, [0, 0.57, 0], sword);
    add(new THREE.ConeGeometry(0.055, 0.18, 6), blade, [0, 1.1, 0], sword);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.18, 0.68, 0);
    root.add(leftLeg);
    add(new THREE.BoxGeometry(0.2, 0.62, 0.24), pants, [0, -0.28, 0], leftLeg);
    add(new THREE.BoxGeometry(0.24, 0.16, 0.36), coat, [0, -0.62, -0.045], leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.18, 0.68, 0);
    root.add(rightLeg);
    add(new THREE.BoxGeometry(0.2, 0.62, 0.24), pants, [0, -0.28, 0], rightLeg);
    add(new THREE.BoxGeometry(0.24, 0.16, 0.36), coat, [0, -0.62, -0.045], rightLeg);

    return { root, torso, leftArm, rightArm, leftLeg, rightLeg, sword, trim };
  }

  playerAvatar = createPlayerAvatar();
  scene.add(playerAvatar.root);

  function beginBreathingCinematic(combo, targetEnemy) {
    const dx = targetEnemy.mesh.position.x - player.position.x;
    const dz = targetEnemy.mesh.position.z - player.position.z;
    const targetYaw = Math.atan2(-dx, -dz);
    const forward = new THREE.Vector3(
      -Math.sin(targetYaw),
      0,
      -Math.cos(targetYaw)
    );
    const thirdPosition = player.position.clone().add(
      new THREE.Vector3(
        Math.sin(targetYaw) * 3.4,
        2.15,
        Math.cos(targetYaw) * 3.4
      )
    );
    const viewTarget = player.position.clone()
      .addScaledVector(forward, 1.2);
    viewTarget.y = 1.05;
    const poseCamera = new THREE.PerspectiveCamera();
    poseCamera.position.copy(thirdPosition);
    poseCamera.lookAt(viewTarget);

    comboCinematic = {
      combo,
      targetEnemy,
      age: 0,
      entryDuration: 0.22,
      returnStart: 1.12,
      duration: 1.42,
      hitAt: 0.58,
      hitApplied: false,
      targetYaw,
      forward,
      startPosition: player.position.clone(),
      firstPersonPosition: camera.position.clone(),
      firstPersonQuaternion: camera.quaternion.clone(),
      thirdPersonPosition: thirdPosition,
      thirdPersonQuaternion: poseCamera.quaternion.clone(),
      returnPosition: null,
      returnQuaternion: null
    };

    swingDuration = 0;
    swingTime = 0;
    player.velocity.set(0, 0, 0);
    comboTimer += comboCinematic.duration;
    invulnerable = Math.max(invulnerable, comboCinematic.duration);
    playerAvatar.root.visible = true;
    playerAvatar.root.position.copy(player.position);
    playerAvatar.root.rotation.y = targetYaw;
    playerAvatar.trim.color.setHex(combo.color);
    playerAvatar.trim.emissive.setHex(combo.color);
    viewSword.visible = false;
  }

  function applyBreathingImpact(sequence) {
    const combo = sequence.combo;
    const target = sequence.targetEnemy;
    const impact = (
      target.alive
        ? target.mesh.position
        : sequence.startPosition
    ).clone();
    impact.y = 1.2;
    createComboAnimation(impact, combo, sequence.targetYaw);

    const targets = enemies.filter(enemy => {
      if (!enemy.alive) return false;
      if (!combo.magic) return enemy === target;
      return Math.hypot(
        enemy.mesh.position.x - impact.x,
        enemy.mesh.position.z - impact.z
      ) <= combo.radius;
    });

    for (const enemy of targets) {
      const damage = Math.round(
        (combo.baseDamage + level * combo.levelDamage) *
        (1 + player.damageBonus) *
        (combo.magic ? 1 + player.magicDamageBonus : 1)
      );
      enemy.health -= damage;
      enemy.hitFlash = 0.2;
      if (enemy.health <= 0) killEnemy(enemy);
    }
    updateHud();
  }

  function updateBreathingCinematic(dt) {
    const sequence = comboCinematic;
    if (!sequence) return;

    sequence.age += dt;
    const phaseStart = sequence.entryDuration;
    const phaseEnd = sequence.returnStart;
    const attackProgress = Math.max(
      0,
      Math.min(1, (sequence.age - phaseStart) / (phaseEnd - phaseStart))
    );
    const power = Math.sin(attackProgress * Math.PI);
    const swingCycles =
      sequence.combo.breath === "storm"
        ? 8
        : sequence.combo.breath === "ember"
          ? 3
          : sequence.combo.breath === "sunfire"
            ? 6
            : 4;
    const swing = power * Math.sin(attackProgress * Math.PI * swingCycles);
    const lunge = power * (
      sequence.combo.breath === "storm" ? 0.82 : 0.62
    );
    const actorPosition = sequence.startPosition.clone()
      .addScaledVector(sequence.forward, lunge);
    actorPosition.y = power * 0.08;
    playerAvatar.root.position.copy(actorPosition);
    playerAvatar.root.rotation.y =
      sequence.targetYaw + swing * 0.22;
    playerAvatar.torso.rotation.x =
      -0.12 - power * 0.42;
    playerAvatar.torso.rotation.z =
      swing * 0.08;
    playerAvatar.rightArm.rotation.x =
      -0.65 - swing * 0.8;
    playerAvatar.rightArm.rotation.z =
      -0.25 + swing * 0.95;
    playerAvatar.leftArm.rotation.x =
      0.2 + power * 0.65;
    playerAvatar.leftArm.rotation.z =
      0.22 - swing * 0.3;
    playerAvatar.leftLeg.rotation.x =
      swing * 0.48;
    playerAvatar.rightLeg.rotation.x =
      -swing * 0.48;
    playerAvatar.sword.rotation.z =
      -0.3 + swing * 1.55;

    if (sequence.age < sequence.entryDuration) {
      const progress = Math.min(1, sequence.age / sequence.entryDuration);
      const eased = progress * progress * (3 - 2 * progress);
      camera.position.lerpVectors(
        sequence.firstPersonPosition,
        sequence.thirdPersonPosition,
        eased
      );
      camera.quaternion.slerpQuaternions(
        sequence.firstPersonQuaternion,
        sequence.thirdPersonQuaternion,
        eased
      );
    } else if (sequence.age < sequence.returnStart) {
      camera.position
        .copy(sequence.thirdPersonPosition)
        .addScaledVector(sequence.forward, lunge);
      const lookTarget = actorPosition.clone()
        .addScaledVector(sequence.forward, 1.2);
      lookTarget.y = 1.05;
      camera.lookAt(lookTarget);
    } else {
      if (!sequence.returnPosition) {
        sequence.returnPosition = camera.position.clone();
        sequence.returnQuaternion = camera.quaternion.clone();
      }
      const progress = Math.min(
        1,
        (sequence.age - sequence.returnStart) /
          (sequence.duration - sequence.returnStart)
      );
      const eased = progress * progress * (3 - 2 * progress);
      camera.position.lerpVectors(
        sequence.returnPosition,
        sequence.firstPersonPosition,
        eased
      );
      camera.quaternion.slerpQuaternions(
        sequence.returnQuaternion,
        sequence.firstPersonQuaternion,
        eased
      );
    }

    if (!sequence.hitApplied && sequence.age >= sequence.hitAt) {
      sequence.hitApplied = true;
      applyBreathingImpact(sequence);
    }

    if (sequence.age >= sequence.duration) {
      playerAvatar.root.visible = false;
      playerAvatar.root.position.copy(player.position);
      playerAvatar.torso.rotation.set(0, 0, 0);
      playerAvatar.leftArm.rotation.set(0, 0, 0);
      playerAvatar.rightArm.rotation.set(0, 0, 0);
      playerAvatar.leftLeg.rotation.set(0, 0, 0);
      playerAvatar.rightLeg.rotation.set(0, 0, 0);
      playerAvatar.sword.rotation.set(0, 0, 0);
      camera.position.copy(sequence.firstPersonPosition);
      camera.quaternion.copy(sequence.firstPersonQuaternion);
      viewSword.visible = true;
      comboCinematic = null;
    }
  }

  function fireBossMagic(enemy, spread) {
    playTone(420, 170, 0.2, "sine", 0.018);
    const material = new THREE.MeshStandardMaterial({
      color: 0xc07bff,
      emissive: 0x7d35ff,
      emissiveIntensity: 1.8,
      roughness: 0.2
    });
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 12, 10),
      material
    );
    mesh.position.set(
      enemy.mesh.position.x,
      1.35,
      enemy.mesh.position.z
    );
    scene.add(mesh);

    const direction = new THREE.Vector3(
      player.position.x - mesh.position.x,
      1.1 - mesh.position.y,
      player.position.z - mesh.position.z
    ).normalize();
    direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);

    bossProjectiles.push({
      mesh,
      direction,
      speed: 9,
      damage: enemy.damage * 0.72,
      age: 0
    });
  }

  function updateBossProjectiles(dt) {
    const playerTarget = new THREE.Vector3(
      player.position.x,
      1.1,
      player.position.z
    );

    for (let i = bossProjectiles.length - 1; i >= 0; i--) {
      const projectile = bossProjectiles[i];
      projectile.age += dt;
      projectile.mesh.position.addScaledVector(
        projectile.direction,
        projectile.speed * dt
      );

      if (projectile.mesh.position.distanceTo(playerTarget) < 0.75) {
        scene.remove(projectile.mesh);
        disposeObject3D(projectile.mesh);
        bossProjectiles.splice(i, 1);
        hurtPlayer(projectile.damage);
        continue;
      }

      if (projectile.age > 5) {
        scene.remove(projectile.mesh);
        disposeObject3D(projectile.mesh);
        bossProjectiles.splice(i, 1);
      }
    }
  }

  function spawnEnemy(isBoss, index, monsterType = 0) {
    const bossType = (floorNumber - 1) % bossLooks.length;
    const monsterLook = monsterLooks[monsterType % monsterLooks.length];
    const mesh = makeEnemyModel(isBoss, bossType, monsterType);
    const angle = index * Math.PI * 2 / 5 + Math.random() * 0.4;
    const radius = isBoss ? 10 : 8 + Math.random() * 5;

    mesh.position.set(
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius
    );
    scene.add(mesh);

    createSpawnEffect(
      mesh.position,
      isBoss ? bossLooks[bossType].glow : monsterLook.glow
    );

    const scale = 1 + Math.min(floorNumber - 1, MAX_DUNGEON_FLOOR - 1) * 0.01;
    const maxHealth = Math.floor(
      (isBoss ? 250 : 65 + monsterType * 12) * scale
    );

    enemies.push({
      mesh,
      alive: true,
      boss: isBoss,
      monsterType,
      health: maxHealth,
      maxHealth,
      damage: (isBoss ? 18 : 8 + monsterType) * scale,
      speed: isBoss
        ? 1.8 + Math.min(floorNumber * 0.025, 0.8)
        : (monsterType === 1 ? 2.7 : monsterType === 2 ? 1.7 : 2.2) +
          Math.random() * 0.35,
      attack: 1 + Math.random(),
      windup: 0,
      windupDuration: 0,
      attackAnimation: 0,
      magicPoseTimer: 0,
      magicTimer: isBoss ? 3.2 : Infinity,
      magicComboTimer: 0,
      magicComboRemaining: 0,
      magicShotIndex: 0,
      hitFlash: 0,
      moving: false,
      dying: false,
      deathTimer: 0,
      deathStartY: 0,
      deathDirection: Math.random() < 0.5 ? -1 : 1,
      name: isBoss ? bossLooks[bossType].name : monsterLook.name,
      phase: Math.random() * Math.PI * 2
    });
  }

  function animateEnemyModel(enemy) {
    const animation = enemy.mesh.userData.animation;
    if (!animation) return;

    const time = elapsed + enemy.phase;
    const gaitSpeed = animation.kind === 1 ? 10 : animation.kind === 2 ? 5 : 7.5;
    const gait = Math.sin(time * gaitSpeed);
    const idle = Math.sin(time * 2.1);
    const movement = enemy.moving ? 1 : 0;
    const windup = enemy.windupDuration
      ? Math.min(1, Math.max(0, 1 - enemy.windup / enemy.windupDuration))
      : 0;
    const strike = enemy.windup > 0 ? windup : enemy.attackAnimation;
    const cast = Math.min(1, enemy.magicPoseTimer / 0.8);
    const hit = Math.min(1, enemy.hitFlash / 0.2);

    if (animation.torso) {
      animation.torso.rotation.x =
        (enemy.boss ? -0.025 : 0) +
        movement * Math.sin(time * 2) * 0.035 +
        (enemy.windup > 0 ? -windup * 0.12 : 0);
      animation.torso.rotation.z =
        idle * 0.018 + gait * movement * 0.025 +
        Math.sin(time) * hit * 0.12;

      if (animation.kind === 4) {
        animation.torso.position.y = 0.86 + Math.sin(time * 2.4) * 0.09;
      }
    }

    if (animation.head) {
      animation.head.rotation.x =
        Math.sin(time * 1.5) * 0.025 +
        (enemy.windup > 0 ? windup * 0.1 : 0);
      animation.head.rotation.z =
        Math.sin(time * 1.2) * 0.035 +
        (enemy.moving ? Math.sin(time * 0.8) * 0.025 : 0);
    }

    for (const arm of animation.arms) {
      let armSwing = movement * Math.sin(time * gaitSpeed + arm.side * Math.PI) * 0.42;
      if (arm.side > 0 && enemy.windup > 0) {
        armSwing -= strike * (enemy.boss ? 0.8 : 0.55);
      } else if (arm.side > 0 && enemy.attackAnimation > 0) {
        armSwing += strike * (enemy.boss ? 0.75 : 0.5);
      }
      if (enemy.boss) armSwing -= cast * 0.55;

      arm.pivot.rotation.x = armSwing + idle * 0.025;
      arm.pivot.rotation.z =
        arm.side * (0.04 + gait * movement * 0.08) +
        (enemy.boss && arm.side > 0 ? strike * 0.18 : 0);
    }

    for (const leg of animation.legs) {
      const legPhase =
        time * (animation.kind === 1 ? 10 : gaitSpeed) +
        (leg.index || 0) * Math.PI / 2 +
        (leg.side > 0 ? Math.PI : 0);
      leg.pivot.rotation.x =
        movement * Math.sin(legPhase) *
          (animation.kind === 2 ? 0.32 : 0.58) +
        idle * 0.018;
      leg.pivot.rotation.z =
        (leg.baseRotationZ || 0) +
        movement * Math.sin(legPhase) * 0.08;

      if (leg.pivot.userData.knee) {
        leg.pivot.userData.knee.rotation.z =
          leg.side * Math.max(0, Math.sin(legPhase)) * 0.38;
      }
    }

    if (animation.cape) {
      animation.cape.rotation.z =
        Math.sin(time * 2.4) * (0.06 + movement * 0.1);
    }
    if (animation.aura) {
      animation.aura.scale.setScalar(1 + Math.sin(time * 2.6) * 0.055);
    }
    if (animation.weapon) {
      animation.weapon.rotation.z = -0.2 + Math.sin(time * 3) * 0.035;
    }
  }

  function updateEnemyDeathAnimations(dt) {
    for (const enemy of enemies) {
      if (enemy.alive || !enemy.dying) continue;

      enemy.deathTimer = Math.max(0, enemy.deathTimer - dt);
      const progress = 1 - enemy.deathTimer / 0.42;
      enemy.mesh.rotation.z = enemy.deathDirection * progress * 1.25;
      enemy.mesh.position.y = enemy.deathStartY - progress * 0.5;
      enemy.mesh.scale.setScalar(
        (enemy.boss ? 1.25 : 1) * (1 - progress * 0.72)
      );

      if (enemy.deathTimer === 0) {
        scene.remove(enemy.mesh);
        disposeObject3D(enemy.mesh);
        enemy.dying = false;
      }
    }
  }

  function clearCombatObjects() {
    for (const enemy of enemies) {
      scene.remove(enemy.mesh);
      disposeObject3D(enemy.mesh);
    }
    for (const projectile of projectiles) {
      scene.remove(projectile.mesh);
      disposeObject3D(projectile.mesh);
    }
    for (const projectile of bossProjectiles) {
      scene.remove(projectile.mesh);
      disposeObject3D(projectile.mesh);
    }
    for (const pickup of pickups) {
      scene.remove(pickup.mesh);
      disposeObject3D(pickup.mesh);
    }
    for (const wave of swordWaves) {
      scene.remove(wave.mesh);
      disposeObject3D(wave.mesh);
    }
    for (const effect of spawnEffects) {
      scene.remove(effect.mesh);
      disposeObject3D(effect.mesh);
    }
    for (const effect of magicEffects) {
      scene.remove(effect.mesh);
      disposeObject3D(effect.mesh);
    }

    enemies = [];
    projectiles = [];
    bossProjectiles = [];
    pickups = [];
    swordWaves = [];
    spawnEffects = [];
    magicEffects = [];
  }

  function spawnFloor(continueTrek = false) {
    clearCombatObjects();
    buildRoom(floorNumber);

    if (!continueTrek) {
      player.position.set(0, 0, 5);
      player.velocity.set(0, 0, 0);
      lastFootstepPosition.copy(player.position);
      footstepDistance = 0;
      yaw = 0;
      pitch = -0.12;
    }

    const unlockedMonsterCount = Math.min(
      monsterLooks.length,
      2 + Math.floor((floorNumber - 1) / 2)
    );
    const bossFloor = floorNumber % 5 === 0;
    for (let i = 0; i < 5; i++) {
      const monsterType = (i + floorNumber - 1) % unlockedMonsterCount;
      spawnEnemy(bossFloor && i === 4, i, monsterType);
    }

    highestFloorUnlocked = Math.max(highestFloorUnlocked, floorNumber);
    showNotice(
      `FLOOR ${floorNumber}/${MAX_DUNGEON_FLOOR} · ${DUNGEON_MAPS[(floorNumber - 1) % DUNGEON_MAPS.length].name}` +
        (bossFloor ? ` · BOSS: ${enemies[4].name}!` : " · DEFEAT THE MONSTERS!"),
      3
    );
    gameState = "playing";
    floorAdvanceTimer = 0;
    updateHud();
    saveGame();
  }

  // ---------- XP and upgrades ----------

  function gainXP(amount) {
    xp += amount;
    while (xp >= xpNeeded) {
      xp -= xpNeeded;
      level++;
      xpNeeded = Math.min(1200, Math.floor(100 + level * 24));
      maxHealth += 12;
      maxMana += 10;
      health = maxHealth;
      mana = maxMana;
      const forms = getBreathForms();
      const formIndex = forms.findIndex(
        form => form.unlockLevel === level
      );
      const combo = formIndex >= 0 ? forms[formIndex] : null;
      showNotice(
        combo
          ? `LEVEL ${level}! New form: ${keyName(bindings[BREATH_ACTIONS[formIndex]])} · ${combo.name}.`
          : `LEVEL UP! You are now level ${level}.`,
        2.5
      );
    }
  }

  function addPickup(position, type) {
    const color =
      type === "gold"
        ? 0xf1c34c
        : type === "health"
          ? 0x65e17a
          : 0x5caaff;

    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.27),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.45
      })
    );

    mesh.position.set(position.x, 0.65, position.z);
    scene.add(mesh);
    pickups.push({
      mesh,
      type,
      phase: Math.random() * 5
    });
  }

  const upgrades = [
    {
      name: "Vitality",
      description: "+25 max health and heal 25.",
      apply() {
        maxHealth += 25;
        health = Math.min(maxHealth, health + 25);
      }
    },
    {
      name: "Arcane Flow",
      description: "+25 max mana and restore 35.",
      apply() {
        maxMana += 25;
        mana = Math.min(maxMana, mana + 35);
      }
    },
    {
      name: "Sharpened Edge",
      description: "Increase sword and wave damage by 20%.",
      apply() {
        player.damageBonus += 0.2;
      }
    },
    {
      name: "Swift Step",
      description: "Move faster and dodge more quickly.",
      apply() {
        player.speedBonus += 0.6;
      }
    },
    {
      name: "Mana Siphon",
      description: "Magic costs 5 less mana.",
      apply() {
        player.manaDiscount += 5;
      }
    },
    {
      name: "Arcane Burst",
      description: "Increase magic explosion radius.",
      apply() {
        player.magicRadius += 0.7;
      }
    },
    {
      name: "Arcane Power",
      description: "Increase magic damage by 20%.",
      apply() {
        player.magicDamageBonus += 0.2;
      }
    }
  ];

  function showDungeonVictory() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    crosshair.style.display = "none";
    pauseButton.style.display = "none";
    card.innerHTML = `
      <h1>Dungeon conquered</h1>
      <p>You cleared all ${MAX_DUNGEON_FLOOR} floors. Choose any floor you unlocked to keep exploring and earning XP.</p>
      <button id="victory-replay" class="button">Replay a floor</button>
      <button id="victory-sanctuary" class="button secondary">Return to sanctuary</button>
    `;
    overlay.style.display = "flex";
    document.getElementById("victory-replay").addEventListener("click", () => {
      enterHub();
      showFloorSelect();
    });
    document.getElementById("victory-sanctuary").addEventListener("click", enterHub);
  }

  function clearFloor() {
    if (gameState !== "playing") return;
    const clearedFloor = floorNumber;
    const floorXp = 75;
    const reward = upgrades[Math.floor(Math.random() * upgrades.length)];
    gameState = "cleared";

    for (const pickup of pickups) {
      collectPickup(pickup, false);
    }
    pickups = [];
    reward.apply();
    health = Math.min(maxHealth, health + Math.ceil(maxHealth * 0.3));
    mana = Math.min(maxMana, mana + Math.ceil(maxMana * 0.3));
    gold += 15 + Math.min(clearedFloor * 3, 500);
    gainXP(floorXp);

    if (clearedFloor >= MAX_DUNGEON_FLOOR) {
      gameState = "victory";
      floorAdvanceTimer = 0;
      highestFloorUnlocked = MAX_DUNGEON_FLOOR;
      showDungeonVictory();
      saveGame();
      updateHud();
      return;
    }

    floorNumber = clearedFloor + 1;
    highestFloorUnlocked = Math.max(highestFloorUnlocked, floorNumber);
    floorAdvanceTimer = 2.5;
    showNotice(
      `FLOOR ${clearedFloor} COMPLETE · +${floorXp} XP · ${reward.name} · NEXT: ${floorNumber}`,
      floorAdvanceTimer
    );
    saveGame();
    updateHud();
  }

  function killEnemy(enemy) {
    if (!enemy.alive) return;

    enemy.alive = false;
    enemy.dying = true;
    enemy.deathTimer = 0.42;
    enemy.deathStartY = enemy.mesh.position.y;
    const position = enemy.mesh.position.clone();
    kills++;

    gainXP(enemy.boss ? 130 : 35);
    addPickup(position, "gold");

    if (Math.random() < 0.22) addPickup(position, "health");
    if (Math.random() < 0.3) addPickup(position, "mana");

    if (enemies.every(item => !item.alive)) {
      clearFloor();
    }
    updateHud();
  }

  // ---------- Combat ----------

  function nearestEnemy() {
    let found = null;
    let distance = Infinity;

    for (const enemy of enemies) {
      if (!enemy.alive) continue;

      const currentDistance = Math.hypot(
        enemy.mesh.position.x - player.position.x,
        enemy.mesh.position.z - player.position.z
      );

      if (currentDistance < distance) {
        found = enemy;
        distance = currentDistance;
      }
    }

    return { enemy: found, distance };
  }

  function executeCombo(combo) {
    const target = nearestEnemy();
    if (!target.enemy || target.distance > combo.radius) {
      showNotice("No enemy is close enough for that combo.", 0.8);
      return;
    }

    if (combo.magic) {
      mana -= combo.manaCost;
      playTone(480, 95, 0.32, "sine", 0.055);
    } else {
      playNoise(0.18, 0.055, 1100);
    }
    comboTimer = combo.cooldown;
    beginBreathingCinematic(combo, target.enemy);
    showNotice(`COMBO: ${combo.name}!`, 1.4);
  }

  function activateBreathForm(index) {
    if (gameState !== "playing" || comboCinematic) return;

    const form = getBreathForms()[index];
    if (!form) {
      showNotice("That breathing form is not available.", 1);
      return;
    }
    if (level < form.unlockLevel) {
      showNotice(
        `${form.name} unlocks at level ${form.unlockLevel}.`,
        1.4
      );
      return;
    }
    if (comboTimer > 0) {
      showNotice("Your breathing forms are recovering.", 0.8);
      return;
    }
    if (form.magic && mana < form.manaCost) {
      showNotice("Not enough mana for that breathing form.", 1);
      return;
    }

    executeCombo(form);
  }

  function performCombatAction(action) {
    if (comboCinematic) return;
    if (action === "light") startSwordSwing(false);
    if (action === "heavy") startSwordSwing(true);
    if (action === "magic") castMagic();
  }

  function createSwordWave(heavy) {
    const mesh = new THREE.Group();
    const materials = [];
    const color = heavy ? 0xff344d : 0x9feaff;

    function addGlow(geometry, glowColor, opacity) {
      const material = new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      materials.push({ material, opacity });
      mesh.add(new THREE.Mesh(geometry, material));
    }

    function addArc(radius, thickness, arc, rotation, glowColor, opacity) {
      const streak = new THREE.Mesh(
        new THREE.TorusGeometry(radius, thickness, 8, 36, arc),
        new THREE.MeshBasicMaterial({
          color: glowColor,
          transparent: true,
          opacity,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      streak.rotation.z = rotation;
      materials.push({ material: streak.material, opacity });
      mesh.add(streak);
    }

    addArc(
      heavy ? 1.02 : 0.74,
      heavy ? 0.045 : 0.032,
      Math.PI * 1.42,
      -0.28,
      color,
      0.8
    );
    addArc(
      heavy ? 0.72 : 0.51,
      heavy ? 0.035 : 0.024,
      Math.PI * 1.18,
      0.58,
      0xe9fbff,
      0.9
    );
    addArc(
      heavy ? 1.22 : 0.88,
      0.018,
      Math.PI * 1.05,
      0.94,
      color,
      0.55
    );

    const slashShape = new THREE.Shape();
    slashShape.moveTo(-0.74, -0.12);
    slashShape.lineTo(-0.52, 0.08);
    slashShape.lineTo(0.74, 0.28);
    slashShape.lineTo(0.52, 0.1);
    slashShape.closePath();
    const slash = new THREE.Mesh(
      new THREE.ShapeGeometry(slashShape),
      new THREE.MeshBasicMaterial({
        color: 0xf3fdff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    slash.scale.setScalar(heavy ? 1.25 : 0.9);
    slash.position.z = 0.035;
    materials.push({ material: slash.material, opacity: 0.72 });
    mesh.add(slash);

    addGlow(
      new THREE.SphereGeometry(heavy ? 0.16 : 0.11, 12, 10),
      heavy ? 0xffb0a7 : 0xffffff,
      0.92
    );

    const direction = new THREE.Vector3(
      -Math.sin(yaw),
      0,
      -Math.cos(yaw)
    ).normalize();

    mesh.position.set(
      player.position.x + direction.x * 0.9,
      1.2,
      player.position.z + direction.z * 0.9
    );
    mesh.rotation.y = yaw;
    scene.add(mesh);

    swordWaves.push({
      mesh,
      direction,
      age: 0,
      maxAge: heavy ? 0.42 : 0.32,
      speed: heavy ? 7.5 : 9.5,
      damage: Math.round(
        (heavy ? 28 + level * 2 : 14 + level) *
        (1 + player.damageBonus)
      ),
      hitEnemies: new Set(),
      materials,
      heavy
    });
  }

  function startSwordSwing(heavy = false) {
    if (gameState !== "playing") return;
    if (heavy ? heavyTimer > 0 : attackTimer > 0) return;

    if (heavy) {
      heavyTimer = Math.max(
        0.45,
        0.78 - player.speedBonus * 0.03
      );
    } else {
      attackTimer = 0.34;
    }

    swingTime = 0;
    swingDuration = heavy ? 0.5 : 0.35;
    swingHeavy = heavy;
    playNoise(heavy ? 0.18 : 0.13, heavy ? 0.045 : 0.03, 1400);
    createSwordWave(heavy);

    const target = nearestEnemy();
    if (
      target.enemy &&
      target.distance <= (heavy ? 4.2 : 3.2)
    ) {
      const dx =
        target.enemy.mesh.position.x - player.position.x;
      const dz =
        target.enemy.mesh.position.z - player.position.z;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const dot =
        (dx * forwardX + dz * forwardZ) /
        Math.max(0.01, target.distance);

      if (dot > 0.15) {
        playNoise(0.085, 0.075, 360);
        const damage = Math.round(
          (heavy ? 38 + level * 3 : 20 + level * 2) *
          (1 + player.damageBonus)
        );

        target.enemy.health -= damage;

        const length = Math.max(0.01, Math.hypot(dx, dz));
        const knockback = heavy ? 0.55 : 0.22;

        target.enemy.mesh.position.x += dx / length * knockback;
        target.enemy.mesh.position.z += dz / length * knockback;
        target.enemy.hitFlash = 0.18;

        showNotice(heavy ? "Heavy strike!" : "Sword hit!", 0.5);

        if (target.enemy.health <= 0) {
          killEnemy(target.enemy);
        }
        updateHud();
        return;
      }
    }

    showNotice(heavy ? "Heavy slash!" : "Sword wave!", 0.45);
  }

  function castMagic() {
    if (gameState !== "playing" || magicTimer > 0) return;

    const target = nearestEnemy();
    if (!target.enemy) {
      showNotice("No enemy to target.", 0.8);
      return;
    }

    const cost = Math.max(8, 24 - player.manaDiscount);
    if (mana < cost) {
      showNotice("Not enough mana.", 0.8);
      return;
    }

    mana -= cost;
    magicTimer = 0.72;
    playTone(340, 760, 0.24, "sine", 0.045);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0x9bc7ff,
        emissive: 0x355dff,
        emissiveIntensity: 2,
        roughness: 0.2
      })
    );

    orb.position.set(
      player.position.x,
      1.45,
      player.position.z
    );
    scene.add(orb);

    projectiles.push({
      mesh: orb,
      enemy: target.enemy,
      speed: 22,
      damage: Math.round(
        (38 + level * 5) *
        (1 + player.magicDamageBonus)
      ),
      radius: 2.8 + player.magicRadius
    });

    showNotice("Arcane bolt!", 0.6);
    updateHud();
  }

  function dodge() {
    if (comboCinematic || gameState !== "playing" || dodgeTimer > 0) return;

    dodgeTimer = Math.max(
      0.48,
      0.82 - player.speedBonus * 0.05
    );
    invulnerable = 0.42;

    const forward =
      (keysDown[bindings.forward] ? 1 : 0) -
      (keysDown[bindings.backward] ? 1 : 0);
    const sideways =
      (keysDown[bindings.right] ? 1 : 0) -
      (keysDown[bindings.left] ? 1 : 0);

    let dx =
      -Math.sin(yaw) * forward +
      Math.cos(yaw) * sideways;
    let dz =
      -Math.cos(yaw) * forward -
      Math.sin(yaw) * sideways;

    if (!dx && !dz) {
      dx = -Math.sin(yaw);
      dz = -Math.cos(yaw);
    }

    const length = Math.max(0.01, Math.hypot(dx, dz));
    player.velocity.x += dx / length * 12;
    player.velocity.z += dz / length * 12;
    showNotice("Dodge!", 0.4);
  }

  function hurtPlayer(amount) {
    if (invulnerable > 0 || gameState !== "playing") return;

    const blocked = Boolean(keysDown[bindings.block]);
    const blockMultiplier = blocked ? 0.28 : 1;
    const armorMultiplier = 1 - player.armorReduction;

    health = Math.max(
      0,
      health - amount * blockMultiplier * armorMultiplier
    );
    playNoise(0.13, blocked ? 0.045 : 0.075, 250);
    playTone(blocked ? 180 : 105, blocked ? 100 : 52, 0.16, "sine", 0.045);

    invulnerable = 0.45;
    cameraShake = Math.max(cameraShake, blocked ? 0.06 : 0.16);

    showNotice(
      blocked ? "Blocked most of the hit!" : "You were hit!",
      0.7
    );

    if (health <= 0) {
      gameState = "dead";
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }

      showMenu(
        "Fighter down",
        `Floor ${floorNumber}/${MAX_DUNGEON_FLOOR} · Level ${level} · ${kills} targets defeated. You can retry this floor or any floor you unlocked.`,
        "Return to FIGHTER",
        enterHub
      );
    }

    updateHud();
  }

  // ---------- Effects ----------

  function updateSwordWaves(dt) {
    for (let i = swordWaves.length - 1; i >= 0; i--) {
      const wave = swordWaves[i];

      wave.age += dt;
      wave.mesh.position.addScaledVector(
        wave.direction,
        wave.speed * dt
      );
      const progress = Math.min(1, wave.age / wave.maxAge);
      wave.mesh.rotation.z += dt * (wave.heavy ? 2.8 : 1.8);
      wave.mesh.scale.setScalar(0.82 + progress * 0.5);
      for (const effect of wave.materials) {
        effect.material.opacity =
          effect.opacity * Math.pow(1 - progress, 1.35);
      }

      for (const enemy of enemies) {
        if (!enemy.alive || wave.hitEnemies.has(enemy)) continue;

        const distance = Math.hypot(
          enemy.mesh.position.x - wave.mesh.position.x,
          enemy.mesh.position.z - wave.mesh.position.z
        );

        if (distance < (enemy.boss ? 1.8 : 1.35)) {
          wave.hitEnemies.add(enemy);
          enemy.health -= wave.damage;
          enemy.hitFlash = 0.18;

          if (enemy.health <= 0) {
            killEnemy(enemy);
          }
        }
      }

      if (wave.age >= wave.maxAge) {
        scene.remove(wave.mesh);
        disposeObject3D(wave.mesh);
        swordWaves.splice(i, 1);
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const shot = projectiles[i];

      if (!shot.enemy.alive) {
        scene.remove(shot.mesh);
        disposeObject3D(shot.mesh);
        projectiles.splice(i, 1);
        continue;
      }

      const target = shot.enemy.mesh.position.clone();
      target.y = 1.2;
      const direction =
        target.sub(shot.mesh.position).normalize();

      shot.mesh.position.addScaledVector(
        direction,
        shot.speed * dt
      );

      const impact = shot.enemy.mesh.position.clone();
      impact.y += 1.2;

      if (shot.mesh.position.distanceTo(impact) < 0.7) {
        const primary = shot.enemy;
        const burstPosition = primary.mesh.position.clone();

        primary.health -= shot.damage;
        primary.hitFlash = 0.2;

        for (const enemy of enemies) {
          if (!enemy.alive || enemy === primary) continue;

          const distance = Math.hypot(
            enemy.mesh.position.x - burstPosition.x,
            enemy.mesh.position.z - burstPosition.z
          );

          if (distance < shot.radius) {
            enemy.health -= Math.round(shot.damage * 0.45);
            enemy.hitFlash = 0.16;

            if (enemy.health <= 0) {
              killEnemy(enemy);
            }
          }
        }

        scene.remove(shot.mesh);
        disposeObject3D(shot.mesh);
        projectiles.splice(i, 1);
        playTone(150, 48, 0.13, "triangle", 0.055);
        createMagicBurst(burstPosition, shot.radius);

        if (primary.health <= 0) {
          killEnemy(primary);
        }

        showNotice("Arcane burst!", 0.65);
        updateHud();
      }
    }
  }

  function collectPickup(pickup, showMessage = true) {
    if (pickup.type === "gold") {
      gold += 5;
      if (showMessage) showNotice("+5 gold", 0.6);
    } else if (pickup.type === "health") {
      health = Math.min(maxHealth, health + 24);
      if (showMessage) showNotice("Health restored", 0.7);
    } else {
      mana = Math.min(maxMana, mana + 30);
      if (showMessage) showNotice("Mana restored", 0.7);
    }

    scene.remove(pickup.mesh);
    disposeObject3D(pickup.mesh);
  }

  function updatePickups(dt) {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const pickup = pickups[i];

      pickup.mesh.rotation.y += dt * 1.5;
      pickup.mesh.position.y =
        0.65 +
        Math.sin(elapsed * 3 + pickup.phase) * 0.12;

      const distance = Math.hypot(
        player.position.x - pickup.mesh.position.x,
        player.position.z - pickup.mesh.position.z
      );

      if (distance < 1.2) {
        collectPickup(pickup);
        pickups.splice(i, 1);
      }
    }
  }

  function updateEffects(dt) {
    for (let i = spawnEffects.length - 1; i >= 0; i--) {
      const effect = spawnEffects[i];
      effect.age += dt;
      const progress = Math.min(1, effect.age / 0.9);

      effect.ring.scale.setScalar(0.6 + progress * 1.8);
      effect.ringMaterial.opacity = 0.9 * (1 - progress);
      effect.beamMaterial.opacity = 0.28 * (1 - progress);

      if (progress >= 1) {
        scene.remove(effect.mesh);
        disposeObject3D(effect.mesh);
        spawnEffects.splice(i, 1);
      }
    }

    for (let i = magicEffects.length - 1; i >= 0; i--) {
      const effect = magicEffects[i];
      effect.age += dt;
      const progress =
        Math.min(1, effect.age / effect.duration);

      effect.mesh.scale.setScalar(
        1 + progress * effect.radius
      );
      effect.mesh.rotation.z += effect.rotationSpeed * dt;
      effect.material.opacity =
        effect.opacity * (1 - progress);

      if (progress >= 1) {
        scene.remove(effect.mesh);
        disposeObject3D(effect.mesh);
        magicEffects.splice(i, 1);
      }
    }
  }

  // ---------- Input and movement ----------

  function lockMouse() {
    if (renderer.domElement.requestPointerLock) {
      renderer.domElement.requestPointerLock();
    } else {
      showNotice("Mouse lock is unavailable in this browser.", 2);
    }
  }

  document.addEventListener("mousemove", event => {
    if (
      comboCinematic ||
      document.pointerLockElement !== renderer.domElement
    ) return;
    yaw -= event.movementX * mouseSensitivity;
    pitch -= event.movementY * mouseSensitivity;
    pitch = Math.max(-1.25, Math.min(0.8, pitch));
  });

  document.addEventListener("mousedown", event => {
    if (event.button !== 0 || gameState !== "playing") return;
    if (document.pointerLockElement !== renderer.domElement) return;
    performCombatAction("light");
  });

  renderer.domElement.addEventListener("click", () => {
    if (
      (gameState === "hub" || gameState === "playing") &&
      document.pointerLockElement !== renderer.domElement
    ) {
      lockMouse();
    }
  });

  renderer.domElement.addEventListener("contextmenu", event => {
    event.preventDefault();
  });

  document.addEventListener("pointerlockchange", () => {
    if (
      gameState === "playing" &&
      document.pointerLockElement !== renderer.domElement
    ) {
      showNotice(
        "Mouse released. Click the game to capture it again.",
        2
      );
    }
  });

  function updateCombatTimers(dt) {
    if (gameState !== "playing") return;
    attackTimer = Math.max(0, attackTimer - dt);
    heavyTimer = Math.max(0, heavyTimer - dt);
    magicTimer = Math.max(0, magicTimer - dt);
    dodgeTimer = Math.max(0, dodgeTimer - dt);
    comboTimer = Math.max(0, comboTimer - dt);
    invulnerable = Math.max(0, invulnerable - dt);
  }

  function updatePlayer(dt) {
    if (
      gameState !== "playing" &&
      gameState !== "hub" &&
      gameState !== "cleared"
    ) return;

    if (comboCinematic) {
      player.velocity.set(0, 0, 0);
      updateBreathingCinematic(dt);
      updateCombatTimers(dt);
      return;
    }

    const forward =
      (keysDown[bindings.forward] ? 1 : 0) -
      (keysDown[bindings.backward] ? 1 : 0);
    const sideways =
      (keysDown[bindings.right] ? 1 : 0) -
      (keysDown[bindings.left] ? 1 : 0);

    let moveX =
      -Math.sin(yaw) * forward +
      Math.cos(yaw) * sideways;
    let moveZ =
      -Math.cos(yaw) * forward -
      Math.sin(yaw) * sideways;

    const moving = Boolean(moveX || moveZ);

    if (moving) {
      const length = Math.hypot(moveX, moveZ);
      moveX /= length;
      moveZ /= length;
    }

    const blocking = Boolean(keysDown[bindings.block]);
    const speed =
      (blocking ? 1.8 : 4.1) +
      player.speedBonus;
    const boost =
      gameState === "playing" && dodgeTimer > 0
        ? 1.55
        : 1;

    player.velocity.x +=
      (moveX * speed * boost - player.velocity.x) *
      Math.min(1, (moving ? 12 : 8) * dt);
    player.velocity.z +=
      (moveZ * speed * boost - player.velocity.z) *
      Math.min(1, (moving ? 12 : 8) * dt);

    player.position.x += player.velocity.x * dt;
    player.position.z += player.velocity.z * dt;

    const radius = Math.hypot(
      player.position.x,
      player.position.z
    );
    const limit =
      gameState === "hub"
        ? ROOM_RADIUS - 2
        : ROOM_RADIUS - 1.5;

    if (radius > limit) {
      const factor = limit / radius;
      player.position.x *= factor;
      player.position.z *= factor;
      player.velocity.multiplyScalar(0.4);
    }

    const horizontalSpeed =
      Math.hypot(
        player.velocity.x,
        player.velocity.z
      );

    const distanceSinceStep = Math.hypot(
      player.position.x - lastFootstepPosition.x,
      player.position.z - lastFootstepPosition.z
    );
    lastFootstepPosition.copy(player.position);
    if (horizontalSpeed > 0.8) {
      footstepDistance += distanceSinceStep;
      if (footstepDistance >= (blocking ? 1.8 : 1.55)) {
        footstepDistance = 0;
        playNoise(0.075, 0.055, 210);
      }
    } else {
      footstepDistance = 0;
    }

    const stepRate = 8 + horizontalSpeed * 1.2;
    const bob =
      horizontalSpeed > 0.2
        ? Math.sin(elapsed * stepRate) *
          Math.min(0.045, horizontalSpeed * 0.01)
        : 0;
    const sway =
      horizontalSpeed > 0.2
        ? Math.sin(elapsed * stepRate * 0.5) *
          Math.min(0.012, horizontalSpeed * 0.0025)
        : 0;

    cameraShake =
      Math.max(0, cameraShake - dt * 0.8);

    const shakeX =
      cameraShake
        ? (Math.random() - 0.5) * cameraShake
        : 0;
    const shakeY =
      cameraShake
        ? (Math.random() - 0.5) * cameraShake
        : 0;

    camera.position.set(
      player.position.x + sway + shakeX,
      1.65 + bob + shakeY,
      player.position.z
    );
    camera.rotation.set(
      pitch,
      yaw,
      moving ? Math.sin(elapsed * stepRate * 0.5) * 0.003 : 0,
      "YXZ"
    );

    updateCombatTimers(dt);

    if (swingDuration > 0) {
      swingTime =
        Math.min(swingDuration, swingTime + dt);
      const progress =
        swingTime / swingDuration;
      const strikeFraction = swingHeavy ? 0.3 : 0.22;
      const slash = Math.max(
        0,
        progress < strikeFraction
          ? progress / strikeFraction
          : 1 - (progress - strikeFraction) / (1 - strikeFraction)
      );
      const swingPower = swingHeavy ? 1.3 : 1;

      viewSword.position.set(
        swordRestPosition.x - slash * 0.18 * swingPower,
        swordRestPosition.y + slash * 0.16 * swingPower,
        swordRestPosition.z + slash * 0.08 * swingPower
      );

      viewSword.rotation.set(
        -0.12 - slash * (swingHeavy ? 0.62 : 0.42),
        0.12 + slash * (swingHeavy ? 0.3 : 0.22),
        -0.38 + slash * (swingHeavy ? 2.1 : 1.65)
      );

      if (swingTime >= swingDuration) {
        swingDuration = 0;
        swingTime = 0;
      }
    } else {
      viewSword.position.copy(swordRestPosition);
      viewSword.rotation.set(-0.12, 0.12, -0.38);
    }
  }

  function updateEnemies(dt) {
    if (gameState !== "playing") return;

    for (const enemy of enemies) {
      if (!enemy.alive) continue;

      enemy.attackAnimation = Math.max(0, enemy.attackAnimation - dt * 3.2);
      enemy.magicPoseTimer = Math.max(0, enemy.magicPoseTimer - dt);
      const dx =
        player.position.x - enemy.mesh.position.x;
      const dz =
        player.position.z - enemy.mesh.position.z;
      const distance =
        Math.max(0.001, Math.hypot(dx, dz));

      enemy.mesh.rotation.y =
        Math.atan2(-dx, -dz);
      enemy.attack -= dt;

      if (enemy.boss) {
        if (enemy.magicComboRemaining > 0) {
          enemy.magicComboTimer -= dt;
          if (enemy.magicComboTimer <= 0) {
            const spread = (enemy.magicShotIndex - 1) * 0.18;
            fireBossMagic(enemy, spread);
            enemy.magicShotIndex++;
            enemy.magicComboRemaining--;
            enemy.magicComboTimer = 0.22;
          }
        } else {
          enemy.magicTimer -= dt;
          if (enemy.magicTimer <= 0) {
            enemy.magicComboRemaining = 3;
            enemy.magicComboTimer = 0;
            enemy.magicShotIndex = 0;
            enemy.magicTimer = Math.max(3, 5.5 - floorNumber * 0.08);
            enemy.magicPoseTimer = 1.2;
            showNotice(`${enemy.name} casts a triple magic volley!`, 1.2);
          }
        }
      }

      const desired =
        enemy.boss ? 2.1 : 1.35;
      enemy.moving = distance > (enemy.boss ? 2.7 : 1.8);
      if (enemy.moving) {
        const amount =
          Math.min(
            enemy.speed * dt,
            distance - desired
          );

        enemy.mesh.position.x += dx / distance * amount;
        enemy.mesh.position.z += dz / distance * amount;
      } else if (
        enemy.attack <= 0 &&
        enemy.windup <= 0
      ) {
        enemy.windup =
          enemy.boss ? 0.55 : 0.35;
        enemy.windupDuration = enemy.windup;
        enemy.attack =
          enemy.boss ? 1.55 : 1.45;

        playTone(
          enemy.boss ? 150 : 220,
          enemy.boss ? 75 : 125,
          enemy.boss ? 0.32 : 0.2,
          "triangle",
          enemy.boss ? 0.035 : 0.018
        );
        showNotice(
          enemy.boss
            ? "Boss is winding up!"
            : "Enemy attacks!",
          0.35
        );
      }

      if (enemy.windup > 0) {
        enemy.windup -= dt;
        const windupProgress =
          1 - Math.max(0, enemy.windup) / enemy.windupDuration;
        enemy.mesh.rotation.x =
          -Math.sin(windupProgress * Math.PI) * 0.16;

        if (enemy.windup <= 0) {
          enemy.attackAnimation = 1;
          const lunge = enemy.boss ? 0.48 : 0.24;
          enemy.mesh.position.x += dx / distance * lunge;
          enemy.mesh.position.z += dz / distance * lunge;
          if (distance - lunge < (enemy.boss ? 3 : 2)) {
            hurtPlayer(enemy.damage);
          }
        }
      } else {
        enemy.mesh.rotation.x = 0;
        enemy.mesh.position.y =
          Math.sin(elapsed * 2.2 + enemy.phase) * 0.018;
      }

      for (const other of enemies) {
        if (other === enemy || !other.alive) continue;
        const separationX =
          enemy.mesh.position.x - other.mesh.position.x;
        const separationZ =
          enemy.mesh.position.z - other.mesh.position.z;
        const separationDistance =
          Math.hypot(separationX, separationZ);
        const minimumDistance =
          enemy.boss || other.boss ? 1.8 : 0.9;

        if (
          separationDistance > 0.001 &&
          separationDistance < minimumDistance
        ) {
          const push =
            (minimumDistance - separationDistance) *
            Math.min(1, dt * 5) *
            0.5;
          enemy.mesh.position.x +=
            separationX / separationDistance * push;
          enemy.mesh.position.z +=
            separationZ / separationDistance * push;
        }
      }

      if (enemy.hitFlash > 0) {
        enemy.hitFlash -= dt;
        enemy.mesh.scale.setScalar(
          enemy.boss ? 1.27 : 1.02
        );
      } else {
        enemy.mesh.scale.setScalar(
          enemy.boss ? 1.25 : 1
        );
      }

      animateEnemyModel(enemy);
    }
  }

  function update(dt) {
    elapsed += dt;
    updateEnemyDeathAnimations(dt);

    if (audioContext && gameState !== lastAudioGameState) {
      const ambienceLevel =
        gameState === "playing" ? 0.009 : gameState === "hub" ? 0.006 : 0.003;
      ambienceGain.gain.setTargetAtTime(
        ambienceLevel,
        audioContext.currentTime,
        0.45
      );
      lastAudioGameState = gameState;
    }

    for (const torch of torchLights) {
      const flicker =
        1 +
        Math.sin(elapsed * 17 + torch.phase) * 0.06 +
        Math.sin(elapsed * 31 + torch.phase * 1.7) * 0.035;
      torch.light.intensity = torch.baseIntensity * flicker;
      if (torch.flame) {
        torch.flame.scale.y = 0.9 + flicker * 0.1;
        torch.flame.rotation.y += dt * 0.6;
      }
    }

    if (gameState === "cleared") {
      floorAdvanceTimer = Math.max(0, floorAdvanceTimer - dt);
      if (floorAdvanceTimer === 0) {
        spawnFloor(true);
      }
    }

    if (
      gameState === "playing" ||
      gameState === "hub" ||
      gameState === "cleared"
    ) {
      updatePlayer(dt);
      saveTimer += dt;
      if (saveTimer >= 5) {
        saveTimer = 0;
        saveGame();
      }
    }

    if (gameState === "playing") {
      health =
        Math.min(
          maxHealth,
          health + 0.2 * dt
        );
      mana =
        Math.min(
          maxMana,
          mana + 4 * dt
        );

      updateEnemies(dt);
      updateSwordWaves(dt);
      updateProjectiles(dt);
      updateBossProjectiles(dt);
      updatePickups(dt);
      updateHud();
    }

    updateEffects(dt);

    if (noticeTimer > 0) {
      noticeTimer -= dt;
      if (noticeTimer <= 0) {
        notice.style.display = "none";
      }
    }
  }

  // ---------- Start and pause ----------

  function startRun() {
    clearCombatObjects();
    comboTimer = 0;
    comboCinematic = null;
    playerAvatar.root.visible = false;
    viewSword.visible = true;
    saveTimer = 0;

    floorNumber = 1;
    highestFloorUnlocked = 1;
    floorAdvanceTimer = 0;
    level = 1;
    xp = 0;
    xpNeeded = 100;
    health = maxHealth = 100;
    mana = maxMana = 100;
    gold = 75;
    kills = 0;

    player.damageBonus = 0;
    player.speedBonus = 0;
    player.manaDiscount = 0;
    player.magicRadius = 0;
    player.armorReduction = 0;
    player.weaponLevel = 0;
    player.magicDamageBonus = 0;

    bladeMat.color.setHex(0xd8dde3);
    bladeMat.emissive.setHex(0x000000);

    hud.style.display = "block";
    hint.style.display = "block";
    enterHub();
  }

  function continueRun() {
    const saved = readSavedGame();
    if (!saved) {
      showMenu(
        "FIGHTER",
        "No saved campaign could be loaded. Start a new campaign.",
        "Start campaign",
        startRun,
        true
      );
      return;
    }

    restoreSavedGame(saved);
    hud.style.display = "block";
    hint.style.display = "block";
    enterHub();
  }

  function pauseGame() {
    if (comboCinematic) return;
    if (gameState !== "playing" && gameState !== "cleared") return;
    pausedGameState = gameState;
    gameState = "paused";

    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    showMenu(
      "Mission paused",
      "Suspend combat and resume when ready.",
      "Resume",
      () => {
        gameState = pausedGameState;
        overlay.style.display = "none";
        lastTime = performance.now();
        lockMouse();
      }
    );
  }

  function lockMouse() {
    if (renderer.domElement.requestPointerLock) {
      renderer.domElement.requestPointerLock();
    } else {
      showNotice(
        "Mouse lock is unavailable in this browser.",
        2
      );
    }
  }

  pauseButton.addEventListener("click", pauseGame);
  window.addEventListener("pointerdown", ensureAudio);
  window.addEventListener("keydown", ensureAudio, true);

  window.addEventListener("pagehide", () => {
    if (gameState !== "menu") {
      saveGame();
    }
  });

  window.addEventListener("keydown", event => {
    if (waitingForBind) {
      event.preventDefault();

      const conflict = Object.keys(bindings).some(
        action =>
          action !== waitingForBind &&
          bindings[action] === event.code
      );

      if (conflict) {
        showNotice("That key is already assigned.", 1);
        return;
      }

      bindings[waitingForBind] = event.code;
      waitingForBind = null;
      updateHint();
      showSettings();
      return;
    }

    if (event.code === "Space") event.preventDefault();
    keysDown[event.code] = true;

    if (
      gameState === "hub" &&
      overlay.style.display === "none" &&
      event.code === bindings.interact &&
      !event.repeat
    ) {
      enterDungeon();
      return;
    }

    if (
      gameState === "hub" &&
      overlay.style.display === "none" &&
      event.code === bindings.shop &&
      !event.repeat
    ) {
      openHubShop();
      return;
    }

    if (event.code === bindings.pause && !event.repeat) {
      if (gameState === "playing" || gameState === "cleared") {
        pauseGame();
      } else if (gameState === "paused") {
        gameState = pausedGameState;
        overlay.style.display = "none";
        lastTime = performance.now();
        lockMouse();
      }
    }

    if (!event.repeat && gameState === "playing") {
      const formIndex = BREATH_ACTIONS.findIndex(
        action => event.code === bindings[action]
      );
      if (formIndex >= 0) {
        event.preventDefault();
        activateBreathForm(formIndex);
        return;
      }
    }

    if (event.repeat || gameState !== "playing") return;

    if (event.code === bindings.light) performCombatAction("light");
    if (event.code === bindings.heavy) performCombatAction("heavy");
    if (event.code === bindings.magic) performCombatAction("magic");
    if (event.code === bindings.dodge) dodge();
  });

  window.addEventListener("keyup", event => {
    keysDown[event.code] = false;
  });

  // ---------- Main loop ----------

  function animate(now) {
    requestAnimationFrame(animate);

    if (!fpsUpdateTime) fpsUpdateTime = now;
    fpsFrameCount++;
    const fpsElapsed = now - fpsUpdateTime;
    if (fpsElapsed >= 500) {
      if (fpsElapsed <= 1500) {
        fpsCounter.textContent =
          `FPS: ${Math.round(fpsFrameCount * 1000 / fpsElapsed)}`;
      }
      fpsFrameCount = 0;
      fpsUpdateTime = now;
    }

    const dt =
      lastTime
        ? Math.min((now - lastTime) / 1000, 0.04)
        : 0.016;
    lastTime = now;

    if (gameState !== "playing" && gameState !== "hub") {
      camera.position.set(player.position.x, 1.65, player.position.z);
      camera.rotation.set(pitch, yaw, 0, "YXZ");
    }

    update(dt);
    renderer.render(scene, camera);
  }

  // ---------- Startup ----------

  window.addEventListener("resize", () => {
    camera.aspect =
      window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );
  });

  document.title = "FIGHTER";
  updateHint();
  buildHub();
  camera.position.set(0, 1.65, 5);
  showStartMenu();

  animate(performance.now());
})();