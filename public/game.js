
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const socket = io();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 150, 330);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 500);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x557744, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-40, 80, 30);
scene.add(sun);

function block(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

// WORLD
block(230, 1, 190, 0x4d9b43, 0, -0.7, 0);

// TRACK
const TRACK = [
  [-70, 0], [-66, -24], [-52, -42], [-32, -48],
  [-12, -42], [2, -28], [22, -38], [43, -45],
  [62, -32], [70, -10], [65, 12], [72, 32],
  [54, 46], [32, 48], [15, 36], [-2, 48],
  [-25, 48], [-48, 38], [-65, 20]
];

const ROAD_WIDTH = 18;

function makeRoadSegment(a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(ROAD_WIDTH, 0.12, length + 2),
    new THREE.MeshLambertMaterial({ color: 0x30343a })
  );

  road.position.set((a[0] + b[0]) / 2, 0.02, (a[1] + b[1]) / 2);
  road.rotation.y = Math.atan2(dx, dz);
  scene.add(road);

  for (let t = 0.15; t < length - 1; t += 7) {
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.04, 3),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );

    dash.position.set(
      a[0] + (dx / length) * t,
      0.11,
      a[1] + (dz / length) * t
    );
    dash.rotation.y = Math.atan2(dx, dz);
    scene.add(dash);
  }
}

function makeBarrierSegment(a, b, side) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);

  const nx = dz / length;
  const nz = -dx / length;
  const offset = (ROAD_WIDTH / 2 + 1.4) * side;

  const x = (a[0] + b[0]) / 2 + nx * offset;
  const z = (a[1] + b[1]) / 2 + nz * offset;

  const barrier = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.4, length + 1.5),
    new THREE.MeshLambertMaterial({ color: 0xd8dce0 })
  );

  barrier.position.set(x, 0.8, z);
  barrier.rotation.y = Math.atan2(dx, dz);
  scene.add(barrier);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.25, length + 1.5),
    new THREE.MeshLambertMaterial({ color: 0xe33b35 })
  );

  stripe.position.set(x, 1.55, z);
  stripe.rotation.y = Math.atan2(dx, dz);
  scene.add(stripe);
}

for (let i = 0; i < TRACK.length; i++) {
  const a = TRACK[i];
  const b = TRACK[(i + 1) % TRACK.length];

  makeRoadSegment(a, b);
  makeBarrierSegment(a, b, 1);
  makeBarrierSegment(a, b, -1);
}

// START LINE
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 12; col++) {
    block(
      1.5, 0.08, 1.5,
      (row + col) % 2 === 0 ? 0xffffff : 0x111111,
      -78 + col * 1.5, 0.16, -1.5 + row * 1.5
    );
  }
}

// FENCE
function fence(x, z, w, d) {
  const postMaterial = new THREE.MeshLambertMaterial({ color: 0x555b60 });
  const railMaterial = new THREE.MeshLambertMaterial({ color: 0xe4e4e4 });

  const corners = [
    [-w / 2, -d / 2], [w / 2, -d / 2],
    [w / 2, d / 2], [-w / 2, d / 2]
  ];

  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 3, 0.6),
      postMaterial
    );
    post.position.set(x + cx, 1.5, z + cz);
    scene.add(post);
  }

  const sides = [
    [0, -d / 2, w, 0.4], [0, d / 2, w, 0.4],
    [-w / 2, 0, 0.4, d], [w / 2, 0, 0.4, d]
  ];

  for (const [sx, sz, sw, sd] of sides) {
    for (const y of [1, 2]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(sw, 0.18, sd),
        railMaterial
      );
      rail.position.set(x + sx, y, z + sz);
      scene.add(rail);
    }
  }
}

fence(0, 0, 42, 28);

// BUILDING
block(18, 7, 12, 0x777f88, 0, 3.5, 0);
block(20, 1, 14, 0x343b44, 0, 7.5, 0);
block(6, 5, 1, 0x70c9e9, 0, 3.5, 6.5);

// TREES
function tree(x, z, scale = 1) {
  block(1.3 * scale, 4 * scale, 1.3 * scale, 0x79502d, x, 2 * scale, z);
  block(4.5 * scale, 4.5 * scale, 4.5 * scale, 0x218344, x, 5 * scale, z);
  block(3 * scale, 3 * scale, 3 * scale, 0x2b9b4b, x, 8 * scale, z);
}

for (const [x, z] of [
  [-16, -8], [-16, 8], [16, -8], [16, 8],
  [-9, -16], [9, -16], [-9, 16], [9, 16]
]) tree(x, z, 0.9);

// GRANDSTAND
function grandstand(x, z, rotation = 0) {
  const stand = new THREE.Group();

  for (let i = 0; i < 5; i++) {
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(15, 0.8, 1.5),
      new THREE.MeshLambertMaterial({
        color: [0xff3030, 0xffffff, 0x2563eb][i % 3]
      })
    );
    seat.position.set(0, i * 1.1, i * 1.5);
    stand.add(seat);
  }

  stand.position.set(x, 0, z);
  stand.rotation.y = rotation;
  scene.add(stand);
}

grandstand(0, -17);
grandstand(0, 17, Math.PI);

// OUTSIDE TREES
for (let x = -100; x <= 100; x += 15) {
  tree(x, -85);
  tree(x, 85);
}

// CARS
function makeCar(color = 0x20c997) {
  const car = new THREE.Group();

  const paint = new THREE.MeshStandardMaterial({ color });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9edce8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x20242a });
  const rim = new THREE.MeshStandardMaterial({ color: 0xbfc6cc });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 3.8), paint);
  body.position.y = 0.75;
  car.add(body);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.18, 1.05), paint);
  hood.position.set(0, 1.05, 1.25);
  car.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 1.75), glass);
  cabin.position.set(0, 1.48, -0.35);
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.5), paint);
  roof.position.set(0, 1.94, -0.4);
  car.add(roof);

  const wheelGeometry = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 24);
  const rimGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.34, 20);

  car.userData.frontWheels = [];

  for (const x of [-1.08, 1.08]) {
    for (const z of [-1.2, 1.2]) {
      const steeringPivot = new THREE.Group();
      steeringPivot.position.set(x, 0.48, z);
      car.add(steeringPivot);

      const wheel = new THREE.Mesh(wheelGeometry, dark);
      wheel.rotation.z = Math.PI / 2;
      steeringPivot.add(wheel);

      const center = new THREE.Mesh(rimGeometry, rim);
      center.rotation.z = Math.PI / 2;
      center.position.x = x > 0 ? 0.02 : -0.02;
      steeringPivot.add(center);

      if (z > 0) car.userData.frontWheels.push(steeringPivot);
    }
  }

  scene.add(car);
  return car;
}

const mine = makeCar();
mine.position.set(-70, 0, -4);

const others = new Map();

let racePhase = "waiting";
let raceNumber = 0;
let spectator = false;
let myLaps = 0;
let totalLaps = 3;
let winner = null;
let realPlayerCount = 0;

let speed = 0;
let steeringInput = 0;
let velocityX = 0;
let velocityZ = 0;
let send = 0;
let markTimer = 0;

const tireMarks = [];

// DRIFT SMOKE
const smokeParticles = [];

function createSmoke() {
  for (const side of [-0.8, 0.8]) {
    const smoke = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 8, 8),
      new THREE.MeshBasicMaterial({
        color: 0xc5cbd0,
        transparent: true,
        opacity: 0.55,
        depthWrite: false
      })
    );

    const yaw = mine.rotation.y;

    smoke.position.set(
      mine.position.x + Math.cos(yaw) * side - Math.sin(yaw) * 1.2,
      0.45,
      mine.position.z - Math.sin(yaw) * side - Math.cos(yaw) * 1.2
    );

    smoke.userData.life = 1.1;
    smoke.userData.initialScale = 1;

    smokeParticles.push(smoke);
    scene.add(smoke);
  }
}

function updateSmoke(dt) {
  for (let i = smokeParticles.length - 1; i >= 0; i--) {
    const smoke = smokeParticles[i];

    smoke.userData.life -= dt;
    smoke.position.y += dt * 1.3;

    const growth = 1 + dt * 0.9;
    smoke.scale.multiplyScalar(growth);

    smoke.material.opacity = Math.max(
      0,
      (smoke.userData.life / 1.1) * 0.55
    );

    if (smoke.userData.life <= 0) {
      scene.remove(smoke);
      smoke.geometry.dispose();
      smoke.material.dispose();
      smokeParticles.splice(i, 1);
    }
  }
}

// UI
const ui = document.createElement("div");

ui.style.cssText = `
position:fixed;
top:15px;
left:50%;
transform:translateX(-50%);
background:rgba(0,0,0,0.85);
color:white;
padding:15px 28px;
border-radius:12px;
font-family:Arial;
text-align:center;
min-width:270px;
z-index:10;
`;

document.body.appendChild(ui);

function updateUI(state = {}) {
  let title = "";

  if (racePhase === "waiting") {
    title = "Oyuncu bekleniyor...";
  } else if (racePhase === "countdown") {
    const seconds = Math.max(0, Math.ceil((state.countdownEndsAt - Date.now()) / 1000));
    title = `YARIŞ BAŞLIYOR: ${seconds}`;
  } else if (racePhase === "racing") {
    title = spectator ? "İZLEYİCİ MODU" : `YARIŞ ${raceNumber} | TUR ${myLaps}/${totalLaps}`;
  } else if (racePhase === "intermission") {
    title = winner === socket.id ? "KAZANDIN!" : "YARIŞ BİTTİ!";
  }

  ui.innerHTML = `
    <div style="font-size:22px;font-weight:bold">${title}</div>
    <div style="margin-top:7px">Oyuncular: ${realPlayerCount}</div>
    <div style="margin-top:7px">Hız: ${Math.round(Math.abs(speed) * 8)} km/h</div>
    <div style="font-size:12px;margin-top:7px">WASD: Sürüş | SPACE: Drift</div>
  `;
}

function addOther(id, p) {
  if (id === socket.id) return;

  let car = others.get(id);

  if (!car) {
    car = makeCar(p.color);
    others.set(id, car);
  }

  car.position.set(p.x, 0, p.z);
  car.rotation.y = p.rot || 0;
}

function createTireMark() {
  for (const side of [-0.8, 0.8]) {
    const mark = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.025, 1.3),
      new THREE.MeshBasicMaterial({
        color: 0x151515,
        transparent: true,
        opacity: 0.65
      })
    );

    const yaw = mine.rotation.y;

    mark.position.set(
      mine.position.x + Math.cos(yaw) * side - Math.sin(yaw) * 1.1,
      0.04,
      mine.position.z - Math.sin(yaw) * side - Math.cos(yaw) * 1.1
    );

    mark.rotation.y = yaw;
    scene.add(mark);
    tireMarks.push(mark);
  }

  while (tireMarks.length > 160) {
    const old = tireMarks.shift();
    scene.remove(old);
    old.geometry.dispose();
    old.material.dispose();
  }
}

// SOCKET EVENTS
socket.on("connect", () => {
  const status = document.querySelector("#status");
  if (status) status.textContent = "Bağlandı";
});

socket.on("disconnect", () => {
  const status = document.querySelector("#status");
  if (status) status.textContent = "Bağlantı yok";
});

socket.on("players", list => {
  for (const [id, car] of others) {
    scene.remove(car);
    others.delete(id);
  }
  Object.entries(list).forEach(([id, p]) => addOther(id, p));
});

socket.on("join", ({ id, player }) => addOther(id, player));

socket.on("move", p => {
  const car = others.get(p.id);
  if (car) {
    car.position.set(p.x, 0, p.z);
    car.rotation.y = p.rot;
  }
});

socket.on("leave", id => {
  const car = others.get(id);
  if (car) {
    scene.remove(car);
    others.delete(id);
  }
});

socket.on("positionCorrection", p => {
  mine.position.set(p.x, 0, p.z);
  mine.rotation.y = p.rot;

  velocityX = 0;
  velocityZ = 0;
  speed = 0;
  steeringInput = 0;
});

socket.on("raceState", state => {
  const previousRace = raceNumber;

  racePhase = state.phase;
  raceNumber = state.raceNumber;
  winner = state.winner;
  totalLaps = state.totalLaps;
  realPlayerCount = state.playerCount ?? 0;

  const me = state.players[socket.id];

  if (me) {
    spectator = me.spectator;
    myLaps = me.laps;

    if (raceNumber !== previousRace && !spectator) {
      mine.position.set(me.x, 0, me.z);
      mine.rotation.y = me.rot;

      velocityX = 0;
      velocityZ = 0;
      speed = 0;
      steeringInput = 0;
    }
  }

  for (const [id, car] of others) {
    if (!state.players[id]) {
      scene.remove(car);
      others.delete(id);
    }
  }

  Object.entries(state.players).forEach(([id, p]) => {
    if (id !== socket.id) addOther(id, p);
  });

  updateUI(state);
});

// CONTROLS
const keys = {};

addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
});

addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

const clock = new THREE.Clock();

function loop() {
  requestAnimationFrame(loop);

  const dt = Math.min(clock.getDelta(), 0.04);

  if (racePhase === "racing" && !spectator) {
    const accelerating = keys.w || keys.arrowup;
    const braking = keys.s || keys.arrowdown;

    // SAĞ VE SOL KONTROLÜ
    const turn =
      (keys.d || keys.arrowright ? 1 : 0) -
      (keys.a || keys.arrowleft ? 1 : 0);

    const handbrake = keys.space;

    steeringInput = THREE.MathUtils.damp(steeringInput, turn, 8.5, dt);

    // Ön tekerleklerin görsel dönüşü
    const wheelAngle = steeringInput * THREE.MathUtils.degToRad(35);

    for (const wheel of mine.userData.frontWheels) {
      wheel.rotation.y = -wheelAngle;
    }

    let forwardX = Math.sin(mine.rotation.y);
    let forwardZ = Math.cos(mine.rotation.y);
    let rightX = Math.cos(mine.rotation.y);
    let rightZ = -Math.sin(mine.rotation.y);

    let forwardSpeed = velocityX * forwardX + velocityZ * forwardZ;
    let sideSpeed = velocityX * rightX + velocityZ * rightZ;

    // HIZLANMA VE FREN
    if (accelerating) forwardSpeed += 17 * dt;

    if (braking) {
      if (forwardSpeed > 0.4) {
        forwardSpeed = Math.max(0, forwardSpeed - 25 * dt);
      } else {
        forwardSpeed -= 9 * dt;
      }
    }

    // SÜRTÜNME
    forwardSpeed *= Math.exp(-(accelerating || braking ? 0.10 : 0.42) * dt);
    forwardSpeed = THREE.MathUtils.clamp(forwardSpeed, -8, 25);

    // DÖNÜŞ
    const speedRatio = THREE.MathUtils.clamp(Math.abs(forwardSpeed) / 25, 0, 1);
    const steeringAuthority = THREE.MathUtils.clamp(Math.abs(forwardSpeed) / 2.8, 0, 1);
    const maxTurnRate = 1.6 * (1 - 0.35 * speedRatio);
    const directionSign = forwardSpeed >= 0 ? 1 : -1;

    if (steeringAuthority > 0) {
      mine.rotation.y -= steeringInput * maxTurnRate *
        steeringAuthority * directionSign * dt;
    }

    // YENİ YÖN
    forwardX = Math.sin(mine.rotation.y);
    forwardZ = Math.cos(mine.rotation.y);
    rightX = Math.cos(mine.rotation.y);
    rightZ = -Math.sin(mine.rotation.y);

    // DRIFT
    const drifting = Math.abs(forwardSpeed) > 7 &&
      (handbrake || (Math.abs(steeringInput) > 0.55 && speedRatio > 0.45));

    const lateralGrip = handbrake ? 1.15 : (drifting ? 1.8 : 7.5);
    sideSpeed *= Math.exp(-lateralGrip * dt);

    if (handbrake) forwardSpeed *= Math.exp(-1.25 * dt);

    velocityX = forwardX * forwardSpeed + rightX * sideSpeed;
    velocityZ = forwardZ * forwardSpeed + rightZ * sideSpeed;

    mine.position.x += velocityX * dt;
    mine.position.z += velocityZ * dt;

    mine.position.x = THREE.MathUtils.clamp(mine.position.x, -105, 105);
    mine.position.z = THREE.MathUtils.clamp(mine.position.z, -85, 85);

    speed = forwardSpeed;

    // DRIFT DUMANI VE LASTİK İZLERİ
    if (drifting && Math.abs(forwardSpeed) > 7) {
      markTimer += dt;

      if (markTimer > 0.09) {
        createTireMark();
        createSmoke();
        markTimer = 0;
      }
    } else {
      markTimer = 0;
    }

    // SUNUCUYA KONUM GÖNDER
    send += dt;

    if (send > 0.08 && socket.connected) {
      socket.emit("move", {
        x: mine.position.x,
        z: mine.position.z,
        rot: mine.rotation.y
      });
      send = 0;
    }

    // KAMERA
    const behind = new THREE.Vector3(
      mine.position.x - Math.sin(mine.rotation.y) * 12,
      8,
      mine.position.z - Math.cos(mine.rotation.y) * 12
    );

    camera.position.lerp(behind, 0.1);
    camera.lookAt(mine.position.x, 0.8, mine.position.z);

  } else if (spectator) {
    camera.position.lerp(new THREE.Vector3(0, 125, 0), 0.06);
    camera.lookAt(0, 0, 0);

    speed = 0;
    velocityX = 0;
    velocityZ = 0;

  } else {
    speed = 0;

    camera.position.lerp(new THREE.Vector3(-70, 35, -55), 0.04);
    camera.lookAt(0, 0, 0);
  }

  // DUMAN PARÇACIKLARINI GÜNCELLE
  updateSmoke(dt);

  updateUI();
  renderer.render(scene, camera);
}

loop();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
