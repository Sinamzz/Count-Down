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

/* ---------- ثابت‌های فیزیک ---------- */

const MASS = { ico: 1.15, knot: 0.85, torus: 0.95, dodeca: 0.75, cube: 1.65, octa: 1.1 };
const COLLISION_RADIUS = { ico: 0.86, knot: 0.96, torus: 0.82, dodeca: 0.7, cube: 0.84, octa: 0.84 };
const WALL_MARGIN = 0.26;
const WALL_RESTITUTION = 0.8;
const BODY_RESTITUTION = 0.86;
const AIR_DRAG = 0.36; // 1/s
const ANGULAR_DRAG = 0.9; // 1/s
const THROW_BOOST = 1.5; // ضریب پرتاب برای اینکه حس تند و بازیگوش بده
const MAX_THROW_SPEED = 22; // world units / sec
const MAX_ANGULAR_SPEED = 8; // rad / sec
const CLICK_MOVE_LIMIT = 6; // px
const CLICK_TIME_LIMIT = 550; // ms

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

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
      pos: new THREE.Vector3(),
      angle: new THREE.Vector3(),
      vel: new THREE.Vector2(),
      angVel: new THREE.Vector3(),
      grabOffset: new THREE.Vector2(),
      scale: 1,
      radius: 0.5,
      mass: MASS[name] || 1,
      hover: 0,
      spinBoost: 0,
      spinKick: 0,
      pop: 0,
      dynamic: false,
      dragging: false,
      wasDynamic: false,
      restTimer: 0,
    };

    hit.userData.entry = entry;
    activeHitTargets.push(hit);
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
    ndcX: 0,
    ndcY: 0,
    inside: false,
    overUI: false,
    type: 'mouse',
  };

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const dragWorld = new THREE.Vector2();
  const dragTargetWorld = new THREE.Vector2();

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const network = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  let motionAllowed = !reduceQuery.matches && !(network && network.saveData);
  let pageVisible = !document.hidden;
  let hovered = null;
  let drag = null;

  /* ---------- هندسه‌ی صفحه و کمکی‌های فیزیک ---------- */

  function cameraBoundsAt(z, radius) {
    const tanHalf = Math.tan((camera.fov * DEG) / 2);
    const halfH = tanHalf * Math.max(0.5, camera.position.z - z);
    const halfW = halfH * camera.aspect;
    return {
      minX: -halfW + radius + WALL_MARGIN,
      maxX: halfW - radius - WALL_MARGIN,
      minY: -halfH + radius + WALL_MARGIN,
      maxY: halfH - radius - WALL_MARGIN,
    };
  }

  function pointerToWorld(ndcX, ndcY, z, target) {
    const tanHalf = Math.tan((camera.fov * DEG) / 2);
    const halfH = tanHalf * Math.max(0.5, camera.position.z - z);
    const halfW = halfH * camera.aspect;
    target.set(ndcX * halfW, ndcY * halfH);
    return target;
  }

  function clampAngVel(entry) {
    if (entry.angVel.lengthSq() > MAX_ANGULAR_SPEED * MAX_ANGULAR_SPEED) {
      entry.angVel.setLength(MAX_ANGULAR_SPEED);
    }
  }

  function clampDynamicInside(entry) {
    const b = cameraBoundsAt(entry.base.z, entry.radius);
    if (entry.pos.x < b.minX) {
      entry.pos.x = b.minX;
      if (entry.vel.x < 0) entry.vel.x = 0;
    } else if (entry.pos.x > b.maxX) {
      entry.pos.x = b.maxX;
      if (entry.vel.x > 0) entry.vel.x = 0;
    }
    if (entry.pos.y < b.minY) {
      entry.pos.y = b.minY;
      if (entry.vel.y < 0) entry.vel.y = 0;
    } else if (entry.pos.y > b.maxY) {
      entry.pos.y = b.maxY;
      if (entry.vel.y > 0) entry.vel.y = 0;
    }
  }

  /* ---------- چیدمان ---------- */

  function applyLayout() {
    cancelDrag();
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
      entry.radius = (COLLISION_RADIUS[entry.name] || 0.8) * item.scale;
      entry.pos.copy(entry.base);
      entry.vel.set(0, 0);
      entry.angVel.set(0, 0, 0);
      entry.angle.set(0, 0, 0);
      entry.dynamic = false;
      entry.dragging = false;
      entry.restTimer = 0;
      entry.grabOffset.set(0, 0);
      entry.group.position.copy(entry.base);
      entry.group.scale.setScalar(item.scale);
      entry.group.rotation.copy(entry.baseRot);
    }
  }

  /* ---------- ری‌کست و هاور ---------- */

  function updateHover() {
    if (drag) {
      hovered = drag.entry;
      root.classList.remove('has-object-hover');
      return;
    }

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

  /* ---------- درگ، پرتاب و برخورد ---------- */

  function startDrag(entry, event) {
    const now = performance.now();
    pointerToWorld(pointer.ndcX, pointer.ndcY, entry.base.z, dragWorld);

    entry.wasDynamic = entry.dynamic;
    entry.pos.copy(entry.group.position);
    entry.vel.set(0, 0);
    entry.dynamic = true;
    entry.dragging = true;
    entry.restTimer = 0;
    entry.grabOffset.set(entry.pos.x - dragWorld.x, entry.pos.y - dragWorld.y);
    entry.pop = Math.max(entry.pop, 0.32);

    const captureTarget = event.target instanceof Element ? event.target : null;

    drag = {
      entry,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: now,
      moved: 0,
      samples: [{ x: dragWorld.x, y: dragWorld.y, t: now }],
      captureTarget,
    };

    if (captureTarget && typeof captureTarget.setPointerCapture === 'function') {
      try {
        captureTarget.setPointerCapture(event.pointerId);
      } catch (error) {
        // pointer capture اختیاریه
      }
    }

    hovered = entry;
    root.classList.remove('has-object-hover');
    root.classList.add('is-dragging-object');
  }

  function updateDragPointer(event) {
    if (!drag) return;
    setPointerFromEvent(event);
    pointerToWorld(pointer.ndcX, pointer.ndcY, drag.entry.base.z, dragWorld);
    const now = performance.now();

    drag.samples.push({ x: dragWorld.x, y: dragWorld.y, t: now });
    while (drag.samples.length > 2 && now - drag.samples[0].t > 180) {
      drag.samples.shift();
    }

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
  }

  function getThrowVelocity() {
    if (!drag) return { x: 0, y: 0 };
    const samples = drag.samples;
    const last = samples[samples.length - 1];
    const now = performance.now();

    // اگه کاربر چند لحظه ثابت نگه داشته و بعد رها کرده، سرعت پرتاب صفر می‌شه
    if (now - last.t > 160) return { x: 0, y: 0 };

    const recent = samples.filter((sample) => last.t - sample.t <= 140);
    if (recent.length < 2) return { x: 0, y: 0 };

    const first = recent[0];
    const dt = (last.t - first.t) / 1000;
    if (dt < 0.012) return { x: 0, y: 0 };

    let vx = ((last.x - first.x) / dt) * THROW_BOOST;
    let vy = ((last.y - first.y) / dt) * THROW_BOOST;
    const speed = Math.hypot(vx, vy);
    if (speed < 0.25) return { x: 0, y: 0 };

    if (speed > MAX_THROW_SPEED) {
      const k = MAX_THROW_SPEED / speed;
      vx *= k;
      vy *= k;
    }
    return { x: vx, y: vy };
  }

  function endDrag(cancelled = false, event = null) {
    if (!drag) return;
    const { entry, pointerId, startTime, moved, captureTarget } = drag;
    const now = performance.now();
    const wasFastClick = !cancelled && moved <= CLICK_MOVE_LIMIT && now - startTime <= CLICK_TIME_LIMIT;
    const velocity = cancelled || wasFastClick ? { x: 0, y: 0 } : getThrowVelocity();

    entry.dragging = false;

    if (wasFastClick) {
      // کلیک ساده: همون افکت کلاسیک قبلی
      if (!entry.wasDynamic) {
        entry.dynamic = false;
        entry.vel.set(0, 0);
        entry.pos.copy(entry.base);
      } else {
        entry.dynamic = true;
        entry.vel.set(0, 0);
        entry.restTimer = 0;
        clampDynamicInside(entry);
      }
      entry.pop = 1;
      entry.spinKick = Math.min(3.8, entry.spinKick + 2.7);
      if (onActivate && event) onActivate(event.clientX, event.clientY, entry.name);
    } else if (!cancelled) {
      const noThrow = velocity.x === 0 && velocity.y === 0;
      if (!entry.wasDynamic && noThrow && moved <= CLICK_MOVE_LIMIT) {
        // فقط نگه داشته و بدون جابه‌جایی رها کرده
        entry.dynamic = false;
        entry.vel.set(0, 0);
        entry.pos.copy(entry.base);
      } else {
        entry.dynamic = true;
        entry.vel.set(velocity.x, velocity.y);
        entry.restTimer = 0;
        // چرخش ناشی از پرتاب
        entry.angVel.x += -velocity.y * 0.22;
        entry.angVel.y += velocity.x * 0.18;
        entry.angVel.z += (velocity.x - velocity.y) * 0.08;
        clampAngVel(entry);
        entry.pop = Math.max(entry.pop, 0.35);
        clampDynamicInside(entry);
      }
    } else {
      entry.vel.set(0, 0);
      if (!entry.wasDynamic) {
        entry.dynamic = false;
        entry.pos.copy(entry.base);
      }
    }

    if (captureTarget && typeof captureTarget.releasePointerCapture === 'function') {
      try {
        captureTarget.releasePointerCapture(pointerId);
      } catch (error) {
        // ignore
      }
    }

    drag = null;
    root.classList.remove('is-dragging-object');
    hovered = null;
  }

  function cancelDrag() {
    if (drag) endDrag(true);
  }

  function resolveCollision(a, b) {
    const aDynamic = a.dynamic;
    const bDynamic = b.dynamic;
    if (!aDynamic && !bDynamic) return;

    const ax = aDynamic ? a.pos.x : a.group.position.x;
    const ay = aDynamic ? a.pos.y : a.group.position.y;
    const bx = bDynamic ? b.pos.x : b.group.position.x;
    const by = bDynamic ? b.pos.y : b.group.position.y;

    let dx = bx - ax;
    let dy = by - ay;
    let dist = Math.hypot(dx, dy);
    const minDist = a.radius + b.radius;
    if (dist >= minDist) return;

    if (dist < 1e-4) {
      dx = (Math.random() - 0.5) * 0.02 || 0.01;
      dy = Math.random() * 0.02 || 0.01;
      dist = Math.hypot(dx, dy);
    }

    if (!a.dynamic) {
      a.pos.set(ax, ay, a.base.z);
      a.dynamic = true;
      a.vel.set(0, 0);
      a.angVel.set(0, 0, 0);
      a.restTimer = 0;
    }
    if (!b.dynamic) {
      b.pos.set(bx, by, b.base.z);
      b.dynamic = true;
      b.vel.set(0, 0);
      b.angVel.set(0, 0, 0);
      b.restTimer = 0;
    }

    const nx = dx / dist;
    const ny = dy / dist;
    const invA = a.dragging ? 0 : 1 / a.mass;
    const invB = b.dragging ? 0 : 1 / b.mass;
    const invSum = invA + invB;
    if (invSum === 0) return;

    const overlap = minDist - dist;
    a.pos.x -= nx * overlap * (invA / invSum);
    a.pos.y -= ny * overlap * (invA / invSum);
    b.pos.x += nx * overlap * (invB / invSum);
    b.pos.y += ny * overlap * (invB / invSum);

    clampDynamicInside(a);
    clampDynamicInside(b);

    const rvx = b.vel.x - a.vel.x;
    const rvy = b.vel.y - a.vel.y;
    const vn = rvx * nx + rvy * ny;

    if (vn < 0) {
      const impulse = (-(1 + BODY_RESTITUTION) * vn) / invSum;
      a.vel.x -= impulse * nx * invA;
      a.vel.y -= impulse * ny * invA;
      b.vel.x += impulse * nx * invB;
      b.vel.y += impulse * ny * invB;

      const hit = Math.abs(vn);
      if (hit > 0.35) {
        const popValue = Math.min(0.55, 0.1 + hit * 0.04);
        a.pop = Math.max(a.pop, popValue);
        b.pop = Math.max(b.pop, popValue);

        const kick = Math.min(2.3, hit * 0.28);
        a.angVel.x += (Math.random() - 0.5) * kick;
        a.angVel.y += (Math.random() - 0.5) * kick;
        a.angVel.z += (Math.random() - 0.5) * kick * 1.3;
        b.angVel.x += (Math.random() - 0.5) * kick;
        b.angVel.y += (Math.random() - 0.5) * kick;
        b.angVel.z += (Math.random() - 0.5) * kick * 1.3;
        clampAngVel(a);
        clampAngVel(b);
        a.restTimer = 0;
        b.restTimer = 0;
      }
    }
  }

  /* ---------- حلقه‌ی انیمیشن ---------- */

  function updateScene(dt) {
    state.elapsed += dt;
    const t = state.elapsed;

    // ۱) هاور، پاپ و چرخش اضافه
    for (const entry of objects) {
      if (!entry.group.visible) continue;
      const isHovered = hovered === entry || (drag && drag.entry === entry);
      entry.spinBoost += ((isHovered ? 1 : 0) - entry.spinBoost) * Math.min(1, dt * (isHovered ? 7.5 : 2.4));
      if (entry.spinKick > 0.001) entry.spinKick *= Math.exp(-dt * 1.7);
      else entry.spinKick = 0;
      if (entry.pop > 0.001) entry.pop *= Math.exp(-dt * 5.5);
      else entry.pop = 0;
      entry.hover += ((isHovered ? 1 : 0) - entry.hover) * Math.min(1, dt * 9);
    }

    // ۲) حرکت شیء در حال درگ (دنبال موس با کمی نرمی)
    if (drag) {
      const entry = drag.entry;
      pointerToWorld(pointer.ndcX, pointer.ndcY, entry.base.z, dragTargetWorld);
      dragTargetWorld.x += entry.grabOffset.x;
      dragTargetWorld.y += entry.grabOffset.y;

      const b = cameraBoundsAt(entry.base.z, entry.radius);
      dragTargetWorld.x = clamp(dragTargetWorld.x, b.minX, b.maxX);
      dragTargetWorld.y = clamp(dragTargetWorld.y, b.minY, b.maxY);

      const follow = Math.min(1, dt * 20);
      const prevX = entry.pos.x;
      const prevY = entry.pos.y;
      entry.pos.x += (dragTargetWorld.x - entry.pos.x) * follow;
      entry.pos.y += (dragTargetWorld.y - entry.pos.y) * follow;

      if (dt > 0.0001) {
        entry.vel.set((entry.pos.x - prevX) / dt, (entry.pos.y - prevY) / dt);
        if (entry.vel.lengthSq() > (MAX_THROW_SPEED * 1.15) ** 2) {
          entry.vel.setLength(MAX_THROW_SPEED * 1.15);
        }
      }

      const targetAngX = clamp(-entry.vel.y * 0.28, -5, 5);
      const targetAngY = clamp(entry.vel.x * 0.28, -5, 5);
      const k = Math.min(1, dt * 12);
      entry.angVel.x += (targetAngX - entry.angVel.x) * k;
      entry.angVel.y += (targetAngY - entry.angVel.y) * k;
      entry.angVel.z += (0 - entry.angVel.z) * k * 0.6;
      entry.dynamic = true;
      entry.restTimer = 0;
    }

    // ۳) فیزیک آزاد: اینرسی، اصطکاک هوا، برخورد با دیواره‌ها
    for (const entry of objects) {
      if (!entry.group.visible || entry.dragging || !entry.dynamic) continue;

      // اصطکاک هوا + میرایی بیشتر در سرعت‌های کم تا جرم بالاخره آروم بگیره
      const currentSpeed = entry.vel.length();
      const drag = AIR_DRAG + (currentSpeed < 2.4 ? 1.25 : 0);
      entry.vel.multiplyScalar(Math.exp(-dt * drag));
      entry.pos.x += entry.vel.x * dt;
      entry.pos.y += entry.vel.y * dt;

      const bounds = cameraBoundsAt(entry.base.z, entry.radius);
      let bounced = false;

      if (entry.pos.x < bounds.minX) {
        entry.pos.x = bounds.minX;
        if (entry.vel.x < 0) {
          entry.vel.x = -entry.vel.x * WALL_RESTITUTION;
          bounced = true;
        }
      } else if (entry.pos.x > bounds.maxX) {
        entry.pos.x = bounds.maxX;
        if (entry.vel.x > 0) {
          entry.vel.x = -entry.vel.x * WALL_RESTITUTION;
          bounced = true;
        }
      }

      if (entry.pos.y < bounds.minY) {
        entry.pos.y = bounds.minY;
        if (entry.vel.y < 0) {
          entry.vel.y = -entry.vel.y * WALL_RESTITUTION;
          bounced = true;
        }
      } else if (entry.pos.y > bounds.maxY) {
        entry.pos.y = bounds.maxY;
        if (entry.vel.y > 0) {
          entry.vel.y = -entry.vel.y * WALL_RESTITUTION;
          bounced = true;
        }
      }

      if (bounced) {
        const impact = entry.vel.length();
        entry.pop = Math.max(entry.pop, Math.min(0.6, 0.12 + impact * 0.035));
        entry.angVel.x += (Math.random() - 0.5) * Math.min(2.2, impact * 0.28);
        entry.angVel.y += (Math.random() - 0.5) * Math.min(2.2, impact * 0.28);
        entry.angVel.z += (Math.random() - 0.5) * Math.min(2.6, impact * 0.35);
        clampAngVel(entry);
      }

      const speed = entry.vel.length();
      const spin = entry.angVel.length();
      if (speed < 0.08 && spin < 0.4) entry.restTimer += dt;
      else entry.restTimer = 0;

      if (entry.restTimer > 0.7) {
        entry.vel.set(0, 0);
        entry.angVel.set(0, 0, 0);
        entry.pos.x = clamp(entry.pos.x, bounds.minX, bounds.maxX);
        entry.pos.y = clamp(entry.pos.y, bounds.minY, bounds.maxY);
        entry.base.x = entry.pos.x;
        entry.base.y = entry.pos.y;
        entry.dynamic = false;
        entry.restTimer = 0;
      }
    }

    // ۴) برخورد بین اجرام با هم (جرم‌دار)
    const visible = objects.filter((entry) => entry.group.visible);
    for (let i = 0; i < visible.length; i++) {
      for (let j = i + 1; j < visible.length; j++) {
        resolveCollision(visible[i], visible[j]);
      }
    }

    // ۵) اعمال نهایی روی صحنه
    for (const entry of objects) {
      if (!entry.group.visible) continue;
      const { group, base, baseRot, motion } = entry;

      if (!entry.dragging) {
        entry.angVel.multiplyScalar(Math.exp(-dt * ANGULAR_DRAG));
        if (entry.angVel.lengthSq() < 0.0004) entry.angVel.set(0, 0, 0);
      }

      const spinFactor = 1 + entry.spinBoost * 4.6 + entry.spinKick;
      entry.angle.x += (motion.spin[0] * spinFactor + entry.angVel.x) * dt;
      entry.angle.y += (motion.spin[1] * spinFactor + entry.angVel.y) * dt;
      entry.angle.z += (motion.spin[2] * spinFactor + entry.angVel.z) * dt;
      group.rotation.set(baseRot.x + entry.angle.x, baseRot.y + entry.angle.y, baseRot.z + entry.angle.z);

      if (entry.dynamic) {
        group.position.x = entry.pos.x;
        group.position.y = entry.pos.y;
      } else {
        group.position.x = base.x + Math.sin(t * motion.speed * 0.55 + motion.phase * 1.7) * motion.ampX;
        group.position.y = base.y + Math.sin(t * motion.speed + motion.phase) * motion.ampY;
      }
      group.position.z = base.z;

      const scaleValue = entry.scale * (1 + entry.hover * 0.055 + entry.pop * 0.14 + (entry.dragging ? 0.035 : 0));
      group.scale.setScalar(scaleValue);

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
    cancelDrag();
    pointer.inside = false;
    pointer.overUI = false;
    hovered = null;
    root.classList.remove('has-object-hover', 'is-dragging-object');
    stars.rotation.set(0, 0, 0);
    stars.material.opacity = 0.52;

    for (const entry of objects) {
      entry.angle.set(0, 0, 0);
      entry.angVel.set(0, 0, 0);
      entry.vel.set(0, 0);
      entry.pos.copy(entry.base);
      entry.grabOffset.set(0, 0);
      entry.dynamic = false;
      entry.dragging = false;
      entry.restTimer = 0;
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
      camera.position.z = clamp(6.8 / (tanHalfFov * aspect), 8.8, 13.2);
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
    const target = event.target;
    pointer.overUI = target instanceof Element && Boolean(target.closest('a, button, input, textarea, select, label'));
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      if (!motionAllowed) return;

      if (drag) {
        if (event.pointerId === drag.pointerId) {
          event.preventDefault();
          updateDragPointer(event);
        }
        return;
      }

      if (event.pointerType === 'touch') {
        pointer.inside = false;
        updateHover();
        return;
      }

      setPointerFromEvent(event);
      pointer.inside = true;
      updateHover();
    },
    { passive: false }
  );

  function releasePointer() {
    pointer.inside = false;
    pointer.overUI = false;
    if (!drag) updateHover();
  }

  window.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) releasePointer();
  });

  window.addEventListener('blur', () => {
    if (drag) endDrag(true);
    releasePointer();
  });

  window.addEventListener(
    'pointerdown',
    (event) => {
      if (!motionAllowed || drag) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      const target = event.target;
      if (target instanceof Element && target.closest('a, button, input, textarea, select, label')) return;

      setPointerFromEvent(event);
      ndc.set(pointer.ndcX, pointer.ndcY);
      scene.updateMatrixWorld(true);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(activeHitTargets, false);
      if (hits.length === 0) return;

      event.preventDefault();
      startDrag(hits[0].object.userData.entry, event);
    },
    { passive: false }
  );

  window.addEventListener(
    'pointerup',
    (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      // فقط مسافت نهایی رو ثبت کن؛ نمونه‌ی تکراری برای سرعت پرتاب اضافه نکن
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      endDrag(false, event);
    },
    { passive: true }
  );

  window.addEventListener('pointercancel', (event) => {
    if (drag && event.pointerId === drag.pointerId) endDrag(true);
  });

  window.addEventListener('lostpointercapture', (event) => {
    if (drag && event.pointerId === drag.pointerId) endDrag(true);
  });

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
    root.classList.remove('has-object-hover', 'is-dragging-object', 'scene-ready');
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
