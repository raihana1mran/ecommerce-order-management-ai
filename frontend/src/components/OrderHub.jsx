import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  ExternalLink, 
  Trash2, 
  RefreshCcw, 
  Truck, 
  ShoppingBag, 
  X,
  User,
  MapPin,
  CreditCard,
  Percent,
  Warehouse
} from 'lucide-react';
import AgentTerminal from './AgentTerminal';

export default function OrderHub({ onOrderCreated, activeStoreChannel }) {
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  // Modal states
  const [isInjectModalOpen, setIsInjectModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  
  // Mock order form states
  const [customerName, setCustomerName] = useState('Jane Doe');
  const [customerEmail, setCustomerEmail] = useState('jane.doe@example.com');
  const [shippingAddress, setShippingAddress] = useState('123 Cyberpunk Plaza, Sector 7, Neo-Tokyo');
  const [paymentMethod, setPaymentMethod] = useState('Stripe');
  const [platform, setPlatform] = useState('Shopify');
  
  const [selectedItems, setSelectedItems] = useState([
    { sku: 'SKU-LAP-772', name: 'MacBook Pro 14-inch M3', price: 1999.00, quantity: 1, checked: true },
    { sku: 'SKU-PHN-883', name: 'iPhone 15 Pro Max 256GB', price: 1199.00, quantity: 1, checked: false },
    { sku: 'SKU-EAR-991', name: 'Sony WH-1000XM5 ANC Headphones', price: 399.00, quantity: 1, checked: false },
    { sku: 'SKU-KB-112', name: 'Keychron K2 Mechanical Keyboard', price: 99.00, quantity: 2, checked: true },
    { sku: 'SKU-MON-445', name: 'Dell UltraSharp 27-inch 4K Monitor', price: 499.00, quantity: 1, checked: false }
  ]);

  useEffect(() => {
    if (activeStoreChannel && activeStoreChannel !== "Unified Hub") {
      setPlatform(activeStoreChannel);
    }
  }, [activeStoreChannel]);

  const fetchOrders = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/orders');
      const data = await res.json();
      setOrders(data);
    } catch (e) {
      console.error("Error fetching orders:", e);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 3000); // poll every 3s
    return () => clearInterval(interval);
  }, []);

  const handleItemCheckChange = (index) => {
    const updated = [...selectedItems];
    updated[index].checked = !updated[index].checked;
    setSelectedItems(updated);
  };

  const handleQtyChange = (index, val) => {
    const updated = [...selectedItems];
    updated[index].quantity = parseInt(val) || 1;
    setSelectedItems(updated);
  };

  const injectOrder = async (e) => {
    e.preventDefault();
    const itemsToInject = selectedItems
      .filter(item => item.checked)
      .map(item => ({
        sku: item.sku,
        name: item.name,
        quantity: item.quantity,
        price: item.price
      }));

    if (itemsToInject.length === 0) {
      alert("Please select at least one item.");
      return;
    }

    const payload = {
      platform,
      customer_name: customerName,
      customer_email: customerEmail,
      shipping_address: shippingAddress,
      payment_method: paymentMethod,
      items: itemsToInject
    };

    try {
      const res = await fetch('http://localhost:8000/api/orders/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      fetchOrders();
      setIsInjectModalOpen(false);
      
      // Auto open terminal logs for this new order
      if (data.order_id && onOrderCreated) {
        onOrderCreated(data.order_id);
      }
      
      // Reset form variables to random sets for next inject
      const names = ["Alice Smith", "Bob Miller", "Fraud Test (COD)", "Charlie Fail (Stripe)", "Sophia Vance", "David Chen"];
      const addresses = ["456 Maple St, San Francisco, CA", "789 Pine Rd, New York, NY", "Dummy Fake St 99, Berlin", "PO Box 000, Suspicious Area", "88 Emerald Dr, Singapore"];
      const randomIdx = Math.floor(Math.random() * names.length);
      setCustomerName(names[randomIdx]);
      setCustomerEmail(names[randomIdx].toLowerCase().replace(" ", ".") + "@example.com");
      setShippingAddress(addresses[randomIdx % addresses.length]);
    } catch (err) {
      console.error("Error injecting order:", err);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!confirm(`Are you sure you want to cancel order ${orderId}?`)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/orders/${orderId}/cancel`, { method: 'POST' });
      if (res.ok) {
        fetchOrders();
        // Update detail panel if open
        setSelectedOrder(prev => prev && prev.order_id === orderId ? { ...prev, status: 'Cancelled', payment_status: 'Cancelled' } : prev);
      } else {
        const err = await res.json();
        alert(err.detail || "Failed to cancel order.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleReturnOrder = async (orderId) => {
    if (!confirm(`Initiate returns pipeline for order ${orderId}? This computes restocking offsets and issues a refund.`)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/orders/${orderId}/return`, { method: 'POST' });
      if (res.ok) {
        fetchOrders();
        setSelectedOrder(prev => prev && prev.order_id === orderId ? { ...prev, status: 'Returned', payment_status: 'Refunded' } : prev);
      } else {
        const err = await res.json();
        alert(err.detail || "Failed to return order.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.order_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer_email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesPlatform = activeStoreChannel !== "Unified Hub"
      ? order.platform.toLowerCase() === activeStoreChannel.toLowerCase()
      : (platformFilter === 'ALL' || order.platform.toUpperCase() === platformFilter.toUpperCase());
    
    const matchesStatus = statusFilter === 'ALL' || 
      (statusFilter === 'PROCESSING' && ['PAYMENT VERIFIED', 'PROCESSING', 'READY FOR SHIPMENT'].includes(order.status.toUpperCase())) ||
      (statusFilter === order.status.toUpperCase());

    return matchesSearch && matchesPlatform && matchesStatus;
  });

  const getStatusBadgeClass = (status) => {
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

  const getPlatformBadgeClass = (p) => `badge badge-${p.toLowerCase()}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Action Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Unified Order Hub</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Monitor and inject cross-platform orders synced into the AI orchestrator.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsInjectModalOpen(true)}>
          <Plus size={16} /> Simulate Store Order
        </button>
      </div>

      {/* Filters Card */}
      <div className="card" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flexGrow: 1, minWidth: '240px' }}>
          <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search by Order ID, name, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              backgroundColor: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--border-color)',
              color: '#fff',
              padding: '10px 12px 10px 38px',
              borderRadius: 'var(--radius-md)',
              fontFamily: 'var(--font-sans)'
            }}
          />
        </div>
        
        <div>
          <select 
            value={platformFilter} 
            onChange={(e) => setPlatformFilter(e.target.value)}
            style={{
              backgroundColor: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--border-color)',
              color: '#fff',
              padding: '10px 16px',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer'
            }}
          >
            <option value="ALL">All Platforms</option>
            <option value="Shopify">Shopify</option>
            <option value="WooCommerce">WooCommerce</option>
            <option value="Wix">Wix</option>
            <option value="WordPress">WordPress</option>
            <option value="Amazon">Amazon</option>
            <option value="Flipkart">Flipkart</option>
            <option value="Meesho">Meesho</option>
          </select>
        </div>

        <div>
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              backgroundColor: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--border-color)',
              color: '#fff',
              padding: '10px 16px',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer'
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="CAPTURED">Captured / New</option>
            <option value="PROCESSING">Processing / Verified</option>
            <option value="SHIPPED">Shipped</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="RETURNED">Returned</option>
          </select>
        </div>
      </div>

      {/* Orders Grid */}
      <div className="card" style={{ padding: '0px', overflow: 'hidden' }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Store</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Fraud Risk</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px' }}>
                    No orders matching selected filters. Use the "Simulate Store Order" button to inject one!
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr 
                    key={order.id} 
                    onClick={() => setSelectedOrder(order)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>{order.order_id}</td>
                    <td>
                      <span className={getPlatformBadgeClass(order.platform)}>
                        {order.platform}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{order.customer_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{order.customer_email}</div>
                    </td>
                    <td>{new Date(order.created_at).toLocaleDateString()}</td>
                    <td style={{ fontWeight: 700 }}>${order.total_amount.toFixed(2)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ 
                          width: '40px', 
                          height: '6px', 
                          backgroundColor: 'rgba(255,255,255,0.05)', 
                          borderRadius: '3px',
                          overflow: 'hidden' 
                        }}>
                          <div style={{ 
                            width: `${order.fraud_score}%`, 
                            height: '100%', 
                            backgroundColor: order.fraud_status === 'High Risk' ? 'var(--color-danger)' : order.fraud_status === 'Medium Risk' ? 'var(--color-warning)' : 'var(--color-success)' 
                          }}></div>
                        </div>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          fontWeight: 600, 
                          color: order.fraud_status === 'High Risk' ? 'var(--color-danger)' : order.fraud_status === 'Medium Risk' ? 'var(--color-warning)' : 'var(--color-success)' 
                        }}>
                          {order.fraud_score}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {['Captured', 'Payment Verified', 'Processing', 'Ready for Shipment'].includes(order.status) && (
                          <button 
                            className="btn btn-danger" 
                            style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                            onClick={() => handleCancelOrder(order.order_id)}
                          >
                            Cancel
                          </button>
                        )}
                        {order.status === 'Delivered' && (
                          <button 
                            className="btn" 
                            style={{ padding: '6px 10px', fontSize: '0.75rem', borderColor: 'var(--accent-primary)', color: '#a5b4fc' }}
                            onClick={() => handleReturnOrder(order.order_id)}
                          >
                            Return
                          </button>
                        )}
                        <button 
                          className="btn" 
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }} 
                          onClick={() => setSelectedOrder(order)}
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- MODAL: Ingest/Simulate Order --- */}
      {isInjectModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Simulate Customer Store Order</h2>
              <button 
                onClick={() => setIsInjectModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={injectOrder} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Source Platform</label>
                  <select 
                    value={platform} 
                    onChange={(e) => setPlatform(e.target.value)}
                    style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                  >
                    <option value="Shopify">Shopify Store</option>
                    <option value="WooCommerce">WooCommerce Store</option>
                    <option value="Wix">Wix eCommerce</option>
                    <option value="WordPress">WordPress Site</option>
                    <option value="Amazon">Amazon Marketplace</option>
                    <option value="Flipkart">Flipkart Seller Hub</option>
                    <option value="Meesho">Meesho Shop</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Payment Method</label>
                  <select 
                    value={paymentMethod} 
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                  >
                    <option value="Stripe">Stripe Card Gateway</option>
                    <option value="Razorpay">Razorpay Checkout</option>
                    <option value="PayPal">PayPal Balance</option>
                    <option value="UPI">UPI (Unified Payments)</option>
                    <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                    <option value="Bank Transfer">Direct Bank Wire</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Customer Name</label>
                <input 
                  type="text" 
                  value={customerName} 
                  onChange={(e) => setCustomerName(e.target.value)} 
                  required
                  style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Customer Email</label>
                <input 
                  type="email" 
                  value={customerEmail} 
                  onChange={(e) => setCustomerEmail(e.target.value)} 
                  required
                  style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Shipping Address</label>
                <input 
                  type="text" 
                  value={shippingAddress} 
                  onChange={(e) => setShippingAddress(e.target.value)} 
                  required
                  style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Select Catalog Items</label>
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '8px', 
                  maxHeight: '180px', 
                  overflowY: 'auto', 
                  border: '1px solid var(--border-color)', 
                  padding: '12px', 
                  borderRadius: 'var(--radius-md)',
                  marginTop: '4px'
                }}>
                  {selectedItems.map((item, idx) => (
                    <div key={item.sku} style={{ display: 'flex', alignItems: 'center', justifyItems: 'space-between', gap: '8px' }}>
                      <input 
                        type="checkbox" 
                        checked={item.checked} 
                        onChange={() => handleItemCheckChange(idx)} 
                        style={{ cursor: 'pointer' }}
                      />
                      <div style={{ flexGrow: 1, fontSize: '0.8rem' }}>
                        <div style={{ fontWeight: 600 }}>{item.name}</div>
                        <div style={{ color: 'var(--text-secondary)' }}>${item.price.toFixed(2)}</div>
                      </div>
                      <div>
                        <input 
                          type="number" 
                          min="1" 
                          max="10"
                          value={item.quantity} 
                          onChange={(e) => handleQtyChange(idx, e.target.value)}
                          disabled={!item.checked}
                          style={{ width: '50px', padding: '4px', backgroundColor: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '4px', textAlign: 'center' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button 
                  type="button" 
                  className="btn" 
                  onClick={() => setIsInjectModalOpen(false)} 
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ flex: 1 }}
                >
                  Send to Orchestrator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: Detailed Order View --- */}
      {selectedOrder && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '750px', padding: '0px' }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className={getPlatformBadgeClass(selectedOrder.platform)}>{selectedOrder.platform}</span>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Order Details: {selectedOrder.order_id}</h2>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Created at: {new Date(selectedOrder.created_at).toLocaleString()}</span>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Customer and Logistics Info Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {/* Customer Card */}
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.85rem', marginBottom: '10px' }}>
                    <User size={14} /> Customer Profile
                  </div>
                  <div style={{ fontWeight: 600 }}>{selectedOrder.customer_name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{selectedOrder.customer_email}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{selectedOrder.customer_phone}</div>
                  
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginTop: '12px' }}>
                    <MapPin size={14} color="var(--text-muted)" style={{ marginTop: '3px' }} />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{selectedOrder.shipping_address}</span>
                  </div>
                </div>

                {/* Operations Status Card */}
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.85rem', marginBottom: '10px' }}>
                    <Warehouse size={14} /> Warehouse & Logistics
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Allocated Hub:</span>
                      <span style={{ fontWeight: 600 }}>{selectedOrder.warehouse_assigned || 'Not allocated'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Courier Partner:</span>
                      <span style={{ fontWeight: 600 }}>{selectedOrder.courier_assigned || 'Not assigned'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Tracking Code:</span>
                      <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>{selectedOrder.tracking_number || 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Logistics Status:</span>
                      <span style={{ fontWeight: 600 }}>{selectedOrder.tracking_status || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Financial Summary & Items */}
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', background: 'rgba(255,255,255,0.02)', fontWeight: 700, fontSize: '0.85rem', borderBottom: '1px solid var(--border-color)' }}>
                  Line Items
                </div>
                
                {/* List items */}
                <div style={{ padding: '0 16px' }}>
                  {JSON.parse(selectedOrder.items_json).map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: idx < JSON.parse(selectedOrder.items_json).length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{item.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SKU: {item.sku} | Qty: {item.quantity}</div>
                      </div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                        ${(item.price * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals Summary */}
                <div style={{ padding: '16px', background: 'rgba(255,255,255,0.01)', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>Tax (18% applied):</span>
                    <span>${selectedOrder.tax_amount.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>Discounts:</span>
                    <span style={{ color: 'var(--color-success)' }}>-${selectedOrder.discount_amount.toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', fontWeight: 800, color: '#fff', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px' }}>
                    <span>Grand Total:</span>
                    <span>${selectedOrder.total_amount.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Status and Actions Card */}
              <div style={{ display: 'flex', justifyItems: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                <div style={{ flexGrow: 1 }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Order Status</span>
                      <span className={`badge ${getStatusBadgeClass(selectedOrder.status)}`}>{selectedOrder.status}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Payment Status</span>
                      <span className="badge" style={{ backgroundColor: selectedOrder.payment_status === 'Paid' ? 'var(--color-success-bg)' : selectedOrder.payment_status.startsWith('Pending') ? 'var(--color-warning-bg)' : 'var(--color-danger-bg)', color: selectedOrder.payment_status === 'Paid' ? 'var(--color-success)' : selectedOrder.payment_status.startsWith('Pending') ? 'var(--color-warning)' : 'var(--color-danger)' }}>
                        {selectedOrder.payment_status}
                      </span>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Fraud Score</span>
                      <span className="badge" style={{ backgroundColor: selectedOrder.fraud_status === 'High Risk' ? 'var(--color-danger-bg)' : selectedOrder.fraud_status === 'Medium Risk' ? 'var(--color-warning-bg)' : 'var(--color-success-bg)', color: selectedOrder.fraud_status === 'High Risk' ? 'var(--color-danger)' : selectedOrder.fraud_status === 'Medium Risk' ? 'var(--color-warning)' : 'var(--color-success)' }}>
                        {selectedOrder.fraud_status} ({selectedOrder.fraud_score}%)
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  {['Captured', 'Payment Verified', 'Processing', 'Ready for Shipment'].includes(selectedOrder.status) && (
                    <button 
                      className="btn btn-danger"
                      onClick={() => handleCancelOrder(selectedOrder.order_id)}
                    >
                      <Trash2 size={14} /> Cancel Order
                    </button>
                  )}
                  {selectedOrder.status === 'Delivered' && (
                    <button 
                      className="btn"
                      style={{ borderColor: 'var(--accent-primary)', color: '#c7d2fe' }}
                      onClick={() => handleReturnOrder(selectedOrder.order_id)}
                    >
                      <RefreshCcw size={14} /> Issue Return/Refund
                    </button>
                  )}
                </div>
              </div>

              {/* Scoped Agent Terminal for this Order */}
              <AgentTerminal orderId={selectedOrder.order_id} />
              
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
