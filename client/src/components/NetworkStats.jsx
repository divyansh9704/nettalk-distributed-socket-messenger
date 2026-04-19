export default function NetworkStats({ stats }) {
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
        Network Stats
      </h3>

      <div style={{
        background: '#161824',
        borderRadius: '10px',
        border: '1px solid #2a2d3e',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        fontSize: '12px',
      }}>
        <StatRow label="Messages This Session" value={stats.totalMessages} />
        <StatRow label="WebSocket Connections" value={stats.wsConnections} color="#4f9cf9" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#94a3b8' }}>TCP Broker Status</span>
          <span style={{
            fontSize: '11px',
            fontWeight: '600',
            padding: '2px 8px',
            borderRadius: '6px',
            background: stats.brokerStatus ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            color: stats.brokerStatus ? '#22c55e' : '#ef4444',
          }}>
            {stats.brokerStatus ? '● Connected' : '● Disconnected'}
          </span>
        </div>
        <StatRow label="TCP Round Trips" value={stats.tcpRoundTrips} color="#f97316" />
        <div style={{ borderTop: '1px solid #2a2d3e', paddingTop: '8px', marginTop: '4px' }}>
          <StatRow label="Node.js Server" value="Port 3001" color="#a78bfa" />
          <StatRow label="Python Broker" value="Port 9000" color="#f97316" />
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value, color = '#e2e8f0' }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ color: '#94a3b8' }}>{label}</span>
      <span style={{ color, fontWeight: '600', fontFamily: "'Space Grotesk', sans-serif" }}>{value}</span>
    </div>
  );
}
