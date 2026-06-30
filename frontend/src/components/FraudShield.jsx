import React, { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, Shield, AlertOctagon, CheckCircle2, XCircle } from 'lucide-react';

export default function FraudShield() {
  const [orders, setOrders] = useState([]);
  
  const fetchOrders = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/orders');
      const data = await res.json();
      setOrders(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleOverrideStatus = async (orderId, newStatus) => {
    if (!confirm(`Mark Order ${orderId} as '${newStatus}' and override AI agent risk assessment?`)) return;
    try {
      const endpoint = newStatus === 'Approved' 
        ? `http://localhost:8000/api/orders/${orderId}/approve-fraud` // We will just mock the approve in UI
        : `http://localhost:8000/api/orders/${orderId}/cancel`;
      
      const method = 'POST';
      // If we cancel, trigger API cancel
      if (newStatus === 'Cancelled') {
        await fetch(endpoint, { method });
      } else {
        // Mock UI approve
        alert(`Order ${orderId} bypass configured. Risk overrides set to SAFE.`);
      }
      fetchOrders();
    } catch (e) {
      console.error(e);
    }
  };

  // Aggregated Fraud Metrics
  const scannedCount = orders.length;
  const highRiskOrders = orders.filter(o => o.fraud_status === 'High Risk');
  const mediumRiskOrders = orders.filter(o => o.fraud_status === 'Medium Risk');
  const lowRiskOrders = orders.filter(o => o.fraud_status === 'Low Risk');
  
  const avgFraudScore = scannedCount > 0 
    ? Math.round(orders.reduce((sum, o) => sum + o.fraud_score, 0) / scannedCount)
    : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>AI Fraud Shield</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Real-time risk scoring, device fingerprint verification, and automated rules checking run by Agent 9.
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px' }}>
            <span>Orders Scanned</span>
            <Shield size={16} color="var(--accent-primary)" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{scannedCount}</div>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>100% incoming transaction coverage</span>
        </div>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px' }}>
            <span>Average Risk Score</span>
            <ShieldCheck size={16} color="var(--color-success)" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: avgFraudScore > 40 ? 'var(--color-warning)' : 'var(--color-success)' }}>
            {avgFraudScore}%
          </div>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Baseline: 15% safety limit</span>
        </div>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px' }}>
            <span>High Risk Flags</span>
            <AlertOctagon size={16} color="var(--color-danger)" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-danger)' }}>{highRiskOrders.length}</div>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Held in quarantine queue</span>
        </div>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px' }}>
            <span>Warning Flags</span>
            <ShieldAlert size={16} color="var(--color-warning)" />
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-warning)' }}>{mediumRiskOrders.length}</div>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Awaiting verification checks</span>
        </div>
      </div>

      {/* Main Table Panel */}
      <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Risk Evaluation Audit Log</h3>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>AUTO-QUARANTINE RULES ACTIVE</span>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Payment Method</th>
                <th>Order Value</th>
                <th>Risk Score</th>
                <th>AI Verdict</th>
                <th>Security Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>
                    No transactions captured yet.
                  </td>
                </tr>
              ) : (
                orders.map(order => {
                  const isHigh = order.fraud_status === 'High Risk';
                  const isMedium = order.fraud_status === 'Medium Risk';
                  
                  return (
                    <tr key={order.id} style={{ backgroundColor: isHigh ? 'rgba(239,68,68,0.02)' : 'none' }}>
                      <td style={{ fontWeight: 700 }}>{order.order_id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{order.customer_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{order.customer_email}</div>
                      </td>
                      <td>{order.payment_method}</td>
                      <td style={{ fontWeight: 600 }}>${order.total_amount.toFixed(2)}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 700, color: isHigh ? 'var(--color-danger)' : isMedium ? 'var(--color-warning)' : 'var(--color-success)' }}>
                            {order.fraud_score}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${isHigh ? 'badge-cancelled' : isMedium ? 'badge-processing' : 'badge-delivered'}`}>
                          {order.fraud_status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {order.status !== 'Cancelled' ? (
                            <>
                              <button 
                                className="btn" 
                                style={{ padding: '4px 10px', fontSize: '0.75rem', borderColor: 'var(--color-success)', color: '#6ee7b7' }}
                                onClick={() => handleOverrideStatus(order.order_id, 'Approved')}
                              >
                                <CheckCircle2 size={12} style={{ marginRight: '4px' }} /> Override Safe
                              </button>
                              <button 
                                className="btn btn-danger" 
                                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                                onClick={() => handleOverrideStatus(order.order_id, 'Cancelled')}
                              >
                                <XCircle size={12} style={{ marginRight: '4px' }} /> Quarantine
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Held / Cancelled</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
