const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));

const players = {};

io.on("connection", socket => {
  players[socket.id] = { x: 0, z: 0, rot: 0, color: Math.floor(Math.random() * 0xffffff) };
  socket.emit("players", players);
  socket.broadcast.emit("join", { id: socket.id, player: players[socket.id] });

  socket.on("move", data => {
    if (!players[socket.id]) return;
    const { x, z, rot } = data;
    if (![x, z, rot].every(Number.isFinite)) return;
    players[socket.id] = { ...players[socket.id], x, z, rot };
    socket.broadcast.emit("move", { id: socket.id, x, z, rot });
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
    io.emit("leave", socket.id);
  });
});

server.listen(process.env.PORT || 3000, () => console.log("Block Racer running"));
