import React from 'react';
import { 
  LayoutDashboard, 
  Package, 
  RefreshCw, 
  ShieldAlert, 
  MessageSquare, 
  Coins, 
  Settings,
  Cpu
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', name: 'Order Hub', icon: Package },
    { id: 'inventory', name: 'Inventory Sync', icon: RefreshCw },
    { id: 'fraud', name: 'Fraud Shield', icon: ShieldAlert },
    { id: 'support', name: 'Customer Care', icon: MessageSquare },
    { id: 'finance', name: 'Financials', icon: Coins },
    { id: 'settings', name: 'Settings & APIs', icon: Settings },
  ];

  return (
    <aside className="sidebar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '32px', paddingLeft: '8px' }}>
        <div style={{
          background: 'var(--accent-primary)',
          padding: '8px',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Cpu size={20} color="#fff" />
        </div>
        <div>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent-primary)', lineHeight: '1.2', letterSpacing: '-0.01em' }}>
            Order Management
          </h2>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Automation Portal
          </span>
        </div>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', flexGrow: 1 }}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: isActive ? 'var(--color-info-bg)' : 'transparent',
                color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                cursor: 'pointer',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.875rem',
                textAlign: 'left',
                width: '100%',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={18} color={isActive ? 'var(--accent-primary)' : 'var(--text-secondary)'} />
              {item.name}
            </button>
          );
        })}
      </nav>

      <div style={{ 
        marginTop: 'auto', 
        padding: '12px', 
        background: 'var(--bg-card)', 
        border: '1px solid var(--border-color)', 
        borderRadius: 'var(--radius-lg)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-success)' }}></div>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)' }}>Orchestrator Active</span>
        </div>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>10 Core Agents Monitoring</span>
      </div>
    </aside>
  );
}
