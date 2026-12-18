
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const players = {};

const TOTAL_LAPS = 3;
const COUNTDOWN = 5000;
const WAIT_TIME = 10000;

// Pist merkezi noktaları.
// game.js ile aynı sırada olmalı.
const TRACK = [
  [-70, 0],
  [-66, -24],
  [-52, -42],
  [-32, -48],
  [-12, -42],
  [2, -28],
  [22, -38],
  [43, -45],
  [62, -32],
  [70, -10],
  [65, 12],
  [72, 32],
  [54, 46],
  [32, 48],
  [15, 36],
  [-2, 48],
  [-25, 48],
  [-48, 38],
  [-65, 20]
];

const ROAD_LIMIT = 13;

let phase = "waiting";
let raceNumber = 0;
let winner = null;
let nextRaceAt = 0;
let countdownEndsAt = 0;
let raceTimer = null;

function playerCount() {
  return Object.keys(players).length;
}

function sendRaceState() {
  io.emit("raceState", {
    phase,
    raceNumber,
    winner,
    totalLaps: TOTAL_LAPS,
    playerCount: playerCount(),
    nextRaceAt,
    countdownEndsAt,
    players
  });
}

// Mesafe: nokta ile çizgi segmenti
function distanceToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;

  const lengthSquared = dx * dx + dz * dz;

  if (lengthSquared === 0) {
    return Math.hypot(px - ax, pz - az);
  }

  let t = ((px - ax) * dx + (pz - az) * dz) / lengthSquared;
  t = Math.max(0, Math.min(1, t));

  const closestX = ax + t * dx;
  const closestZ = az + t * dz;

  return Math.hypot(px - closestX, pz - closestZ);
}

function isOnTrack(x, z) {
  let minimum = Infinity;

  for (let i = 0; i < TRACK.length; i++) {
    const a = TRACK[i];
    const b = TRACK[(i + 1) % TRACK.length];

    const distance = distanceToSegment(
      x, z,
      a[0], a[1],
      b[0], b[1]
    );

    minimum = Math.min(minimum, distance);
  }

  return minimum <= ROAD_LIMIT;
}

function spawnPlayer(player, index) {
  player.x = -70;
  player.z = -4 + (index % 7) * 2;
  player.rot = -0.16;
  player.laps = 0;
  player.checkpoint = 0;
  player.spectator = false;
  player.finished = false;
}

function scheduleRace() {
  if (phase !== "waiting" || playerCount() === 0) return;

  phase = "countdown";
  countdownEndsAt = Date.now() + COUNTDOWN;

  sendRaceState();
  clearTimeout(raceTimer);

  raceTimer = setTimeout(() => {
    if (phase === "countdown" && playerCount() > 0) {
      startRace();
    } else {
      phase = "waiting";
      sendRaceState();
    }
  }, COUNTDOWN);
}

function startRace() {
  if (playerCount() === 0) {
    phase = "waiting";
    sendRaceState();
    return;
  }

  phase = "racing";
  raceNumber++;
  winner = null;
  nextRaceAt = 0;
  countdownEndsAt = 0;

  Object.values(players).forEach((player, index) => {
    spawnPlayer(player, index);
  });

  sendRaceState();
}

function finishRace(id) {
  if (phase !== "racing") return;

  phase = "intermission";
  winner = id;
  nextRaceAt = Date.now() + WAIT_TIME;

  sendRaceState();
  clearTimeout(raceTimer);

  raceTimer = setTimeout(() => {
    if (playerCount() > 0) {
      startRace();
    } else {
      phase = "waiting";
      winner = null;
      sendRaceState();
    }
  }, WAIT_TIME);
}

// Sırayla geçilmesi gereken kontrol noktaları
function checkCheckpoint(player, x, z) {
  if (player.checkpoint < TRACK.length - 1) {
    const target = TRACK[player.checkpoint + 1];

    const distance = Math.hypot(
      x - target[0],
      z - target[1]
    );

    if (distance < 13) {
      player.checkpoint++;
    }

    return false;
  }

  // Son kontrol noktasından sonra başlangıca dön.
  const start = TRACK[0];

  const distance = Math.hypot(
    x - start[0],
    z - start[1]
  );

  if (distance < 9) {
    player.laps++;
    player.checkpoint = 0;

    if (player.laps >= TOTAL_LAPS) {
      player.finished = true;
      return true;
    }
  }

  return false;
}

io.on("connection", socket => {
  if (players[socket.id]) return;

  const joiningDuringRace = phase === "racing";

  const player = {
    x: -70,
    z: -4,
    rot: -0.16,
    color: Math.floor(Math.random() * 0xffffff),
    laps: 0,
    checkpoint: 0,
    spectator: joiningDuringRace,
    finished: false
  };

  players[socket.id] = player;

  if (!joiningDuringRace && phase !== "intermission") {
    spawnPlayer(player, playerCount() - 1);
  }

  console.log("CONNECT:", socket.id, "TOTAL:", playerCount());

  socket.emit("players", players);

  socket.broadcast.emit("join", {
    id: socket.id,
    player
  });

  sendRaceState();

  if (phase === "waiting") {
    scheduleRace();
  }

  socket.on("move", data => {
    const p = players[socket.id];

    if (!p || phase !== "racing" || p.spectator || p.finished) return;
    if (!data) return;

    const { x, z, rot } = data;

    if (![x, z, rot].every(Number.isFinite)) return;

    if (Math.abs(x) > 110 || Math.abs(z) > 90) return;

    // Pist dışına çıkmayı engelle.
    if (!isOnTrack(x, z)) {
      socket.emit("positionCorrection", {
        x: p.x,
        z: p.z,
        rot: p.rot
      });
      return;
    }

    p.x = x;
    p.z = z;
    p.rot = rot;

    const completed = checkCheckpoint(p, x, z);

    socket.broadcast.emit("move", {
      id: socket.id,
      x,
      z,
      rot,
      laps: p.laps,
      finished: p.finished
    });

    if (completed) {
      finishRace(socket.id);
    }
  });

  socket.on("disconnect", () => {
    delete players[socket.id];

    console.log("DISCONNECT:", socket.id, "TOTAL:", playerCount());

    io.emit("leave", socket.id);

    if (playerCount() === 0) {
      clearTimeout(raceTimer);
      phase = "waiting";
      winner = null;
      nextRaceAt = 0;
      countdownEndsAt = 0;
    }

    sendRaceState();
  });
});

setInterval(sendRaceState, 500);

server.listen(process.env.PORT || 3000, () => {
  console.log("Block Racer running");
});

