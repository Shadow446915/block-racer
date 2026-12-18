
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const socket = io();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ed0ed);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 300);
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

// World
block(150, 1, 150, 0x4d9b43, 0, -0.6, 0);

// Oval track
function createOval(rx, rz, color, y) {
  const points = [];

  for (let i = 0; i <= 100; i++) {
    const a = i / 100 * Math.PI * 2;
    points.push(new THREE.Vector2(-rx * Math.cos(a), rz * Math.sin(a)));
  }

  const shape = new THREE.Shape(points);

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 100),
    new THREE.MeshLambertMaterial({ color })
  );

  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  scene.add(mesh);
}

createOval(48, 38, 0x34383d, 0.02);
createOval(28, 18, 0x4d9b43, 0.06);

// Road lines
function roadLine(rx, rz, color, width, y) {
  for (let i = 0; i < 100; i++) {
    const a = i / 100 * Math.PI * 2;
    const x = -rx * Math.cos(a);
    const z = rz * Math.sin(a);

    const line = block(width, 0.04, 2, color, x, y, z);
    line.rotation.y = Math.atan2(rx * Math.sin(a), rz * Math.cos(a));
  }
}

roadLine(38, 28, 0xffffff, 0.22, 0.13);
roadLine(30, 20, 0xffffff, 0.22, 0.13);

// Curbs
function curbs(rx, rz) {
  for (let i = 0; i < 100; i++) {
    const a = i / 100 * Math.PI * 2;
    const x = -rx * Math.cos(a);
    const z = rz * Math.sin(a);

    const curb = block(
      2.2, 0.25, 1.3,
      i % 2 === 0 ? 0xff3030 : 0xffffff,
      x, 0.2, z
    );

    curb.rotation.y = Math.atan2(rx * Math.sin(a), rz * Math.cos(a));
  }
}

curbs(47, 37);
curbs(29, 19);

// Start line
for (let i = 0; i < 12; i++) {
  for (let j = 0; j < 2; j++) {
    block(
      0.9, 0.08, 1.1,
      (i + j) % 2 === 0 ? 0xffffff : 0x111111,
      -38 + j * 1.1,
      0.16,
      -5 + i * 0.9
    );
  }
}

// Pit lane
block(5, 0.12, 30, 0x55595d, -42, 0.08, -12);

// Stands
function grandstand(x, z, rotation = 0) {
  const stand = new THREE.Group();

  for (let i = 0; i < 5; i++) {
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.8, 1.5),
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

grandstand(0, -46);
grandstand(0, 46, Math.PI);

// Trees
function tree(x, z) {
  block(1.5, 4, 1.5, 0x79502d, x, 2, z);
  block(5, 5, 5, 0x218344, x, 6, z);
  block(3.5, 3.5, 3.5, 0x2b9b4b, x, 9, z);
}

for (let x = -65; x <= 65; x += 12) {
  tree(x, -55);
  tree(x, 55);
}

// Car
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

  scene.add(car);
  return car;
}

const mine = makeCar();
mine.position.set(-38, 0, -5);

const others = new Map();

let racePhase = "waiting";
let raceNumber = 0;
let spectator = false;
let myLaps = 0;
let totalLaps = 3;
let winner = null;
let speed = 0;
let send = 0;

const ui = document.createElement("div");

ui.style.cssText = `
position:fixed;
top:15px;
left:50%;
transform:translateX(-50%);
background:rgba(0,0,0,0.8);
color:white;
padding:14px 25px;
border-radius:12px;
font-family:Arial;
text-align:center;
min-width:250px;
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
    title = spectator
      ? "İZLEYİCİ MODU"
      : `YARIŞ ${raceNumber} | TUR ${myLaps}/${totalLaps}`;
  } else if (racePhase === "intermission") {
    title = winner === socket.id ? "KAZANDIN!" : "YARIŞ BİTTİ!";
  }

  ui.innerHTML = `
    <div style="font-size:22px;font-weight:bold">${title}</div>
    <div style="margin-top:7px">Oyuncular: ${others.size + 1}</div>
    ${spectator ? "<div>Sonraki yarışta katılacaksın.</div>" : ""}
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
});

socket.on("join", ({ id, player }) => {
  addOther(id, player);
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
});

socket.on("raceState", state => {
  const previousRace = raceNumber;

  racePhase = state.phase;
  raceNumber = state.raceNumber;
  winner = state.winner;
  totalLaps = state.totalLaps;

  const me = state.players[socket.id];

  if (me) {
    spectator = me.spectator;
    myLaps = me.laps;

    if (raceNumber !== previousRace && !spectator) {
      mine.position.set(me.x, 0, me.z);
      mine.rotation.y = me.rot;
      speed = 0;
    }
  }

  Object.entries(state.players).forEach(([id, p]) => {
    if (id !== socket.id) addOther(id, p);
  });

  updateUI(state);
});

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

    mine.position.x = THREE.MathUtils.clamp(mine.position.x, -55, 55);
    mine.position.z = THREE.MathUtils.clamp(mine.position.z, -45, 45);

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
    camera.position.lerp(new THREE.Vector3(0, 85, 0), 0.06);
    camera.lookAt(0, 0, 0);
    speed = 0;

  } else {
    speed = 0;
    camera.position.lerp(new THREE.Vector3(-38, 12, -23), 0.04);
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
