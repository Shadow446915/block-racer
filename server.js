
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
const START_DELAY = 8000;

let phase = "waiting";
let raceNumber = 0;
let winner = null;
let raceStartedAt = 0;
let nextRaceAt = Date.now() + START_DELAY;

function spawnPlayer(player, index) {
  player.x = -29 + ((index % 3) - 1) * 2.5;
  player.z = -5 - Math.floor(index / 3) * 2.5;
  player.rot = Math.PI;
  player.laps = 0;
  player.checkpoint = 0;
  player.spectator = false;
  player.finished = false;
  player.previousZ = player.z;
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

function finishRace(name) {
  if (phase !== "racing") return;

  phase = "intermission";
  winner = name;
  nextRaceAt = Date.now() + WAIT_TIME;

  sendRaceState();

  setTimeout(startRace, WAIT_TIME);
}

io.on("connection", socket => {
  const player = {
    x: 0,
    z: 0,
    rot: 0,
    color: Math.floor(Math.random() * 0xffffff),
    laps: 0,
    checkpoint: 0,
    spectator: phase === "racing",
    finished: false,
    previousZ: 0
  };

  players[socket.id] = player;

  if (!player.spectator) {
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

    const oldZ = p.previousZ;

    p.x = x;
    p.z = z;
    p.rot = rot;
    p.previousZ = z;

    // Checkpoint 1: upper part of the track
    if (p.checkpoint === 0 && z > 12) {
      p.checkpoint = 1;
    }

    // Checkpoint 2: right part
    else if (p.checkpoint === 1 && x > 12) {
      p.checkpoint = 2;
    }

    // Checkpoint 3: lower part
    else if (p.checkpoint === 2 && z < -12) {
      p.checkpoint = 3;
    }

    // Complete a lap at the start line
    else if (
      p.checkpoint === 3 &&
      oldZ < 0 &&
      z >= 0 &&
      x < -22
    ) {
      p.laps++;
      p.checkpoint = 0;

      if (p.laps >= TOTAL_LAPS) {
        p.finished = true;
        finishRace(socket.id);
      }
    }

    socket.broadcast.emit("move", {
      id: socket.id,
      x,
      z,
      rot,
      laps: p.laps,
      finished: p.finished
    });
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
    io.emit("leave", socket.id);
    sendRaceState();
  });
});

// Send race information periodically
setInterval(sendRaceState, 500);

// Start the first race
setTimeout(startRace, START_DELAY);

server.listen(process.env.PORT || 3000, () => {
  console.log("Block Racer running");
});
