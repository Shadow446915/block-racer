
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

function spawnPlayer(player, index) {
  player.x = -38;
  player.z = -5 + index * 2;
  player.rot = Math.PI / 2;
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

function checkLap(player, oldX, oldZ, x, z) {
  if (player.checkpoint === 0 && z > 12) {
    player.checkpoint = 1;
  } else if (player.checkpoint === 1 && x > 12) {
    player.checkpoint = 2;
  } else if (player.checkpoint === 2 && z < -12) {
    player.checkpoint = 3;
  } else if (
    player.checkpoint === 3 &&
    oldX > -34 &&
    x <= -34 &&
    z > -12 &&
    z < 12
  ) {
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
  // Aynı bağlantı kimliği varsa tekrar ekleme.
  if (players[socket.id]) return;

  const joiningDuringRace = phase === "racing";

  const player = {
    x: 0,
    z: 0,
    rot: 0,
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
    if (Math.abs(x) > 55 || Math.abs(z) > 45) return;

    const oldX = p.x;
    const oldZ = p.z;

    p.x = x;
    p.z = z;
    p.rot = rot;

    const completed = checkLap(p, oldX, oldZ, x, z);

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

