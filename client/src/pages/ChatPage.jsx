import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import ChatWindow from '../components/ChatWindow';
import UserList from '../components/UserList';
import NetworkStats from '../components/NetworkStats';
import MessageJourney from '../components/MessageJourney';
import SocketEventLog from '../components/SocketEventLog';

const ROOMS = ['General', 'Tech Talk', 'Random'];
const SERVER_URL = 'http://localhost:3001';

export default function ChatPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { username, room: initialRoom } = location.state || {};

  const [socket, setSocket] = useState(null);
  const [currentRoom, setCurrentRoom] = useState(initialRoom || 'General');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [journeySteps, setJourneySteps] = useState([]);
  const [socketEvents, setSocketEvents] = useState([]);
  const [brokerOnline, setBrokerOnline] = useState(true);
  const [stats, setStats] = useState({
    totalMessages: 0,
    wsConnections: 0,
    brokerStatus: true,
    tcpRoundTrips: 0,
  });
  const [unreadCounts, setUnreadCounts] = useState({ 'General': 0, 'Tech Talk': 0, 'Random': 0 });

  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);

  // Redirect if no username
  useEffect(() => {
    if (!username) {
      navigate('/');
    }
  }, [username, navigate]);

  // Socket connection
  useEffect(() => {
    if (!username) return;

    const newSocket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      newSocket.emit('join_room', { username, room: currentRoom });
    });

    newSocket.on('room_history', (history) => {
      setMessages(history);
    });

    newSocket.on('new_message', (msg) => {
      setMessages(prev => [...prev, msg]);
      // Track unread for other rooms
      if (msg.room !== currentRoom) {
        setUnreadCounts(prev => ({
          ...prev,
          [msg.room]: (prev[msg.room] || 0) + 1
        }));
      }
    });

    newSocket.on('system_message', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    newSocket.on('online_users', (users) => {
      setOnlineUsers(users);
    });

    newSocket.on('network_stats', (s) => {
      setStats(s);
    });

    newSocket.on('broker_status', ({ connected }) => {
      setBrokerOnline(connected);
    });

    newSocket.on('journey_step', ({ step }) => {
      setJourneySteps(prev => {
        if (!prev.includes(step)) return [...prev, step];
        return prev;
      });
    });

    newSocket.on('socket_event', (event) => {
      setSocketEvents(prev => [...prev.slice(-50), event]);
    });

    newSocket.on('user_typing', ({ username: typingUser }) => {
      setTypingUsers(prev => {
        if (!prev.includes(typingUser)) return [...prev, typingUser];
        return prev;
      });
      // Auto-remove after 2.5s
      setTimeout(() => {
        setTypingUsers(prev => prev.filter(u => u !== typingUser));
      }, 2500);
    });

    newSocket.on('user_stop_typing', ({ username: typingUser }) => {
      setTypingUsers(prev => prev.filter(u => u !== typingUser));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [username]);

  // Send message
  const sendMessage = useCallback(() => {
    if (!inputText.trim() || !socket) return;

    // Reset journey
    setJourneySteps([]);

    socket.emit('chat_message', {
      username,
      room: currentRoom,
      text: inputText.trim(),
    });

    socket.emit('stop_typing', { room: currentRoom });
    setInputText('');
    inputRef.current?.focus();
  }, [inputText, socket, username, currentRoom]);

  // Room switch
  const switchRoom = useCallback((newRoom) => {
    if (newRoom === currentRoom || !socket) return;
    const oldRoom = currentRoom;
    socket.emit('switch_room', { username, oldRoom, newRoom });
    setCurrentRoom(newRoom);
    setMessages([]);
    setTypingUsers([]);
    setUnreadCounts(prev => ({ ...prev, [newRoom]: 0 }));
  }, [currentRoom, socket, username]);

  // Typing indicator
  const handleTyping = useCallback(() => {
    if (!socket) return;
    socket.emit('typing', { username, room: currentRoom });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { room: currentRoom });
    }, 2000);
  }, [socket, username, currentRoom]);

  if (!username) return null;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#0f1117' }}>
      {/* Broker offline banner */}
      {!brokerOnline && (
        <div style={{
          padding: '8px 16px',
          background: 'rgba(239, 68, 68, 0.15)',
          borderBottom: '1px solid rgba(239, 68, 68, 0.3)',
          textAlign: 'center',
          fontSize: '13px',
          color: '#ef4444',
          fontWeight: '600',
        }}>
          ⚠️ TCP Layer Offline — Running in fallback mode (WebSocket only)
        </div>
      )}
      {brokerOnline && stats.totalMessages > 0 && (
        <div style={{
          padding: '6px 16px',
          background: 'rgba(34, 197, 94, 0.08)',
          borderBottom: '1px solid rgba(34, 197, 94, 0.2)',
          textAlign: 'center',
          fontSize: '12px',
          color: '#22c55e',
          fontWeight: '500',
        }}>
          ✅ Both socket layers active — TCP + WebSocket
        </div>
      )}

      {/* Main 3-column layout */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        
        {/* LEFT PANEL */}
        <div style={{
          width: '260px',
          minWidth: '260px',
          borderRight: '1px solid #2a2d3e',
          background: '#161824',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
        }}>
          {/* Logo */}
          <div style={{
            padding: '16px 16px 12px',
            borderBottom: '1px solid #2a2d3e',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}>
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
              <circle cx="18" cy="18" r="16" stroke="#4f9cf9" strokeWidth="2" fill="none" />
              <circle cx="18" cy="10" r="3" fill="#4f9cf9" />
              <circle cx="10" cy="24" r="3" fill="#f97316" />
              <circle cx="26" cy="24" r="3" fill="#f97316" />
              <line x1="18" y1="13" x2="10" y2="21" stroke="#4f9cf9" strokeWidth="1.5" />
              <line x1="18" y1="13" x2="26" y2="21" stroke="#f97316" strokeWidth="1.5" />
            </svg>
            <span style={{
              fontSize: '20px',
              fontWeight: '800',
              fontFamily: "'Space Grotesk', sans-serif",
              background: 'linear-gradient(135deg, #4f9cf9, #a78bfa)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              NetTalk
            </span>
          </div>

          {/* Rooms */}
          <div style={{ padding: '16px' }}>
            <h3 style={{
              fontSize: '11px',
              fontWeight: '600',
              color: '#64748b',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              marginBottom: '8px'
            }}>
              Chat Rooms
            </h3>
            {ROOMS.map((room) => {
              const isActive = room === currentRoom;
              const unread = unreadCounts[room] || 0;
              return (
                <div
                  key={room}
                  onClick={() => switchRoom(room)}
                  className={`room-item ${isActive ? 'active' : ''}`}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    marginBottom: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderLeft: isActive ? '3px solid #4f9cf9' : '3px solid transparent',
                    background: isActive ? 'rgba(79, 156, 249, 0.1)' : 'transparent',
                  }}
                >
                  <span style={{
                    fontSize: '14px',
                    fontWeight: isActive ? '600' : '400',
                    color: isActive ? '#4f9cf9' : '#94a3b8',
                  }}>
                    # {room}
                  </span>
                  {!isActive && unread > 0 && (
                    <span className="badge" style={{
                      background: '#4f9cf9',
                      color: '#fff',
                    }}>
                      {unread}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Users */}
          <UserList users={onlineUsers} currentRoom={currentRoom} />

          {/* Stats */}
          <NetworkStats stats={stats} />

          {/* Visualizer Link */}
          <div style={{ padding: '12px 16px' }}>
            <Link
              to="/visualizer"
              state={{ username, room: currentRoom }}
              style={{
                display: 'block',
                padding: '10px',
                borderRadius: '8px',
                background: 'rgba(167, 139, 250, 0.1)',
                border: '1px solid rgba(167, 139, 250, 0.3)',
                color: '#a78bfa',
                textAlign: 'center',
                fontSize: '13px',
                fontWeight: '600',
                textDecoration: 'none',
                transition: 'all 0.2s',
              }}
            >
              🔗 Network Visualizer
            </Link>
          </div>

          {/* Network layers indicator */}
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid #2a2d3e',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '11px',
            color: '#64748b',
            marginTop: 'auto',
          }}>
            <span style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: '#4f9cf9',
              boxShadow: '0 0 6px #4f9cf9',
              display: 'inline-block',
              animation: 'pulseGlow 2s infinite',
            }} />
            <span style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: '#f97316',
              boxShadow: '0 0 6px #f97316',
              display: 'inline-block',
              animation: 'pulseGlow 2s infinite 0.5s',
            }} />
            <span>Network Layers Active</span>
          </div>
        </div>

        {/* CENTER PANEL */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <ChatWindow
            messages={messages}
            username={username}
            currentRoom={currentRoom}
            typingUsers={typingUsers}
          />

          {/* Input */}
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid #2a2d3e',
            background: '#161824',
            display: 'flex',
            gap: '10px',
          }}>
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                handleTyping();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Type a message..."
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: '10px',
                border: '1px solid #2a2d3e',
                background: '#0f1117',
                color: '#e2e8f0',
                fontSize: '14px',
              }}
              onFocus={(e) => e.target.style.borderColor = '#4f9cf9'}
              onBlur={(e) => e.target.style.borderColor = '#2a2d3e'}
            />
            <button
              onClick={sendMessage}
              disabled={!inputText.trim()}
              style={{
                padding: '12px 24px',
                borderRadius: '10px',
                border: 'none',
                background: inputText.trim() ? 'linear-gradient(135deg, #4f9cf9, #3b82f6)' : '#2a2d3e',
                color: inputText.trim() ? '#fff' : '#64748b',
                fontSize: '14px',
                fontWeight: '600',
                cursor: inputText.trim() ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
              }}
            >
              Send
            </button>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={{
          width: '280px',
          minWidth: '280px',
          borderLeft: '1px solid #2a2d3e',
          background: '#161824',
          overflowY: 'auto',
        }}>
          <MessageJourney activeSteps={journeySteps} />
          <div style={{ borderTop: '1px solid #2a2d3e' }} />
          <SocketEventLog events={socketEvents} />
        </div>
      </div>
    </div>
  );
}
