import React, { useEffect, useState, useRef } from 'react';
import { Terminal, ShieldAlert } from 'lucide-react';

export default function AgentTerminal({ orderId }) {
  const [logs, setLogs] = useState([]);
  const terminalContainerRef = useRef(null);

  const fetchLogs = async () => {
    try {
      const url = orderId 
        ? `http://localhost:8000/api/logs?order_id=${orderId}&limit=50` 
        : 'http://localhost:8000/api/logs?limit=50';
      const res = await fetch(url);
      const data = await res.json();
      // Reverse logs to show chronological order inside terminal
      setLogs(data.reverse());
    } catch (e) {
      console.error("Error fetching agent logs:", e);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 1500); // Poll every 1.5s
    return () => clearInterval(interval);
  }, [orderId]);

  useEffect(() => {
    if (terminalContainerRef.current) {
      terminalContainerRef.current.scrollTop = terminalContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogStyleClass = (level) => {
    switch (level.toUpperCase()) {
      case 'SUCCESS': return 'terminal-msg-success';
      case 'WARNING': return 'terminal-msg-warning';
      case 'ERROR': return 'terminal-msg-error';
      default: return 'terminal-msg-info';
    }
  };

  const formatTimestamp = (isoStr) => {
    const d = new Date(isoStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Terminal size={18} color="var(--accent-primary)" />
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>
            {orderId ? `Agent Activity Stream: Order ${orderId}` : 'Unified AI Agent Activity Feed'}
          </h3>
        </div>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-success)', animate: 'pulse 1.5s infinite' }}></span>
          Live Stream
        </span>
      </div>

      <div className="terminal-card" ref={terminalContainerRef}>
        {logs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '0.8rem', gap: '8px' }}>
            <ActivityIcon /> Awaiting platform triggers... Inject an order to watch agents process.
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="terminal-line">
              <span className="terminal-timestamp">[{formatTimestamp(log.timestamp)}]</span>
              <span className="terminal-agent">{log.agent_name}:</span>
              <span className={getLogStyleClass(log.log_level)}>{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const ActivityIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animate: 'pulse 2s infinite' }}>
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
  </svg>
);
