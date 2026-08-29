<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=soft&color=timeAuto&height=200&section=header&text=Nettalk%20Distributed%20Socket%20Messenger&fontSize=35&animation=fadeIn&fontAlignY=40" width="100%" />
</div>

# 🔗 NetTalk — Distributed Socket Messenger

A real-time chat application demonstrating **two distinct socket layers** working simultaneously: **WebSocket (RFC 6455)** for client-server communication and **Raw TCP (RFC 793)** for backend-to-backend distributed messaging.

## Architecture

```
┌──────────┐    WebSocket     ┌──────────────┐     Raw TCP      ┌───────────────┐
│  Browser  │◄──────────────►│  Node.js      │◄──────────────►│  Python Broker  │
│  (React)  │   Port 3001    │  Server       │   Port 9000    │  (socket lib)   │
│           │   Socket.io    │  Express      │   native net   │  Pure Python    │
└──────────┘                 └──────────────┘                 └───────────────┘
     LAYER 2: WebSocket                           LAYER 1: Raw TCP
```

Every chat message flows through **both socket layers**:
```
User → WebSocket → Node.js → TCP → Python Broker → TCP → Node.js → WebSocket → All Clients
```

## How to Run

Open **3 separate terminals**:

### Terminal 1 — Python TCP Broker
```bash
cd broker
python broker.py
```

### Terminal 2 — Node.js Server  
```bash
cd server
npm install
node server.js
```

### Terminal 3 — React Client
```bash
cd client
npm install
npm run dev
```

Then open **http://localhost:5173** in your browser.

## Port Reference

| Service        | Port | Protocol            |
|---------------|------|---------------------|
| React Client   | 5173 | HTTP (Vite dev)     |
| Node.js Server | 3001 | HTTP + WebSocket    |
| Python Broker  | 9000 | Raw TCP             |

## Socket Layers Explained

### Layer 1 — Raw TCP Socket (Orange in UI)
The Python broker listens on port 9000 using Python's native `socket` library. The Node.js server connects using Node's `net` module. Messages are serialized as length-prefixed JSON and sent over a persistent TCP connection. This simulates how real distributed systems communicate internally between microservices.

### Layer 2 — WebSocket (Blue in UI)  
React clients connect to the Node.js server via Socket.io WebSockets on port 3001. This provides real-time bidirectional communication for chat messages, typing indicators, presence updates, and live network stats. WebSocket is built on top of TCP but adds framing, connection management, and the ability to push from server to client.

## Tech Stack

- **Frontend**: React.js + Tailwind CSS + React Router
- **Backend**: Node.js + Express + Socket.io  
- **Broker**: Python (native `socket` library only — zero pip installs)
- **Storage**: In-memory (last 50 messages per room)
- **Auth**: Simple username input (no auth library)

## Features

- 🔵 **WebSocket Layer**: Real-time messaging via Socket.io
- 🟠 **TCP Layer**: Message broker using raw TCP sockets
- 📊 **Message Journey**: Live 4-step trace of each message's path
- 🌐 **Network Visualizer**: Animated SVG network graph
- 💬 **Multi-room Chat**: General, Tech Talk, Random
- 👥 **Live Presence**: Online users with green indicators
- ⌨️ **Typing Indicators**: Real-time typing status
- 🔄 **Broker Failover**: Graceful fallback when TCP broker goes offline
- 📈 **Network Stats**: Live connection counts, broker status, latency
- 📝 **Socket Event Log**: Color-coded live feed of WS/TCP events

## Color Coding (Consistent Throughout)

| Color  | Meaning              |
|--------|----------------------|
| 🔵 Blue   | WebSocket (RFC 6455) |
| 🟠 Orange | Raw TCP (RFC 793)    |
| 🟢 Green  | Online / Success     |
| 🔴 Red    | Offline / Error      |
