import { createPlayerObj } from "./engine.js";

export class P2PNetwork {
  constructor({ onStateUpdate, onActionReceived, onConnectedStatus }) {
    this.peer = null;
    this.isHost = false;
    this.hostConn = null;
    this.clientConns = {};
    this.myPeerId = null;
    this.onStateUpdate = onStateUpdate;
    this.onActionReceived = onActionReceived;
    this.onConnectedStatus = onConnectedStatus;
  }

  createRoom(name, role, gameState) {
    const code = "GTP-" + Math.floor(1000 + Math.random() * 9000);
    this.peer = new Peer(code);

    this.peer.on("open", (id) => {
      this.isHost = true;
      this.myPeerId = id;
      gameState.roomCode = id;
      gameState.players = [createPlayerObj(id, name, role)];
      this.onConnectedStatus(`Host: ${id}`, id, true);
      this.onStateUpdate(gameState);
    });

    this.peer.on("connection", (conn) => {
      conn.on("data", (msg) => {
        if (msg.type === "JOIN") {
          if (gameState.started) return conn.send({ type: "ERROR", message: "Game sudah dimulai!" });
          if (gameState.players.length >= 6) return conn.send({ type: "ERROR", message: "Room penuh (maks 6 pemain)!" });
          if (gameState.players.some(p => p.role === msg.role)) {
            return conn.send({ type: "ERROR", message: "Profesi tersebut sudah dipilih pemain lain!" });
          }
          this.clientConns[conn.peer] = conn;
          gameState.players.push(createPlayerObj(conn.peer, msg.name, msg.role));
          this.broadcast(gameState);
        } else if (msg.type === "ACTION") {
          this.onActionReceived(conn.peer, msg.action, msg.payload);
        }
      });
      conn.on("close", () => { delete this.clientConns[conn.peer]; });
    });
  }

  joinRoom(name, role, code, onRemoteState) {
    this.peer = new Peer();
    this.peer.on("open", (id) => {
      this.myPeerId = id;
      this.hostConn = this.peer.connect(code);
      this.hostConn.on("open", () => {
        this.onConnectedStatus(`Terhubung: ${code}`, code, false);
        this.hostConn.send({ type: "JOIN", name, role });
      });
      this.hostConn.on("data", (msg) => {
        if (msg.type === "STATE") onRemoteState(msg.state);
        else if (msg.type === "ERROR") alert(msg.message);
      });
    });
  }

  broadcast(gameState) {
    if (!this.isHost) return;
    Object.values(this.clientConns).forEach(c => c.send({ type: "STATE", state: gameState }));
    this.onStateUpdate(gameState);
  }

  sendAction(action, payload = {}) {
    if (this.isHost) {
      this.onActionReceived(this.myPeerId, action, payload);
    } else if (this.hostConn) {
      this.hostConn.send({ type: "ACTION", action, payload });
    }
  }
}