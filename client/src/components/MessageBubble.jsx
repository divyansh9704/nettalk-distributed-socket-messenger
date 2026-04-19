export default function MessageBubble({ message, isOwn }) {
  const time = message.client_timestamp
    ? new Date(message.client_timestamp).toLocaleTimeString('en-US', { hour12: false })
    : '';

  return (
    <div
      className="animate-slide-up"
      style={{
        display: 'flex',
        justifyContent: isOwn ? 'flex-end' : 'flex-start',
        marginBottom: '8px',
        padding: '0 12px',
      }}
    >
      <div style={{
        maxWidth: '70%',
        background: isOwn ? '#4f9cf9' : '#1e2130',
        borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
        padding: '10px 14px',
        border: isOwn ? 'none' : '1px solid #2a2d3e',
      }}>
        {/* Username + Time */}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', marginBottom: '4px' }}>
          <span style={{
            fontSize: '12px',
            fontWeight: '700',
            color: isOwn ? 'rgba(255,255,255,0.9)' : '#a78bfa'
          }}>
            {message.username}
          </span>
          <span style={{ fontSize: '10px', color: isOwn ? 'rgba(255,255,255,0.6)' : '#64748b' }}>
            {time}
          </span>
        </div>

        {/* Message Text */}
        <p style={{
          fontSize: '14px',
          lineHeight: '1.5',
          color: isOwn ? '#fff' : '#e2e8f0',
          wordBreak: 'break-word'
        }}>
          {message.text}
        </p>

        {/* Protocol Tag */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
          <span style={{
            fontSize: '9px',
            fontWeight: '600',
            padding: '2px 6px',
            borderRadius: '4px',
            background: message.broker_processed
              ? 'rgba(249, 115, 22, 0.15)'
              : 'rgba(79, 156, 249, 0.15)',
            color: message.broker_processed ? '#f97316' : '#4f9cf9',
          }}>
            {message.broker_processed ? 'TCP→WS' : 'WS only'}
          </span>
        </div>
      </div>
    </div>
  );
}
