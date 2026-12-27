/* =========================================================
   پس‌زمینه‌ی سه‌بعدی سیاه‌وسفید تایمر کنکور
   - چند حجم هندسی تک‌رنگ که آروم پشت صفحه شناورن
   - بردن موس روی هر حجم: سریع‌تر می‌چرخه و پررنگ‌تر می‌شه
   - کلیک روی حجم: یک پاپ + چرخش اضافه + مربع‌های مشکی کلاسیک
   - سبک: تعداد کم آبجکت، بدون سایه، DPR محدود، توقف وقتی تب مخفیه
   ========================================================= */

import * as THREE from './vendor/three.module.min.js';

const DEG = Math.PI / 180;

/* جای اشیا در دو حالت: دسکتاپ عریض و موبایل/تبلت عمودی */
const LAYOUTS = {
  wide: {
    items: {
      ico:    { pos: [-6.05, 2.15, -1.1],  scale: 0.92, rot: [0.35, -0.4, 0.15] },
      knot:   { pos: [6.05, 2.05, -1.2],   scale: 0.8,  rot: [0.25, 0.2, -0.35] },
      torus:  { pos: [-6.35, 0.15, -2.0],  scale: 0.55, rot: [0.75, -0.3, 0.2] },
      dodeca: { pos: [6.35, 0.1, -2.0],    scale: 0.58, rot: [0.2, 0.4, 0.3] },
      cube:   { pos: [-6.0, -1.85, -0.9],  scale: 0.92, rot: [0.42, -0.55, 0.18] },
      octa:   { pos: [6.0, -1.8, -0.95],   scale: 0.95, rot: [0.2, 0.35, 0.25] },
    },
  },
  tall: {
    items: {
      ico:  { pos: [-2.18, 3.65, -1.0],  scale: 0.62, rot: [0.35, -0.4, 0.15] },
      knot: { pos: [2.2, 3.6, -1.0],     scale: 0.52, rot: [0.25, 0.2, -0.35] },
      cube: { pos: [-2.2, -3.85, -0.95], scale: 0.56, rot: [0.42, -0.55, 0.18] },
      octa: { pos: [2.2, -3.8, -0.95],   scale: 0.58, rot: [0.2, 0.35, 0.25] },
    },
  },
};

/* حرکت و چرخش هر شیء */
const MOTION = {
  ico:    { ampY: 0.2,  ampX: 0.06, speed: 0.7,  phase: 0.4, spin: [-0.16, 0.24, 0.1] },
  knot:   { ampY: 0.22, ampX: 0.06, speed: 0.8,  phase: 1.6, spin: [0.12, -0.2, 0.14] },
  torus:  { ampY: 0.2,  ampX: 0.05, speed: 0.62, phase: 2.3, spin: [0.2, 0.22, -0.08] },
  dodeca: { ampY: 0.22, ampX: 0.05, speed: 0.74, phase: 3.1, spin: [-0.14, 0.2, 0.12] },
  cube:   { ampY: 0.18, ampX: 0.05, speed: 0.66, phase: 4.0, spin: [0.14, 0.2, -0.1] },
  octa:   { ampY: 0.2,  ampX: 0.06, speed: 0.86, phase: 5.1, spin: [-0.18, 0.22, 0.1] },
};

const HIT_RADIUS = {
  ico: 0.94,
  knot: 1.06,
  torus: 0.86,
  dodeca: 0.74,
  cube: 0.98,
  octa: 0.92,
};

/* ---------- ساخت متریال‌ها و اشیا ---------- */

function solidMaterial(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.3,
    metalness: 0.1,
    flatShading: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    ...extra,
  });
}

function wireMaterial(opacity) {
  return new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity,
    depthWrite: false,
  });
}

function wireMesh(geometry, mat) {
  return new THREE.LineSegments(new THREE.WireframeGeometry(geometry), mat);
}

function buildObjects() {
  const groups = {};

  /* ۱) بیست‌وجهی: هسته‌ی مشکی + قفس سیمی سفید */
  {
    const g = new THREE.Group();
    const fades = [];
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), solidMaterial(0x0c0c0c, { roughness: 0.34, metalness: 0.35 })));
    const mat = wireMaterial(0.78);
    fades.push({ mat, base: 0.78 });
    g.add(wireMesh(new THREE.IcosahedronGeometry(0.84, 0), mat));
    groups.ico = { group: g, fades };
  }

  /* ۲) گره‌ی تورسی سیمی */
  {
    const g = new THREE.Group();
    const fades = [];
    const mat = wireMaterial(0.62);
    fades.push({ mat, base: 0.62 });
    g.add(wireMesh(new THREE.TorusKnotGeometry(0.62, 0.2, 44, 7, 2, 3), mat));
    groups.knot = { group: g, fades };
  }

  /* ۳) حلقه‌ی سیمی کوچک */
  {
    const g = new THREE.Group();
    const fades = [];
    const mat = wireMaterial(0.5);
    fades.push({ mat, base: 0.5 });
    g.add(wireMesh(new THREE.TorusGeometry(0.6, 0.19, 7, 20), mat));
    groups.torus = { group: g, fades };
  }

  /* ۴) دوازده‌وجهی سیمی */
  {
    const g = new THREE.Group();
    const fades = [];
    const mat = wireMaterial(0.56);
    fades.push({ mat, base: 0.56 });
    g.add(wireMesh(new THREE.DodecahedronGeometry(0.62, 0), mat));
    groups.dodeca = { group: g, fades };
  }

  /* ۵) مکعب مشکی براق با لبه‌های سفید */
  {
    const g = new THREE.Group();
    const fades = [];
    const boxGeo = new THREE.BoxGeometry(1.12, 1.12, 1.12);
    g.add(new THREE.Mesh(boxGeo, solidMaterial(0x0b0b0b, { roughness: 0.28, metalness: 0.45 })));
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
    fades.push({ mat: edgeMat, base: 0.88 });
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), edgeMat));
    groups.cube = { group: g, fades };
  }

  /* ۶) هشت‌وجهی سفید با لبه‌های مشکی */
  {
    const g = new THREE.Group();
    const geo = new THREE.OctahedronGeometry(0.82, 0);
    g.add(new THREE.Mesh(geo, solidMaterial(0xf2f2f2, { roughness: 0.28, metalness: 0.06 })));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x060606 })));
    groups.octa = { group: g, fades: [] };
  }

  return groups;
}

function createStars(world) {
  const count = 90;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [0xffffff, 0xd6d6d6, 0x9a9a9a].map((hex) => new THREE.Color(hex));

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 24;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 15;
    positions[i * 3 + 2] = -8 + Math.random() * 8.5;
    const color = palette[i % palette.length];
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.06,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );

  world.add(points);
  return points;
}

/* ---------- راه‌اندازی ---------- */

export function initBackground(canvas, options = {}) {
  const onActivate = typeof options.onActivate === 'function' ? options.onActivate : null;
  const root = document.documentElement;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    return false;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 90);
  camera.position.set(0, 0, 11);

  // نورهای تک‌رنگ برای حجم‌دادن به اجسام مشکی/سفید
  scene.add(new THREE.HemisphereLight(0xffffff, 0x181818, 1.25));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.7);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xcfcfcf, 1.15);
  fillLight.position.set(-6, -2, 5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 1.4);
  rimLight.position.set(0, 3, -6);
  scene.add(rimLight);

  const world = new THREE.Group();
  scene.add(world);

  const stars = createStars(world);

  const built = buildObjects();
  const hitGeometry = new THREE.SphereGeometry(1, 8, 6);
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const hitTargets = [];
  const activeHitTargets = [];
  const objects = [];

  for (const [name, data] of Object.entries(built)) {
    const group = data.group;
    group.name = name;
    group.visible = false;
    world.add(group);

    const hit = new THREE.Mesh(hitGeometry, hitMaterial);
    hit.scale.setScalar(HIT_RADIUS[name] || 1);
    group.add(hit);

    const entry = {
      name,
      group,
      hit,
      fades: data.fades,
      motion: MOTION[name],
      base: new THREE.Vector3(),
      baseRot: new THREE.Euler(),
      scale: 1,
      angle: new THREE.Vector3(),
      hover: 0,
      spinBoost: 0,
      spinKick: 0,
      pop: 0,
    };

    hit.userData.entry = entry;
    hitTargets.push(hit);
    objects.push(entry);
  }

  const state = {
    mode: null,
    elapsed: 0,
    running: false,
    rafId: 0,
    lastTime: 0,
  };

  const pointer = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    ndcX: 0,
    ndcY: 0,
    inside: false,
    overUI: false,
    type: 'mouse',
  };

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const network = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  let motionAllowed = !reduceQuery.matches && !(network && network.saveData);
  let pageVisible = !document.hidden;
  let hovered = null;

  /* ---------- چیدمان ---------- */

  function applyLayout() {
    const layout = LAYOUTS[state.mode] || LAYOUTS.wide;
    activeHitTargets.length = 0;
    for (const entry of objects) {
      const item = layout.items[entry.name];
      if (!item) {
        entry.group.visible = false;
        continue;
      }
      entry.group.visible = true;
      activeHitTargets.push(entry.hit);
      entry.base.set(item.pos[0], item.pos[1], item.pos[2]);
      entry.baseRot.set(item.rot[0], item.rot[1], item.rot[2]);
      entry.scale = item.scale;
      entry.group.position.copy(entry.base);
      entry.group.scale.setScalar(item.scale);
      entry.group.rotation.copy(entry.baseRot);
    }
  }

  /* ---------- ری‌کست و هاور ---------- */

  function updateHover() {
    let hitEntry = null;

    if (motionAllowed && pointer.inside && !pointer.overUI) {
      ndc.set(pointer.ndcX, pointer.ndcY);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(activeHitTargets, false);
      if (hits.length > 0) {
        hitEntry = hits[0].object.userData.entry;
      }
    }

    hovered = hitEntry;
    root.classList.toggle(
      'has-object-hover',
      Boolean(hovered) && (pointer.type === 'mouse' || pointer.type === 'pen')
    );
  }

  /* ---------- حلقه‌ی انیمیشن ---------- */

  function updateScene(dt) {
    state.elapsed += dt;
    const t = state.elapsed;

    // پارالاکس نرم با حرکت موس
    const ease = Math.min(1, dt * 3.2);
    pointer.x += (pointer.targetX - pointer.x) * ease;
    pointer.y += (pointer.targetY - pointer.y) * ease;
    world.rotation.y = pointer.x * 0.055;
    world.rotation.x = -pointer.y * 0.035;

    for (const entry of objects) {
      if (!entry.group.visible) continue;
      const { group, base, baseRot, motion } = entry;

      const isHovered = hovered === entry;
      // چرخش اضافه‌ی هاور و کلیک
      entry.spinBoost += ((isHovered ? 1 : 0) - entry.spinBoost) * Math.min(1, dt * (isHovered ? 7.5 : 2.4));
      if (entry.spinKick > 0.001) entry.spinKick *= Math.exp(-dt * 1.7);
      else entry.spinKick = 0;

      if (entry.pop > 0.001) {
        entry.pop *= Math.exp(-dt * 5.5);
      } else {
        entry.pop = 0;
      }

      const spinFactor = 1 + entry.spinBoost * 4.6 + entry.spinKick;

      // چرخش تجمعی (با تغییر ضریب چرخش، پرش نداریم)
      entry.angle.x += motion.spin[0] * spinFactor * dt;
      entry.angle.y += motion.spin[1] * spinFactor * dt;
      entry.angle.z += motion.spin[2] * spinFactor * dt;

      group.rotation.x = baseRot.x + entry.angle.x;
      group.rotation.y = baseRot.y + entry.angle.y;
      group.rotation.z = baseRot.z + entry.angle.z;

      // شناور بودن آروم
      group.position.x = base.x + Math.sin(t * motion.speed * 0.55 + motion.phase * 1.7) * motion.ampX;
      group.position.y = base.y + Math.sin(t * motion.speed + motion.phase) * motion.ampY;

      // بزرگ‌نمایی نرم هنگام هاور + پاپ هنگام کلیک
      const hoverScale = 1 + entry.hover * 0.055 + entry.pop * 0.14;
      group.scale.setScalar(entry.scale * hoverScale);
      entry.hover += ((isHovered ? 1 : 0) - entry.hover) * Math.min(1, dt * 9);

      // پررنگ‌تر شدن خطوط سیمی هنگام هاور
      for (const fade of entry.fades) {
        fade.mat.opacity = Math.min(1, fade.base + (1 - fade.base) * 0.85 * entry.hover);
      }
    }

    // ستاره‌های پس‌زمینه
    stars.rotation.y = t * 0.015;
    stars.rotation.x = Math.sin(t * 0.1) * 0.04;
    stars.material.opacity = 0.48 + Math.sin(t * 1.1) * 0.08;
  }

  function resetPose() {
    pointer.x = pointer.y = pointer.targetX = pointer.targetY = 0;
    pointer.inside = false;
    hovered = null;
    root.classList.remove('has-object-hover');
    world.rotation.set(0, 0, 0);
    stars.rotation.set(0, 0, 0);
    stars.material.opacity = 0.52;

    for (const entry of objects) {
      entry.angle.set(0, 0, 0);
      entry.hover = 0;
      entry.spinBoost = 0;
      entry.spinKick = 0;
      entry.pop = 0;
      entry.group.position.copy(entry.base);
      entry.group.rotation.copy(entry.baseRot);
      entry.group.scale.setScalar(entry.scale);
      for (const fade of entry.fades) fade.mat.opacity = fade.base;
    }
  }

  function renderOnce() {
    renderer.render(scene, camera);
  }

  function frame(now) {
    if (!state.running) return;
    const dt = Math.min(0.05, Math.max(0, (now - state.lastTime) / 1000));
    state.lastTime = now;
    updateHover();
    updateScene(dt);
    renderOnce();
    state.rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (!motionAllowed || state.running || !pageVisible) return;
    state.running = true;
    state.lastTime = performance.now();
    state.rafId = requestAnimationFrame(frame);
  }

  function stop() {
    state.running = false;
    cancelAnimationFrame(state.rafId);
  }

  function resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const aspect = width / height;
    const nextMode = width < 820 || aspect < 1.05 ? 'tall' : 'wide';

    if (nextMode !== state.mode) {
      state.mode = nextMode;
      applyLayout();
    }

    // سقف pixel ratio برای حفظ پرفورمنس
    const dpr = Math.min(window.devicePixelRatio || 1, nextMode === 'tall' ? 1.3 : 1.6);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);

    camera.aspect = aspect;
    const tanHalfFov = Math.tan((camera.fov * DEG) / 2);
    if (nextMode === 'wide') {
      camera.position.z = THREE.MathUtils.clamp(6.8 / (tanHalfFov * aspect), 8.8, 13.2);
    } else {
      camera.position.z = Math.max(2.8 / (tanHalfFov * aspect), 5.05 / tanHalfFov);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    if (!state.running) resetPose();
    scene.updateMatrixWorld(true);
    renderOnce();
    updateHover();
  }

  /* ---------- رویدادها ---------- */

  let resizeQueued = false;
  window.addEventListener(
    'resize',
    () => {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(() => {
        resizeQueued = false;
        resize();
      });
    },
    { passive: true }
  );

  function setPointerFromEvent(event) {
    pointer.type = event.pointerType || 'mouse';
    pointer.ndcX = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointer.ndcY = -(event.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    pointer.targetX = pointer.ndcX;
    pointer.targetY = -pointer.ndcY;
    const target = event.target;
    pointer.overUI = target instanceof Element && Boolean(target.closest('a, button, input, textarea, select, label'));
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      if (!motionAllowed) return;
      if (event.pointerType === 'touch') {
        pointer.inside = false;
        updateHover();
        return;
      }
      setPointerFromEvent(event);
      pointer.inside = true;
      updateHover();
    },
    { passive: true }
  );

  function releasePointer() {
    pointer.inside = false;
    pointer.overUI = false;
    updateHover();
  }

  window.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) releasePointer();
  });
  window.addEventListener('blur', releasePointer);

  window.addEventListener(
    'pointerdown',
    (event) => {
      if (!motionAllowed) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const target = event.target;
      if (target instanceof Element && target.closest('a, button, input, textarea, select, label')) return;

      setPointerFromEvent(event);
      ndc.set(pointer.ndcX, pointer.ndcY);
      scene.updateMatrixWorld(true);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(activeHitTargets, false);
      if (hits.length === 0) return;

      const entry = hits[0].object.userData.entry;
      entry.pop = 1;
      entry.spinKick = Math.min(3.8, entry.spinKick + 2.7);
      if (onActivate) onActivate(event.clientX, event.clientY, entry.name);
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
    if (!pageVisible) {
      stop();
    } else if (motionAllowed) {
      start();
    } else {
      resetPose();
      renderOnce();
    }
  });

  const handleMotionChange = (event) => {
    motionAllowed = !event.matches && !(network && network.saveData);
    if (motionAllowed) {
      start();
    } else {
      stop();
      resetPose();
      scene.updateMatrixWorld(true);
      renderOnce();
    }
  };

  if (typeof reduceQuery.addEventListener === 'function') {
    reduceQuery.addEventListener('change', handleMotionChange);
  } else if (typeof reduceQuery.addListener === 'function') {
    reduceQuery.addListener(handleMotionChange);
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stop();
    root.classList.remove('has-object-hover');
    root.classList.remove('scene-ready');
  });

  // شروع
  resize();
  root.classList.add('scene-ready');

  if (motionAllowed) {
    start();
  } else {
    resetPose();
    renderOnce();
  }

  return true;
}
