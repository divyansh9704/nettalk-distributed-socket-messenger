import { useState, useEffect } from 'react';

const STEPS = [
  { id: 1, label: 'You → WebSocket → Node.js', icon: '🌐', type: 'ws', desc: 'Message sent via WebSocket' },
  { id: 2, label: 'Node.js → TCP → Python Broker', icon: '🔌', type: 'tcp', desc: 'Forwarded over raw TCP socket' },
  { id: 3, label: 'Python Broker → TCP → Node.js', icon: '📡', type: 'tcp', desc: 'Broker processes & echoes back' },
  { id: 4, label: 'Node.js → WebSocket → All Clients', icon: '📢', type: 'ws', desc: 'Broadcast to all room members' },
];

export default function MessageJourney({ activeSteps }) {
  const completed = activeSteps.length >= 4;

  return (
    <div style={{ padding: '16px' }}>
      <h3 style={{
        fontSize: '13px',
        fontWeight: '700',
        color: '#e2e8f0',
        marginBottom: '4px',
        fontFamily: "'Space Grotesk', sans-serif"
      }}>
        Message Journey
      </h3>
      <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '16px' }}>
        Live trace of your last message
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {STEPS.map((step) => {
          const isActive = activeSteps.includes(step.id);
          const color = step.type === 'ws' ? '#4f9cf9' : '#f97316';

          return (
            <div
              key={step.id}
              className={`journey-step ${isActive ? (step.type === 'ws' ? 'active-ws' : 'active-tcp') : ''}`}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: `1px solid ${isActive ? color : '#2a2d3e'}`,
                background: isActive ? `rgba(${step.type === 'ws' ? '79,156,249' : '249,115,22'}, 0.08)` : '#161824',
                transition: 'all 0.3s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '16px' }}>{step.icon}</span>
                <div style={{ flex: 1 }}>
                  <p style={{
                    fontSize: '11px',
                    fontWeight: '600',
                    color: isActive ? color : '#94a3b8',
                    marginBottom: '2px'
                  }}>
                    Step {step.id}: {step.label}
                  </p>
                  <p style={{ fontSize: '10px', color: '#64748b' }}>{step.desc}</p>
                </div>
                {isActive && (
                  <span style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: color,
                    boxShadow: `0 0 8px ${color}`,
                  }} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {completed && (
        <div className="animate-fade-in" style={{
          marginTop: '12px',
          padding: '10px',
          borderRadius: '8px',
          background: 'rgba(34, 197, 94, 0.1)',
          border: '1px solid rgba(34, 197, 94, 0.3)',
          textAlign: 'center',
          fontSize: '12px',
          color: '#22c55e',
          fontWeight: '600'
        }}>
          ✅ Message delivered via 2 socket layers
        </div>
      )}
    </div>
  );
}
