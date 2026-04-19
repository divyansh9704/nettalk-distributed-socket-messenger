export default function UserList({ users, currentRoom }) {
  const roomUsers = users.filter(u => u.room === currentRoom);

  return (
    <div style={{ padding: '16px' }}>
      <h3 style={{
        fontSize: '11px',
        fontWeight: '600',
        color: '#64748b',
        textTransform: 'uppercase',
        letterSpacing: '1px',
        marginBottom: '12px'
      }}>
        Online Users
      </h3>
      <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>
        {roomUsers.length} user{roomUsers.length !== 1 ? 's' : ''} online
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {roomUsers.map((user) => (
          <div
            key={user.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 10px',
              borderRadius: '8px',
              background: 'rgba(79, 156, 249, 0.05)',
            }}
          >
            <span className="dot-online"></span>
            <span style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: '500' }}>
              {user.username}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
