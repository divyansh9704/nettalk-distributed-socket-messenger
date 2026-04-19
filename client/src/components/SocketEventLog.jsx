import { useRef, useEffect } from 'react';

export default function SocketEventLog({ events }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  return (
    <div style={{ padding: '16px' }}>
      <h3 style={{
        fontSize: '11px',
        fontWeight: '600',
        color: '#64748b',
        textTransform: 'uppercase',
        letterSpacing: '1px',
        marginBottom: '8px'
      }}>
        Socket Event Log
      </h3>

      <div
        ref={scrollRef}
        style={{
          background: '#0d0f16',
          borderRadius: '8px',
          border: '1px solid #2a2d3e',
          padding: '8px',
          height: '160px',
          overflowY: 'auto',
          fontFamily: "'Space Grotesk', monospace",
          fontSize: '11px',
        }}
      >
        {events.length === 0 && (
          <p style={{ color: '#64748b', fontStyle: 'italic', padding: '8px' }}>
            Waiting for socket events...
          </p>
        )}
        {events.map((event, idx) => (
          <div
            key={idx}
            className="animate-fade-in"
            style={{
              padding: '3px 6px',
              color: event.type === 'ws' ? '#4f9cf9' : '#f97316',
              lineHeight: '1.6',
              borderBottom: '1px solid #1a1c28',
            }}
          >
            {event.text}
          </div>
        ))}
      </div>
    </div>
  );
}
