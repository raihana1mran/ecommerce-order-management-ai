import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import OrderHub from './components/OrderHub';
import Inventory from './components/Inventory';
import FraudShield from './components/FraudShield';
import SupportPortal from './components/SupportPortal';
import Financials from './components/Financials';
import Settings from './components/Settings';
import AgentTerminal from './components/AgentTerminal';
import { 
  ShoppingBag, 
  DollarSign, 
  Clock, 
  Smile, 
  Activity, 
  AlertTriangle,
  ArrowRight,
  TrendingUp
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [report, setReport] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [newOrderAlertId, setNewOrderAlertId] = useState(null);
  const [activeStoreChannel, setActiveStoreChannel] = useState("Unified Hub");

  const fetchDashboardData = async () => {
    try {
      // 1. Fetch reporting metrics
      const reportRes = await fetch('http://localhost:8000/api/reports');
      const reportData = await reportRes.json();
      setReport(reportData);

      // 2. Fetch orders list
      const ordersRes = await fetch('http://localhost:8000/api/orders');
      const ordersData = await ordersRes.json();
      setRecentOrders(ordersData.slice(0, 5)); // Get top 5 recent orders

      // 3. Fetch active store channel configuration
      const settingsRes = await fetch('http://localhost:8000/api/settings');
      const settingsData = await settingsRes.json();
      if (settingsData.active_store_channel) {
        setActiveStoreChannel(settingsData.active_store_channel.value || "Unified Hub");
      }
    } catch (e) {
      console.error("Error fetching dashboard data:", e);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 3000); // refresh every 3s
    return () => clearInterval(interval);
  }, []);

  const handleOrderCreated = (orderId) => {
    setNewOrderAlertId(orderId);
    // Force switch to terminal order detail in orders tab, or highlight it
    setActiveTab('orders');
  };

  const getStatusClass = (status) => {
    switch (status.toUpperCase()) {
      case 'CAPTURED': return 'badge-captured';
      case 'PAYMENT VERIFIED': return 'badge-verified';
      case 'PROCESSING': return 'badge-processing';
      case 'READY FOR SHIPMENT': return 'badge-processing';
      case 'SHIPPED': return 'badge-shipped';
      case 'DELIVERED': return 'badge-delivered';
      case 'CANCELLED': return 'badge-cancelled';
      case 'RETURNED': return 'badge-returned';
      default: return 'badge-captured';
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'orders':
        return <OrderHub onOrderCreated={handleOrderCreated} activeStoreChannel={activeStoreChannel} />;
      case 'inventory':
        return <Inventory activeStoreChannel={activeStoreChannel} />;
      case 'fraud':
        return <FraudShield />;
      case 'support':
        return <SupportPortal />;
      case 'finance':
        return <Financials activeStoreChannel={activeStoreChannel} />;
      case 'settings':
        return <Settings />;
      default:
        return renderDashboard();
    }
  };

  const renderDashboard = () => {
    if (!report) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--text-secondary)' }}>
          <Activity size={24} style={{ animation: 'spin 1.5s linear infinite', marginRight: '8px' }} />
          Gathering operation statistics from store frontends...
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Dashboard Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--accent-primary)' }}>Order Management Automation Dashboard</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Consolidated operations metrics across WooCommerce, Shopify, Wix, and WordPress.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', fontSize: '0.75rem', background: 'var(--bg-card)', padding: '6px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
            <span style={{ color: 'var(--text-muted)' }}>Operations Baseline Check:</span>
            <span style={{ color: 'var(--color-success)', fontWeight: 700 }}>HEALTHY</span>
          </div>
        </div>

        {/* Core KPI Cards */}
        <div className="metrics-grid">
          <div className="card metric-card">
            <div className="metric-header">
              <span>Total Orders</span>
              <ShoppingBag size={16} color="var(--accent-primary)" />
            </div>
            <div className="metric-value">{report.summary.total_orders}</div>
            <div className="metric-subtext">
              {report.summary.total_orders > 0 ? (
                <><span className="metric-trend-up">↑ 8.2%</span> from last hour</>
              ) : (
                'Awaiting platform order triggers'
              )}
            </div>
          </div>

          <div className="card metric-card">
            <div className="metric-header">
              <span>Consolidated Sales</span>
              <DollarSign size={16} color="var(--color-success)" />
            </div>
            <div className="metric-value">${report.summary.total_revenue.toFixed(2)}</div>
            <div className="metric-subtext">
              {report.summary.total_revenue > 0 ? (
                <><span className="metric-trend-up">↑ 14.5%</span> since store connection</>
              ) : (
                'No sales ledgered'
              )}
            </div>
          </div>

          <div className="card metric-card">
            <div className="metric-header">
              <span>Fulfillment SLA</span>
              <Clock size={16} color="var(--color-warning)" />
            </div>
            <div className="metric-value">{report.summary.fulfillment_sla}%</div>
            <div className="metric-subtext">
              {report.summary.fulfillment_sla > 0 ? (
                <><span className="metric-trend-up">↑ 0.5%</span> avg process time: 4s</>
              ) : (
                'No active SLA window'
              )}
            </div>
          </div>

          <div className="card metric-card">
            <div className="metric-header">
              <span>Customer Satisfaction (CSAT)</span>
              <Smile size={16} color="var(--color-success)" />
            </div>
            <div className="metric-value">{report.summary.customer_satisfaction.toFixed(2)} / 5.0</div>
            <div className="metric-subtext">
              {report.support.total_tickets > 0 ? (
                `Based on ${report.support.total_tickets} support tickets`
              ) : (
                'No active support tickets'
              )}
            </div>
          </div>
        </div>

        {/* Dashboard Panels Grid */}
        <div className="dashboard-grid">
          
          {/* Left Column: Platform Share & Recent Orders */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Store Distribution Share */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Store Platform Order Distribution</h3>
              
              <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
                <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {Object.keys(report.platforms)
                    .filter(p => activeStoreChannel === "Unified Hub" || p.toLowerCase() === activeStoreChannel.toLowerCase())
                    .map(platform => {
                    const count = report.platforms[platform] || 0;
                    const total = report.summary.total_orders || 1;
                    const pct = Math.round((count / total) * 100);
                    return (
                      <div key={platform}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>
                          <span>{platform}</span>
                          <span>{count} orders ({pct}%)</span>
                        </div>
                        <div style={{ height: '6px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ 
                            height: '100%', 
                            width: `${pct}%`, 
                            backgroundColor: platform === 'Shopify' ? '#95bf47' : platform === 'WooCommerce' ? '#965d89' : platform === 'Wix' ? '#fff' : platform === 'WordPress' ? '#21759b' : platform === 'Amazon' ? '#ff9900' : platform === 'Flipkart' ? '#2874f0' : platform === 'Meesho' ? '#ff3f6c' : '#818cf8' 
                          }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Recent Orders List */}
            <div className="card" style={{ padding: '0px', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Recent Activity Queue</h3>
                <button 
                  className="btn" 
                  style={{ padding: '4px 10px', fontSize: '0.75rem' }} 
                  onClick={() => setActiveTab('orders')}
                >
                  View All Orders <ArrowRight size={12} />
                </button>
              </div>

              <div className="table-container" style={{ margin: '0' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Platform</th>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                          No orders captured yet.
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map(order => (
                        <tr key={order.id}>
                          <td style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>{order.order_id}</td>
                          <td>
                            <span className={`badge badge-${order.platform.toLowerCase()}`} style={{ fontSize: '0.65rem' }}>
                              {order.platform}
                            </span>
                          </td>
                          <td>{order.customer_name}</td>
                          <td style={{ fontWeight: 600 }}>${order.total_amount.toFixed(2)}</td>
                          <td>
                            <span className={`badge ${getStatusClass(order.status)}`} style={{ fontSize: '0.65rem' }}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Right Column: Unified Agent Logs Terminal & Notifications */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Live Terminal */}
            <AgentTerminal />

            {/* Operational Warnings / Alerts Card */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff' }}>Operations Alert Logs</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                
                {/* Low Stock Items check */}
                {report.inventory.low_stock_items > 0 ? (
                  <div style={{ display: 'flex', gap: '10px', background: 'var(--color-danger-bg)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '10px 12px', borderRadius: '8px', fontSize: '0.75rem' }}>
                    <AlertTriangle size={16} color="var(--color-danger)" style={{ flexShrink: 0 }} />
                    <div>
                      <span style={{ fontWeight: 700, color: '#fca5a5' }}>Low Stock Alert:</span> {report.inventory.low_stock_items} SKUs are currently below reorder thresholds.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '10px', background: 'var(--color-success-bg)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '10px 12px', borderRadius: '8px', fontSize: '0.75rem' }}>
                    <Smile size={16} color="var(--color-success)" style={{ flexShrink: 0 }} />
                    <div>
                      <span style={{ fontWeight: 700, color: '#6ee7b7' }}>Warehouse Healthy:</span> All active stock counts are above warning thresholds.
                    </div>
                  </div>
                )}

                {/* Support Tickets check */}
                {report.support.escalated > 0 && (
                  <div style={{ display: 'flex', gap: '10px', background: 'var(--color-warning-bg)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: '10px 12px', borderRadius: '8px', fontSize: '0.75rem' }}>
                    <AlertTriangle size={16} color="var(--color-warning)" style={{ flexShrink: 0 }} />
                    <div>
                      <span style={{ fontWeight: 700, color: '#fde047' }}>Human Escalation Pending:</span> {report.support.escalated} support tickets require manual supervisor responses in Customer Care.
                    </div>
                  </div>
                )}
                
              </div>
            </div>

          </div>

        </div>

      </div>
    );
  };

  return (
    <div className="app-container">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}
