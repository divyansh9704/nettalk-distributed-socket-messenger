import { useRef, useEffect } from 'react';
import MessageBubble from './MessageBubble';

export default function ChatWindow({ messages, username, currentRoom, typingUsers }) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const roomMembers = '—';

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      background: '#0f1117',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid #2a2d3e',
        background: '#161824',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}>
        <span style={{ fontSize: '18px' }}>💬</span>
        <div>
          <h2 style={{
            fontSize: '16px',
            fontWeight: '700',
            color: '#e2e8f0',
            fontFamily: "'Space Grotesk', sans-serif"
          }}>
            {currentRoom}
          </h2>
        </div>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 0',
      }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
            <p style={{ fontSize: '14px' }}>No messages yet. Say hello! 👋</p>
            <p style={{ fontSize: '12px', marginTop: '4px' }}>
              Messages travel via <span style={{ color: '#4f9cf9' }}>WebSocket</span> → <span style={{ color: '#f97316' }}>TCP</span> → <span style={{ color: '#4f9cf9' }}>WebSocket</span>
            </p>
          </div>
        )}
        {messages.map((msg) => {
          if (msg.type === 'system') {
            return (
              <div
                key={msg.id}
                className="animate-fade-in"
                style={{
                  textAlign: 'center',
                  padding: '6px 12px',
                  fontSize: '12px',
                  color: '#64748b',
                  fontStyle: 'italic',
                }}
              >
                {msg.text} • {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('en-US', { hour12: false }) : ''}
              </div>
            );
          }
          return (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.username === username}
            />
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicator */}
      {typingUsers.length > 0 && (
        <div style={{
          padding: '6px 20px',
          fontSize: '12px',
          color: '#94a3b8',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}>
          <span>{typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing</span>
          <span className="typing-dot"></span>
          <span className="typing-dot"></span>
          <span className="typing-dot"></span>
        </div>
      )}
    </div>
  );
}
