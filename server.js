
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const players = {};

const TOTAL_LAPS = 3;
const WAIT_TIME = 10000;
const START_DELAY = 3000;

let phase = "waiting";
let raceNumber = 0;
let winner = null;
let raceStartedAt = 0;
let nextRaceAt = 0;

function spawnPlayer(player, index) {
  player.x = -29;
  player.z = -5 - index * 2.5;
  player.rot = Math.PI / 2;
  player.laps = 0;
  player.checkpoint = 0;
  player.spectator = false;
  player.finished = false;
  player.previousX = player.x;
}

function sendRaceState() {
  io.emit("raceState", {
    phase,
    raceNumber,
    winner,
    totalLaps: TOTAL_LAPS,
    nextRaceAt,
    raceStartedAt,
    players
  });
}

function startRace() {
  if (Object.keys(players).length === 0) {
    phase = "waiting";
    nextRaceAt = Date.now() + START_DELAY;
    setTimeout(startRace, START_DELAY);
    return;
  }

  phase = "racing";
  raceNumber++;
  winner = null;
  raceStartedAt = Date.now();
  nextRaceAt = 0;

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

  setTimeout(startRace, WAIT_TIME);
}

// Check race progress
function checkLap(player, oldX, oldZ, x, z) {
  // Checkpoints around the oval track
  if (player.checkpoint === 0 && z > 12) {
    player.checkpoint = 1;
  } else if (player.checkpoint === 1 && x > 12) {
    player.checkpoint = 2;
  } else if (player.checkpoint === 2 && z < -12) {
    player.checkpoint = 3;
  } else if (
    player.checkpoint === 3 &&
    oldX < -22 &&
    x >= -22 &&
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
  const joiningDuringRace = phase === "racing";

  const player = {
    x: 0,
    z: 0,
    rot: 0,
    color: Math.floor(Math.random() * 0xffffff),
    laps: 0,
    checkpoint: 0,
    spectator: joiningDuringRace,
    finished: false,
    previousX: 0,
    previousZ: 0
  };

  players[socket.id] = player;

  if (!joiningDuringRace && phase !== "intermission") {
    spawnPlayer(player, Object.keys(players).length - 1);
  }

  socket.emit("players", players);
  socket.broadcast.emit("join", {
    id: socket.id,
    player
  });

  sendRaceState();

  socket.on("move", data => {
    const p = players[socket.id];

    if (!p || phase !== "racing" || p.spectator || p.finished) return;

    const { x, z, rot } = data;

    if (![x, z, rot].every(Number.isFinite)) return;
    if (Math.abs(x) > 40 || Math.abs(z) > 40) return;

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

    io.emit("leave", socket.id);
    sendRaceState();

    // If nobody is playing, wait for the next player
    if (Object.keys(players).length === 0) {
      phase = "waiting";
      winner = null;
      nextRaceAt = Date.now() + START_DELAY;
    }
  });
});

// Start the first race automatically
setTimeout(startRace, START_DELAY);

// Keep clients updated
setInterval(sendRaceState, 500);

server.listen(process.env.PORT || 3000, () => {
  console.log("Block Racer running");
});
