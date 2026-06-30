import React, { useState, useEffect } from 'react';
import { DollarSign, Percent, TrendingUp, Download, CreditCard, Landmark } from 'lucide-react';

export default function Financials() {
  const [report, setReport] = useState(null);

  const fetchReport = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/reports');
      const data = await res.json();
      setReport(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchReport();
    const interval = setInterval(fetchReport, 4000);
    return () => clearInterval(interval);
  }, []);

  const getPlatformRevenueShare = (platform) => {
    if (!report || !report.platforms) return 0;
    const ordersCount = report.platforms[platform] || 0;
    const totalOrders = report.summary.total_orders || 1;
    // Map order counts to simulated revenue share
    const ratio = ordersCount / totalOrders;
    return ratio * report.summary.total_revenue;
  };

  const shopifyShare = getPlatformRevenueShare('Shopify');
  const wooShare = getPlatformRevenueShare('WooCommerce');
  const wixShare = getPlatformRevenueShare('Wix');
  const wpShare = getPlatformRevenueShare('WordPress');
  const amzShare = getPlatformRevenueShare('Amazon');
  const fkShare = getPlatformRevenueShare('Flipkart');
  const msShare = getPlatformRevenueShare('Meesho');

  // Chart data
  const platforms = [
    { name: 'Shopify', value: shopifyShare, color: '#95bf47' },
    { name: 'WooCommerce', value: wooShare, color: '#965d89' },
    { name: 'Wix', value: wixShare, color: '#ffffff' },
    { name: 'WordPress', value: wpShare, color: '#21759b' },
    { name: 'Amazon', value: amzShare, color: '#ff9900' },
    { name: 'Flipkart', value: fkShare, color: '#2874f0' },
    { name: 'Meesho', value: msShare, color: '#ff3f6c' }
  ];

  const maxVal = Math.max(...platforms.map(p => p.value), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Finance & Revenue</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Consolidated financial reports, tax settlements, and platform performance audits run by Agent 10.
          </p>
        </div>
        <button className="btn" onClick={() => alert("Downloading CSV Financial Audit Report...")}>
          <Download size={14} /> Export Financials
        </button>
      </div>

      {/* KPI Cards */}
      {report && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px' }}>
              <span>Total Revenue</span>
              <DollarSign size={16} color="var(--color-success)" />
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>${report.summary.total_revenue.toFixed(2)}</div>
            <span style={{ fontSize: '0.65rem', color: 'var(--color-success)', fontWeight: 600 }}>+12.4% vs last week</span>
          </div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px' }}>
              <span>Average Order Value</span>
              <TrendingUp size={16} color="var(--accent-primary)" />
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>${report.summary.aov.toFixed(2)}</div>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Basket size optimization active</span>
          </div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px' }}>
              <span>Refund Rate</span>
              <Percent size={16} color="var(--color-danger)" />
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: report.summary.refund_rate > 5 ? 'var(--color-warning)' : '#fff' }}>
              {report.summary.refund_rate.toFixed(1)}%
            </div>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Target threshold: &lt; 3.5%</span>
          </div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px' }}>
              <span>Tax Liabilities</span>
              <DollarSign size={16} color="var(--color-warning)" />
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>
              ${(report.summary.total_revenue * 0.18).toFixed(2)}
            </div>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Consolidated sales tax (18%)</span>
          </div>
        </div>
      )}

      {/* Grid: Charts & Settlements */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        
        {/* SVG Chart Card */}
        <div className="card">
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '16px' }}>Revenue Distribution by Store Platform</h3>
          
          <div className="chart-container">
            {platforms.map(p => {
              const heightPct = (p.value / maxVal) * 100;
              return (
                <div key={p.name} className="chart-bar-wrapper">
                  <div 
                    className="chart-bar" 
                    style={{ height: `${Math.max(heightPct, 5)}%`, background: p.color }}
                  >
                    <div className="chart-bar-tooltip">
                      ${p.value.toFixed(2)}
                    </div>
                  </div>
                  <span className="chart-label">{p.name}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Settlement Ledger Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Gateway Settlements Ledger</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', justifyContent: 'center', height: '100%' }}>
            {(!report || report.summary.total_revenue === 0) ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
                <Landmark size={24} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                <span>No payout settlements cleared yet. Simulated platform orders will populate verified gateway settlements.</span>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyItems: 'space-between', padding: '12px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ padding: '8px', background: 'rgba(16,185,129,0.1)', color: 'var(--color-success)', borderRadius: '8px', marginRight: '12px', display: 'flex', alignItems: 'center' }}>
                    <Landmark size={18} />
                  </div>
                  <div style={{ flexGrow: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700 }}>
                      <span>Stripe Payout - Chase Bank</span>
                      <span style={{ color: 'var(--color-success)' }}>+${(report.summary.total_revenue * 0.60).toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      <span>Settlement reference: SET-ST-998821</span>
                      <span>Cleared</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyItems: 'space-between', padding: '12px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ padding: '8px', background: 'rgba(16,185,129,0.1)', color: 'var(--color-success)', borderRadius: '8px', marginRight: '12px', display: 'flex', alignItems: 'center' }}>
                    <Landmark size={18} />
                  </div>
                  <div style={{ flexGrow: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700 }}>
                      <span>Razorpay Payout - HDFC Bank</span>
                      <span style={{ color: 'var(--color-success)' }}>+${(report.summary.total_revenue * 0.30).toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      <span>Settlement reference: SET-RZ-110294</span>
                      <span>Cleared</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyItems: 'space-between', padding: '12px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ padding: '8px', background: 'var(--color-warning-bg)', color: 'var(--color-warning)', borderRadius: '8px', marginRight: '12px', display: 'flex', alignItems: 'center' }}>
                    <CreditCard size={18} />
                  </div>
                  <div style={{ flexGrow: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700 }}>
                      <span>PayPal Holding Balance</span>
                      <span style={{ color: 'var(--color-warning)' }}>${(report.summary.total_revenue * 0.10).toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      <span>Escrow hold for dispute verification</span>
                      <span>Pending</span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
