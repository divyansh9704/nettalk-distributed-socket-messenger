import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ROOMS = ['General', 'Tech Talk', 'Random'];

export default function LandingPage() {
  const [username, setUsername] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('General');
  const navigate = useNavigate();

  const handleJoin = (e) => {
    e.preventDefault();
    if (username.trim().length >= 3) {
      navigate('/chat', { state: { username: username.trim(), room: selectedRoom } });
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0f1117', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ display: 'flex', gap: '60px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '1100px', width: '100%' }}>
        
        {/* Left — Login Card */}
        <div style={{
          background: '#1e2130',
          border: '1px solid #2a2d3e',
          borderRadius: '16px',
          padding: '40px',
          width: '400px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
        }} className="animate-fade-in">

          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '8px' }}>
              <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                <circle cx="18" cy="18" r="16" stroke="#4f9cf9" strokeWidth="2" fill="none" />
                <circle cx="18" cy="10" r="3" fill="#4f9cf9" />
                <circle cx="10" cy="24" r="3" fill="#f97316" />
                <circle cx="26" cy="24" r="3" fill="#f97316" />
                <line x1="18" y1="13" x2="10" y2="21" stroke="#4f9cf9" strokeWidth="1.5" />
                <line x1="18" y1="13" x2="26" y2="21" stroke="#f97316" strokeWidth="1.5" />
                <line x1="10" y1="24" x2="26" y2="24" stroke="#2a2d3e" strokeWidth="1.5" />
              </svg>
              <h1 style={{ fontSize: '32px', fontWeight: '800', fontFamily: "'Space Grotesk', sans-serif", background: 'linear-gradient(135deg, #4f9cf9, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                NetTalk
              </h1>
            </div>
            <p style={{ color: '#94a3b8', fontSize: '14px', letterSpacing: '1px', textTransform: 'uppercase' }}>
              Distributed Socket Messenger
            </p>
          </div>

          <form onSubmit={handleJoin}>
            {/* Username */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                minLength={3}
                required
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: '#161824',
                  border: '1px solid #2a2d3e',
                  borderRadius: '10px',
                  color: '#e2e8f0',
                  fontSize: '15px',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => e.target.style.borderColor = '#4f9cf9'}
                onBlur={(e) => e.target.style.borderColor = '#2a2d3e'}
              />
              {username.length > 0 && username.length < 3 && (
                <p style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>Minimum 3 characters</p>
              )}
            </div>

            {/* Room Selector */}
            <div style={{ marginBottom: '28px' }}>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '8px', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Select Room
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {ROOMS.map((room) => (
                  <button
                    key={room}
                    type="button"
                    onClick={() => setSelectedRoom(room)}
                    style={{
                      flex: 1,
                      padding: '10px 8px',
                      borderRadius: '10px',
                      border: selectedRoom === room ? '1.5px solid #4f9cf9' : '1.5px solid #2a2d3e',
                      background: selectedRoom === room ? 'rgba(79, 156, 249, 0.12)' : '#161824',
                      color: selectedRoom === room ? '#4f9cf9' : '#94a3b8',
                      fontSize: '13px',
                      fontWeight: '500',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    {room}
                  </button>
                ))}
              </div>
            </div>

            {/* Join Button */}
            <button
              type="submit"
              disabled={username.trim().length < 3}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '10px',
                border: 'none',
                background: username.trim().length >= 3
                  ? 'linear-gradient(135deg, #4f9cf9, #3b82f6)'
                  : '#2a2d3e',
                color: username.trim().length >= 3 ? '#fff' : '#64748b',
                fontSize: '16px',
                fontWeight: '600',
                cursor: username.trim().length >= 3 ? 'pointer' : 'not-allowed',
                transition: 'all 0.3s',
                letterSpacing: '0.5px',
              }}
            >
              ⚡ Join Network
            </button>
          </form>

          {/* Footer */}
          <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '11px', color: '#64748b', lineHeight: '1.6' }}>
            Two socket layers active:<br />
            <span style={{ color: '#4f9cf9' }}>WebSocket (RFC 6455)</span> + <span style={{ color: '#f97316' }}>Raw TCP (RFC 793)</span>
          </p>
        </div>

        {/* Right — Network Architecture Diagram */}
        <div style={{ flex: '1', maxWidth: '520px', minWidth: '320px' }} className="animate-fade-in">
          <h3 style={{ fontSize: '14px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px', fontWeight: '600' }}>
            Network Architecture
          </h3>
          
          <div style={{
            background: '#161824',
            border: '1px solid #2a2d3e',
            borderRadius: '16px',
            padding: '32px 24px',
          }}>
            <svg viewBox="0 0 460 200" width="100%" height="auto">
              {/* Browser Node */}
              <rect x="10" y="70" width="110" height="60" rx="12" fill="#1e2130" stroke="#4f9cf9" strokeWidth="2" />
              <text x="65" y="95" textAnchor="middle" fill="#4f9cf9" fontSize="13" fontWeight="600" fontFamily="'Space Grotesk', sans-serif">Your Browser</text>
              <text x="65" y="115" textAnchor="middle" fill="#64748b" fontSize="10">Port: Dynamic</text>

              {/* Node.js Server Node */}
              <rect x="175" y="70" width="110" height="60" rx="12" fill="#1e2130" stroke="#a78bfa" strokeWidth="2" />
              <text x="230" y="95" textAnchor="middle" fill="#a78bfa" fontSize="13" fontWeight="600" fontFamily="'Space Grotesk', sans-serif">Node.js Server</text>
              <text x="230" y="115" textAnchor="middle" fill="#64748b" fontSize="10">Port: 3001</text>

              {/* Python Broker Node */}
              <rect x="340" y="70" width="110" height="60" rx="12" fill="#1e2130" stroke="#f97316" strokeWidth="2" />
              <text x="395" y="95" textAnchor="middle" fill="#f97316" fontSize="13" fontWeight="600" fontFamily="'Space Grotesk', sans-serif">Python Broker</text>
              <text x="395" y="115" textAnchor="middle" fill="#64748b" fontSize="10">Port: 9000</text>

              {/* WebSocket Arrow */}
              <line x1="120" y1="100" x2="175" y2="100" stroke="#4f9cf9" strokeWidth="2" strokeDasharray="6,3">
                <animate attributeName="stroke-dashoffset" from="0" to="-18" dur="1.5s" repeatCount="indefinite" />
              </line>
              <polygon points="172,95 180,100 172,105" fill="#4f9cf9" />
              
              {/* WebSocket Label */}
              <text x="148" y="88" textAnchor="middle" fill="#4f9cf9" fontSize="9" fontWeight="500">Socket.io</text>
              <text x="148" y="78" textAnchor="middle" fill="#4f9cf9" fontSize="9" fontWeight="500">WebSocket</text>

              {/* TCP Arrow */}
              <line x1="285" y1="100" x2="340" y2="100" stroke="#f97316" strokeWidth="2" strokeDasharray="6,3">
                <animate attributeName="stroke-dashoffset" from="0" to="-18" dur="1.5s" repeatCount="indefinite" />
              </line>
              <polygon points="337,95 345,100 337,105" fill="#f97316" />

              {/* TCP Label */}
              <text x="313" y="88" textAnchor="middle" fill="#f97316" fontSize="9" fontWeight="500">Raw TCP</text>
              <text x="313" y="78" textAnchor="middle" fill="#f97316" fontSize="9" fontWeight="500">Socket</text>

              {/* Legend */}
              <rect x="100" y="160" width="12" height="4" rx="2" fill="#4f9cf9" />
              <text x="118" y="165" fill="#94a3b8" fontSize="10">WebSocket (RFC 6455)</text>
              
              <rect x="260" y="160" width="12" height="4" rx="2" fill="#f97316" />
              <text x="278" y="165" fill="#94a3b8" fontSize="10">Raw TCP (RFC 793)</text>

              {/* Bidirectional arrows (return paths) */}
              <line x1="175" y1="108" x2="120" y2="108" stroke="#4f9cf9" strokeWidth="1" strokeDasharray="4,3" opacity="0.5">
                <animate attributeName="stroke-dashoffset" from="0" to="14" dur="1.5s" repeatCount="indefinite" />
              </line>
              <line x1="340" y1="108" x2="285" y2="108" stroke="#f97316" strokeWidth="1" strokeDasharray="4,3" opacity="0.5">
                <animate attributeName="stroke-dashoffset" from="0" to="14" dur="1.5s" repeatCount="indefinite" />
              </line>
            </svg>
          </div>

          <div style={{ marginTop: '16px', padding: '16px 20px', background: '#161824', border: '1px solid #2a2d3e', borderRadius: '12px' }}>
            <p style={{ fontSize: '12px', color: '#94a3b8', lineHeight: '1.7' }}>
              <strong style={{ color: '#e2e8f0' }}>How it works:</strong> Your messages travel through <strong>two distinct socket layers</strong>.
              First via <span style={{ color: '#4f9cf9', fontWeight: '600' }}>WebSocket</span> to the Node.js server,
              then over a <span style={{ color: '#f97316', fontWeight: '600' }}>raw TCP socket</span> to the Python broker for processing,
              and back the same way. Three separate processes, two protocols, one seamless experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
