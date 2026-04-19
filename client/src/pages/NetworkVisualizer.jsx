import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';

const SERVER_URL = 'http://localhost:3001';

export default function NetworkVisualizer() {
  const location = useLocation();
  const { username, room } = location.state || {};

  const [stats, setStats] = useState({
    totalMessages: 0,
    wsConnections: 0,
    brokerStatus: true,
    tcpRoundTrips: 0,
  });
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [pulsingEdge, setPulsingEdge] = useState(null); // 'ws' | 'tcp'
  const [messageCountWS, setMessageCountWS] = useState(0);
  const [messageCountTCP, setMessageCountTCP] = useState(0);
  const [packets, setPackets] = useState([]);

  useEffect(() => {
    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] });

    socket.on('network_stats', (s) => setStats(s));
    socket.on('online_users', (users) => setOnlineUsers(users));

    socket.on('socket_event', (event) => {
      if (event.type === 'ws') {
        setPulsingEdge('ws');
        setMessageCountWS(prev => prev + 1);
        // Add packet animation
        setPackets(prev => [...prev, { id: Date.now(), type: 'ws' }]);
      } else {
        setPulsingEdge('tcp');
        setMessageCountTCP(prev => prev + 1);
        setPackets(prev => [...prev, { id: Date.now(), type: 'tcp' }]);
      }
      setTimeout(() => setPulsingEdge(null), 800);
      // Cleanup old packets
      setTimeout(() => {
        setPackets(prev => prev.slice(-5));
      }, 2000);
    });

    return () => socket.disconnect();
  }, []);

  const browserNodes = onlineUsers.length > 0
    ? onlineUsers.slice(0, 5)
    : [{ id: 'demo', username: username || 'You' }];

  return (
    <div style={{ minHeight: '100vh', background: '#0f1117', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar */}
      <div style={{
        padding: '12px 24px',
        borderBottom: '1px solid #2a2d3e',
        background: '#161824',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <Link
          to="/chat"
          state={{ username, room }}
          style={{
            color: '#4f9cf9',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          ← Back to Chat
        </Link>

        {/* Stats bar */}
        <div style={{ display: 'flex', gap: '24px', fontSize: '13px' }}>
          <span style={{ color: '#94a3b8' }}>
            Total Messages: <strong style={{ color: '#e2e8f0' }}>{stats.totalMessages}</strong>
          </span>
          <span style={{ color: '#94a3b8' }}>
            WebSocket Events: <strong style={{ color: '#4f9cf9' }}>{messageCountWS}</strong>
          </span>
          <span style={{ color: '#94a3b8' }}>
            TCP Round Trips: <strong style={{ color: '#f97316' }}>{messageCountTCP}</strong>
          </span>
          <span style={{ color: '#94a3b8' }}>
            Broker:{' '}
            <strong style={{ color: stats.brokerStatus ? '#22c55e' : '#ef4444' }}>
              {stats.brokerStatus ? 'Online' : 'Offline'}
            </strong>
          </span>
        </div>
      </div>

      {/* Visualization */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
        <svg viewBox="0 0 800 500" width="100%" height="auto" style={{ maxWidth: '900px' }}>
          <defs>
            <filter id="glowBlue">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="glowOrange">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Node.js Server — Center */}
          <circle cx="400" cy="250" r="50" fill="#1e2130" stroke="#a78bfa" strokeWidth="3" />
          <text x="400" y="245" textAnchor="middle" fill="#a78bfa" fontSize="13" fontWeight="700" fontFamily="'Space Grotesk', sans-serif">Node.js</text>
          <text x="400" y="262" textAnchor="middle" fill="#94a3b8" fontSize="10">Server :3001</text>

          {/* Python Broker — Right */}
          <circle cx="680" cy="250" r="45" fill="#1e2130" stroke="#f97316" strokeWidth="3" />
          <text x="680" y="245" textAnchor="middle" fill="#f97316" fontSize="12" fontWeight="700" fontFamily="'Space Grotesk', sans-serif">Python</text>
          <text x="680" y="262" textAnchor="middle" fill="#94a3b8" fontSize="10">Broker :9000</text>

          {/* TCP Edge: Node.js → Python */}
          <line
            x1="450" y1="250" x2="635" y2="250"
            stroke="#f97316"
            strokeWidth={pulsingEdge === 'tcp' ? 4 : 2}
            strokeDasharray="8,4"
            opacity={pulsingEdge === 'tcp' ? 1 : 0.6}
            filter={pulsingEdge === 'tcp' ? 'url(#glowOrange)' : undefined}
          >
            <animate attributeName="stroke-dashoffset" from="0" to="-24" dur="1s" repeatCount="indefinite" />
          </line>
          <text x="542" y="240" textAnchor="middle" fill="#f97316" fontSize="10" fontWeight="500">Raw TCP Socket</text>
          <text x="542" y="270" textAnchor="middle" fill="#64748b" fontSize="9">msgs: {messageCountTCP}</text>

          {/* Browser Nodes — Left */}
          {browserNodes.map((user, i) => {
            const totalNodes = browserNodes.length;
            const spacing = Math.min(80, 300 / totalNodes);
            const startY = 250 - ((totalNodes - 1) * spacing) / 2;
            const y = startY + i * spacing;
            const x = 120;

            return (
              <g key={user.id}>
                {/* Browser circle */}
                <circle cx={x} cy={y} r="32" fill="#1e2130" stroke="#4f9cf9" strokeWidth="2" />
                <text x={x} y={y - 5} textAnchor="middle" fill="#4f9cf9" fontSize="10" fontWeight="600">🌐</text>
                <text x={x} y={y + 12} textAnchor="middle" fill="#94a3b8" fontSize="9">
                  {user.username.length > 8 ? user.username.slice(0, 7) + '…' : user.username}
                </text>

                {/* WS Edge */}
                <line
                  x1={x + 32} y1={y} x2={350} y2={250}
                  stroke="#4f9cf9"
                  strokeWidth={pulsingEdge === 'ws' ? 3 : 1.5}
                  strokeDasharray="6,3"
                  opacity={pulsingEdge === 'ws' ? 1 : 0.4}
                  filter={pulsingEdge === 'ws' ? 'url(#glowBlue)' : undefined}
                >
                  <animate attributeName="stroke-dashoffset" from="0" to="-18" dur="1.5s" repeatCount="indefinite" />
                </line>
              </g>
            );
          })}

          {/* WebSocket label */}
          <text x="250" y="180" textAnchor="middle" fill="#4f9cf9" fontSize="10" fontWeight="500">WebSocket</text>
          <text x="250" y="195" textAnchor="middle" fill="#64748b" fontSize="9">msgs: {messageCountWS}</text>

          {/* Legend */}
          <g transform="translate(250, 440)">
            <rect x="0" y="0" width="14" height="4" rx="2" fill="#4f9cf9" />
            <text x="20" y="5" fill="#94a3b8" fontSize="11">WebSocket Connection (RFC 6455)</text>
            
            <rect x="250" y="0" width="14" height="4" rx="2" fill="#f97316" />
            <text x="270" y="5" fill="#94a3b8" fontSize="11">Raw TCP Socket (RFC 793)</text>
          </g>

          {/* Packet animations */}
          {packets.slice(-3).map(pkt => (
            <circle
              key={pkt.id}
              r="4"
              fill={pkt.type === 'ws' ? '#4f9cf9' : '#f97316'}
              opacity="0.9"
            >
              {pkt.type === 'tcp' ? (
                <>
                  <animate attributeName="cx" from="450" to="635" dur="0.8s" fill="freeze" />
                  <animate attributeName="cy" values="250;250" dur="0.8s" />
                  <animate attributeName="opacity" values="1;1;0" dur="0.8s" fill="freeze" />
                </>
              ) : (
                <>
                  <animate attributeName="cx" from="152" to="350" dur="0.8s" fill="freeze" />
                  <animate attributeName="cy" from="250" to="250" dur="0.8s" />
                  <animate attributeName="opacity" values="1;1;0" dur="0.8s" fill="freeze" />
                </>
              )}
            </circle>
          ))}
        </svg>
      </div>
    </div>
  );
}
