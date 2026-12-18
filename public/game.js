
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const socket = io();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ed0ed);

const camera = new THREE.PerspectiveCamera(
  65, innerWidth / innerHeight, 0.1, 300
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x557744, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-20, 35, 15);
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

// Ground
block(120, 1, 120, 0x58a64d, 0, -0.6, 0);

// Oval race track
const trackShape = new THREE.Shape();
trackShape.absellipse(0, 0, 34, 28, 0, Math.PI * 2, false, 0);

const innerHole = new THREE.Path();
innerHole.absellipse(0, 0, 24, 18, 0, Math.PI * 2, true, 0);
trackShape.holes.push(innerHole);

const track = new THREE.Mesh(
  new THREE.ShapeGeometry(trackShape, 80),
  new THREE.MeshLambertMaterial({ color: 0x383d42 })
);

track.rotation.x = -Math.PI / 2;
track.position.y = 0.02;
scene.add(track);

// Grass inside the track
block(46, 0.12, 34, 0x58a64d, 0, 0.02, 0);

// Road center markings
for (let i = 0; i < 64; i++) {
  const a = (i / 64) * Math.PI * 2;
  const x = -29 * Math.cos(a);
  const z = 23 * Math.sin(a);

  const dx = 29 * Math.sin(a);
  const dz = 23 * Math.cos(a);
  const angle = Math.atan2(dx, dz);

  const dash = block(0.22, 0.04, 2.1, 0xffffff, x, 0.12, z);
  dash.rotation.y = angle;
}

// Start / finish line
for (let i = 0; i < 10; i++) {
  block(
    1,
    0.08,
    0.65,
    i % 2 === 0 ? 0xffffff : 0x111111,
    -33.5 + i,
    0.15,
    0
  );
}

// Track barriers
for (let i = 0; i < 64; i++) {
  const a = (i / 64) * Math.PI * 2;

  const x = -35 * Math.cos(a);
  const z = 29 * Math.sin(a);

  const barrier = block(2.2, 1, 1, 0xffffff, x, 0.55, z);
  barrier.rotation.y = Math.atan2(
    35 * Math.sin(a),
    29 * Math.cos(a)
  );
}

// Trees around the track
for (let x = -48; x <= 48; x += 16) {
  for (const z of [-46, 46]) {
    block(2, 4, 2, 0x79502d, x, 1.5, z);
    block(6, 6, 6, 0x268344, x, 6, z);
  }
}

for (let z = -32; z <= 32; z += 16) {
  for (const x of [-48, 48]) {
    block(2, 4, 2, 0x79502d, x, 1.5, z);
    block(6, 6, 6, 0x268344, x, 6, z);
  }
}

// Car model
function makeCar(color = 0x24c98a) {
  const car = new THREE.Group();

  const paint = new THREE.MeshStandardMaterial({ color });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9edce8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x20242a });
  const rim = new THREE.MeshStandardMaterial({ color: 0xbfc6cc });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.65, 3.8), paint
  );
  body.position.y = 0.75;
  car.add(body);

  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(1.95, 0.18, 1.05), paint
  );
  hood.position.set(0, 1.05, 1.25);
  car.add(hood);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.85, 1.75), glass
  );
  cabin.position.set(0, 1.48, -0.35);
  car.add(cabin);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.12, 1.5), paint
  );
  roof.position.set(0, 1.94, -0.4);
  car.add(roof);

  const wheelGeometry = new THREE.CylinderGeometry(
    0.48, 0.48, 0.32, 24
  );

  const rimGeometry = new THREE.CylinderGeometry(
    0.22, 0.22, 0.34, 20
  );

  for (const x of [-1.08, 1.08]) {
    for (const z of [-1.2, 1.2]) {
      const wheel = new THREE.Mesh(wheelGeometry, dark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.48, z);
      car.add(wheel);

      const center = new THREE.Mesh(rimGeometry, rim);
      center.rotation.z = Math.PI / 2;
      center.position.set(x * 1.02, 0.48, z);
      car.add(center);
    }
  }

  for (const x of [-0.68, 0.68]) {
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.18, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x555555
      })
    );

    head.position.set(x, 0.88, 1.94);
    car.add(head);

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.17, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0xff3030,
        emissive: 0x550000
      })
    );

    tail.position.set(x, 0.88, -1.94);
    car.add(tail);
  }

  scene.add(car);
  return car;
}

// Local player
const mine = makeCar(0x20c997);
mine.position.set(-29, 0, -5);

const others = new Map();

let spectator = false;
let racePhase = "waiting";
let raceNumber = 0;
let myLaps = 0;
let winner = null;
let totalLaps = 3;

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

// UI
const ui = document.createElement("div");

ui.style.cssText = `
position:fixed;
top:15px;
left:50%;
transform:translateX(-50%);
background:rgba(0,0,0,0.75);
color:white;
padding:14px 25px;
border-radius:12px;
font-family:Arial;
text-align:center;
min-width:230px;
z-index:10;
`;

document.body.appendChild(ui);

function updateUI() {
  let title = "";

  if (racePhase === "waiting") {
    title = "Yarış hazırlanıyor...";
  } else if (racePhase === "racing") {
    title = spectator
      ? "İZLEYİCİ MODU"
      : `YARIŞ ${raceNumber} | TUR ${myLaps}/${totalLaps}`;
  } else {
    title = winner === socket.id
      ? "YARIŞI KAZANDIN!"
      : "YARIŞ BİTTİ!";
  }

  ui.innerHTML = `
    <div style="font-size:22px;font-weight:bold">${title}</div>
    <div style="margin-top:7px">Oyuncular: ${others.size + 1}</div>
    ${spectator ? "<div style='margin-top:7px'>Tepeden izliyorsun. Sonraki yarışta katılacaksın.</div>" : ""}
  `;
}

function updateCount(n) {
  const count = document.querySelector("#count");
  if (count) count.textContent = n + " oyuncu";
}

socket.on("connect", () => {
  const status = document.querySelector("#status");
  if (status) status.textContent = "Bağlandı";
});

socket.on("disconnect", () => {
  const status = document.querySelector("#status");
  if (status) status.textContent = "Bağlantı yok";
});

socket.on("players", list => {
  Object.entries(list).forEach(([id, p]) => addOther(id, p));
  updateCount(Object.keys(list).length);
});

socket.on("join", ({ id, player }) => {
  addOther(id, player);
  updateCount(others.size + 1);
});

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

  updateCount(others.size + 1);
  updateUI();
});

socket.on("raceState", state => {
  const newRace = state.raceNumber !== raceNumber;

  racePhase = state.phase;
  raceNumber = state.raceNumber;
  winner = state.winner;
  totalLaps = state.totalLaps;

  const me = state.players[socket.id];

  if (me) {
    spectator = me.spectator;
    myLaps = me.laps;

    if (newRace && !spectator) {
      mine.position.set(me.x, 0, me.z);
      mine.rotation.y = me.rot;
      speed = 0;
    }
  }

  Object.entries(state.players).forEach(([id, p]) => {
    if (id !== socket.id) addOther(id, p);
  });

  updateCount(Object.keys(state.players).length);
  updateUI();
});

// Controls
const keys = {};

addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
});

addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

let speed = 0;
let send = 0;

const clock = new THREE.Clock();

function loop() {
  requestAnimationFrame(loop);

  const dt = Math.min(clock.getDelta(), 0.04);

  if (racePhase === "racing" && !spectator) {
    if (keys.w || keys.arrowup) speed += 18 * dt;
    else if (keys.s || keys.arrowdown) speed -= 12 * dt;
    else speed *= 0.96;

    speed = THREE.MathUtils.clamp(speed, -8, 23);

    const turn =
      (keys.a || keys.arrowleft ? 1 : 0) -
      (keys.d || keys.arrowright ? 1 : 0);

    if (Math.abs(speed) > 0.2) {
      mine.rotation.y += turn * 1.8 * dt * Math.sign(speed);
    }

    mine.position.x -= Math.sin(mine.rotation.y) * speed * dt;
    mine.position.z -= Math.cos(mine.rotation.y) * speed * dt;

    mine.position.x = THREE.MathUtils.clamp(mine.position.x, -40, 40);
    mine.position.z = THREE.MathUtils.clamp(mine.position.z, -40, 40);

    send += dt;

    if (send > 0.08 && socket.connected) {
      socket.emit("move", {
        x: mine.position.x,
        z: mine.position.z,
        rot: mine.rotation.y
      });

      send = 0;
    }

    const behind = new THREE.Vector3(
      mine.position.x + Math.sin(mine.rotation.y) * 9,
      7,
      mine.position.z + Math.cos(mine.rotation.y) * 9
    );

    camera.position.lerp(behind, 0.12);
    camera.lookAt(mine.position.x, 0.7, mine.position.z);

  } else if (spectator) {
    // Bird's-eye spectator camera
    camera.position.lerp(new THREE.Vector3(0, 78, 0), 0.06);
    camera.lookAt(0, 0, 0);
    speed = 0;
  } else {
    speed = 0;
    camera.position.lerp(
      new THREE.Vector3(-29, 12, -23),
      0.04
    );
    camera.lookAt(0, 0, 0);
  }

  renderer.render(scene, camera);
}

loop();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
