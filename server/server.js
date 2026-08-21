/**
 * NetTalk — Node.js WebSocket + TCP Bridge Server
 * =================================================
 * 
 * This server acts as the central hub:
 * - LAYER 1: Connects to Python TCP Broker on port 9000 via raw TCP sockets
 * - LAYER 2: Serves WebSocket connections to React clients via Socket.io
 * 
 * Every chat message flows:  Client → WebSocket → Node.js → TCP → Python Broker → TCP → Node.js → WebSocket → All Clients
 * 
 * Ports:
 *   HTTP + WebSocket: 3001
 *   TCP to Broker: 9000
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const net = require('net');
const cors = require('cors');
const chalk = require('chalk');

// ─── Configuration ─────────────────────────────────────────
const HTTP_PORT = 3001;
const BROKER_HOST = process.env.BROKER_HOST || '127.0.0.1';
const BROKER_PORT = 9000;
const RECONNECT_INTERVAL = 5000;
const MAX_HISTORY = 50;

// ─── State ─────────────────────────────────────────────────
let brokerSocket = null;
let brokerConnected = false;
let pendingCallbacks = new Map(); // id → callback
let totalMessages = 0;
let tcpRoundTrips = 0;
const startTime = Date.now();

// Room message history
const roomHistory = {
  'General': [],
  'Tech Talk': [],
  'Random': []
};

// Online users: socketId → { username, room }
const onlineUsers = new Map();

// ─── Express & Socket.io Setup ─────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// ─── REST Endpoints ────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: Math.floor((Date.now() - startTime) / 1000) });
});

app.get('/stats', (req, res) => {
  res.json({
    wsConnections: io.engine.clientsCount,
    brokerStatus: brokerConnected,
    totalMessages,
    tcpRoundTrips,
    uptime: Math.floor((Date.now() - startTime) / 1000)
  });
});

// ─── TCP Broker Connection ─────────────────────────────────

function logTCP(direction, msg) {
  const now = new Date().toLocaleTimeString('en-US', { hour12: false });
  const color = direction === 'OUT' ? chalk.hex('#f97316') : chalk.hex('#f97316').bold;
  const arrow = direction === 'OUT' ? '→' : '←';
  console.log(`  ${chalk.dim(now)}  ${color(`[TCP ${direction}]`)} ${arrow} ${msg}`);
}

function logWS(direction, msg) {
  const now = new Date().toLocaleTimeString('en-US', { hour12: false });
  const color = direction === 'OUT' ? chalk.hex('#4f9cf9') : chalk.hex('#4f9cf9').bold;
  const arrow = direction === 'IN' ? '→' : '←';
  console.log(`  ${chalk.dim(now)}  ${color(`[WS ${direction}]`)} ${arrow} ${msg}`);
}

function logSystem(msg) {
  const now = new Date().toLocaleTimeString('en-US', { hour12: false });
  console.log(`  ${chalk.dim(now)}  ${chalk.green.bold('[SYSTEM]')} ${msg}`);
}

// Length-prefixed protocol helpers
function sendToBroker(data) {
  if (!brokerSocket || !brokerConnected) return false;
  try {
    const payload = Buffer.from(JSON.stringify(data), 'utf-8');
    const lengthBuf = Buffer.alloc(4);
    lengthBuf.writeUInt32BE(payload.length, 0);
    brokerSocket.write(Buffer.concat([lengthBuf, payload]));
    return true;
  } catch (err) {
    console.error(chalk.red(`  [TCP ERROR] Failed to send: ${err.message}`));
    return false;
  }
}

let tcpBuffer = Buffer.alloc(0);

function connectToBroker() {
  if (brokerSocket) {
    brokerSocket.destroy();
  }

  tcpBuffer = Buffer.alloc(0);
  brokerSocket = new net.Socket();

  brokerSocket.connect(BROKER_PORT, BROKER_HOST, () => {
    brokerConnected = true;
    logSystem(`Connected to Python Broker on port ${BROKER_PORT}`);
    io.emit('broker_status', { connected: true });
  });

  brokerSocket.on('data', (chunk) => {
    tcpBuffer = Buffer.concat([tcpBuffer, chunk]);

    // Process all complete messages in buffer
    while (tcpBuffer.length >= 4) {
      const msgLen = tcpBuffer.readUInt32BE(0);
      if (tcpBuffer.length < 4 + msgLen) break; // wait for more data

      const payload = tcpBuffer.slice(4, 4 + msgLen);
      tcpBuffer = tcpBuffer.slice(4 + msgLen);

      try {
        const msg = JSON.parse(payload.toString('utf-8'));
        tcpRoundTrips++;

        const latency = msg.client_timestamp
          ? Date.now() - new Date(msg.client_timestamp).getTime()
          : 0;

        logTCP('IN', `Broker response received (${latency}ms)`);

        // Resolve pending callback
        const cb = pendingCallbacks.get(msg.id);
        if (cb) {
          cb(msg, latency);
          pendingCallbacks.delete(msg.id);
        }
      } catch (err) {
        console.error(chalk.red(`  [TCP ERROR] Parse error: ${err.message}`));
      }
    }
  });

  brokerSocket.on('error', (err) => {
    if (brokerConnected) {
      logSystem(chalk.red(`TCP Broker connection error: ${err.message}`));
    }
  });

  brokerSocket.on('close', () => {
    if (brokerConnected) {
      logSystem(chalk.yellow('TCP Broker disconnected. Retrying in 5s...'));
      brokerConnected = false;
      io.emit('broker_status', { connected: false });
    }
    setTimeout(connectToBroker, RECONNECT_INTERVAL);
  });
}

// ─── Socket.io WebSocket Handling ──────────────────────────

io.on('connection', (socket) => {
  logWS('IN', `New WebSocket connection: ${socket.id}`);

  socket.on('join_room', ({ username, room }) => {
    socket.username = username;
    socket.currentRoom = room;

    socket.join(room);
    onlineUsers.set(socket.id, { username, room });

    logWS('IN', `${username} joined room: ${room}`);

    // Send room history
    const history = roomHistory[room] || [];
    socket.emit('room_history', history);

    // Notify room
    const systemMsg = {
      id: `sys-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      type: 'system',
      text: `${username} joined ${room}`,
      room,
      timestamp: new Date().toISOString()
    };
    io.to(room).emit('system_message', systemMsg);

    // Broadcast updated user list
    broadcastUsers();
    broadcastStats();
  });

  socket.on('switch_room', ({ username, oldRoom, newRoom }) => {
    socket.leave(oldRoom);
    socket.join(newRoom);
    socket.currentRoom = newRoom;
    onlineUsers.set(socket.id, { username, room: newRoom });

    logWS('IN', `${username} switched from ${oldRoom} to ${newRoom}`);

    // Leave notification in old room
    io.to(oldRoom).emit('system_message', {
      id: `sys-${Date.now()}-a`,
      type: 'system',
      text: `${username} left ${oldRoom}`,
      room: oldRoom,
      timestamp: new Date().toISOString()
    });

    // Send new room history
    socket.emit('room_history', roomHistory[newRoom] || []);

    // Join notification in new room
    io.to(newRoom).emit('system_message', {
      id: `sys-${Date.now()}-b`,
      type: 'system',
      text: `${username} joined ${newRoom}`,
      room: newRoom,
      timestamp: new Date().toISOString()
    });

    broadcastUsers();
  });

  socket.on('chat_message', (data) => {
    totalMessages++;
    const msgId = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const message = {
      id: msgId,
      username: data.username,
      room: data.room,
      text: data.text,
      client_timestamp: new Date().toISOString()
    };

    logWS('IN', `Message from ${data.username} in ${data.room}`);

    // Emit journey step 1 to sender
    socket.emit('journey_step', { step: 1, msgId });

    // Emit socket event log
    io.emit('socket_event', {
      type: 'ws',
      text: `[WS] Message received from ${data.username}`
    });

    if (brokerConnected) {
      // Send to TCP broker
      const sent = sendToBroker(message);
      if (sent) {
        logTCP('OUT', `Forwarded to Python broker :${BROKER_PORT}`);

        // Emit journey step 2
        socket.emit('journey_step', { step: 2, msgId });

        io.emit('socket_event', {
          type: 'tcp',
          text: `[TCP] Forwarded to broker :${BROKER_PORT}`
        });

        // Register callback for broker response
        pendingCallbacks.set(msgId, (enrichedMsg, latency) => {
          // Step 3
          socket.emit('journey_step', { step: 3, msgId });
          io.emit('socket_event', {
            type: 'tcp',
            text: `[TCP] Broker acknowledged`
          });

          // Build final message
          const finalMsg = {
            ...enrichedMsg,
            latency,
            delivered_via: 'tcp+ws'
          };

          // Store in history
          addToHistory(data.room, finalMsg);

          // Step 4 — broadcast
          const clientCount = io.sockets.adapter.rooms.get(data.room)?.size || 0;
          logWS('OUT', `Broadcast to ${clientCount} clients in ${data.room}`);

          io.to(data.room).emit('new_message', finalMsg);

          socket.emit('journey_step', { step: 4, msgId });
          io.emit('socket_event', {
            type: 'ws',
            text: `[WS] Broadcast to ${clientCount} clients`
          });

          broadcastStats();
        });

        // Timeout fallback for broker response
        setTimeout(() => {
          if (pendingCallbacks.has(msgId)) {
            pendingCallbacks.delete(msgId);
            logSystem(chalk.yellow('Broker response timeout, using fallback'));
            fallbackBroadcast(data.room, message, socket);
          }
        }, 5000);

      } else {
        fallbackBroadcast(data.room, message, socket);
      }
    } else {
      // Broker offline — fallback
      logSystem(chalk.yellow('Broker offline, using WebSocket fallback'));
      fallbackBroadcast(data.room, message, socket);
    }
  });

  socket.on('typing', ({ username, room }) => {
    socket.to(room).emit('user_typing', { username });
  });

  socket.on('stop_typing', ({ room }) => {
    socket.to(room).emit('user_stop_typing', { username: socket.username });
  });

  socket.on('disconnect', () => {
    const user = onlineUsers.get(socket.id);
    if (user) {
      logWS('IN', `${user.username} disconnected`);
      io.to(user.room).emit('system_message', {
        id: `sys-${Date.now()}`,
        type: 'system',
        text: `${user.username} left the chat`,
        room: user.room,
        timestamp: new Date().toISOString()
      });
      onlineUsers.delete(socket.id);
      broadcastUsers();
      broadcastStats();
    }
  });
});

function fallbackBroadcast(room, message, socket) {
  const finalMsg = {
    ...message,
    broker_processed: false,
    delivered_via: 'ws-only',
    latency: 0
  };
  addToHistory(room, finalMsg);
  io.to(room).emit('new_message', finalMsg);

  socket.emit('journey_step', { step: 4, msgId: message.id });
  io.emit('socket_event', {
    type: 'ws',
    text: `[WS] Direct broadcast (TCP fallback)`
  });

  broadcastStats();
}

function addToHistory(room, msg) {
  if (!roomHistory[room]) roomHistory[room] = [];
  roomHistory[room].push(msg);
  if (roomHistory[room].length > MAX_HISTORY) {
    roomHistory[room].shift();
  }
}

function broadcastUsers() {
  const users = [];
  for (const [id, data] of onlineUsers) {
    users.push({ id, ...data });
  }
  io.emit('online_users', users);
}

function broadcastStats() {
  io.emit('network_stats', {
    wsConnections: io.engine.clientsCount,
    brokerStatus: brokerConnected,
    totalMessages,
    tcpRoundTrips,
    uptime: Math.floor((Date.now() - startTime) / 1000)
  });
}

// ─── Start Server ──────────────────────────────────────────

server.listen(HTTP_PORT, () => {
  console.log('');
  console.log(chalk.hex('#4f9cf9').bold('  ╔═══════════════════════════════════════════════╗'));
  console.log(chalk.hex('#4f9cf9').bold('  ║                                               ║'));
  console.log(chalk.hex('#4f9cf9').bold('  ║   NetTalk — Node.js Server                    ║'));
  console.log(chalk.hex('#4f9cf9').bold('  ║   HTTP + WebSocket: Port ' + HTTP_PORT + '                 ║'));
  console.log(chalk.hex('#4f9cf9').bold('  ║   Protocol: WebSocket (RFC 6455)               ║'));
  console.log(chalk.hex('#4f9cf9').bold('  ║                                               ║'));
  console.log(chalk.hex('#4f9cf9').bold('  ╚═══════════════════════════════════════════════╝'));
  console.log('');
  logSystem(`HTTP server running on port ${HTTP_PORT}`);
  logSystem(`WebSocket server ready (Socket.io)`);
  logSystem(`Connecting to TCP Broker on port ${BROKER_PORT}...`);
  console.log('');
  connectToBroker();
});
