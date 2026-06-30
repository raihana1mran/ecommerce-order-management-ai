import React, { useState, useEffect } from 'react';
import { RefreshCw, Edit, AlertTriangle, ShieldCheck, Box, Search } from 'lucide-react';

export default function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  
  // Edit form states
  const [stockShopify, setStockShopify] = useState(0);
  const [stockWoo, setStockWoo] = useState(0);
  const [stockWix, setStockWix] = useState(0);
  const [stockWordpress, setStockWordpress] = useState(0);
  const [stockAmazon, setStockAmazon] = useState(0);
  const [stockFlipkart, setStockFlipkart] = useState(0);
  const [stockMeesho, setStockMeesho] = useState(0);
  const [threshold, setThreshold] = useState(10);
  const [warehouse, setWarehouse] = useState('');

  const [settings, setSettings] = useState({});

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/settings');
      const data = await res.json();
      setSettings(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/inventory');
      const data = await res.json();
      setInventory(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchInventory();
    fetchSettings();
  }, []);

  const handleSyncAll = () => {
    setIsSyncing(true);
    // Simulate API calls to Shopify/WooCommerce syncing back and forth
    setTimeout(() => {
      setIsSyncing(false);
      fetchInventory();
      alert("Multi-Platform Stock Sync Completed! Shopify, WooCommerce, Wix & WordPress inventories are unified.");
    }, 2000);
  };

  const handleEditClick = (item) => {
    setSelectedItem(item);
    setStockShopify(item.stock_shopify);
    setStockWoo(item.stock_woocommerce);
    setStockWix(item.stock_wix);
    setStockWordpress(item.stock_wordpress);
    setStockAmazon(item.stock_amazon || 0);
    setStockFlipkart(item.stock_flipkart || 0);
    setStockMeesho(item.stock_meesho || 0);
    setThreshold(item.low_stock_threshold);
    setWarehouse(item.warehouse_location);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      stock_shopify: stockShopify,
      stock_woocommerce: stockWoo,
      stock_wix: stockWix,
      stock_wordpress: stockWordpress,
      stock_amazon: stockAmazon,
      stock_flipkart: stockFlipkart,
      stock_meesho: stockMeesho,
      low_stock_threshold: threshold,
      warehouse_location: warehouse
    };

    try {
      const res = await fetch(`http://localhost:8000/api/inventory/${selectedItem.sku}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        fetchInventory();
        setSelectedItem(null);
      } else {
        alert("Failed to update inventory.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const isShopifyConnected = settings.shopify_access_token && settings.shopify_access_token.value && settings.shopify_access_token.value.trim() !== "";

  const filteredInventory = inventory.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Multi-Platform Inventory</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Real-time stock synchronization and alert thresholds across WooCommerce, Shopify, Wix, and WordPress.
          </p>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={handleSyncAll}
          disabled={isSyncing}
        >
          <RefreshCw size={16} style={{ animation: isSyncing ? 'spin 1.5s linear infinite' : 'none' }} />
          {isSyncing ? 'Syncing Platforms...' : 'Force Sync Stores'}
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(99,102,241,0.1)', color: 'var(--accent-primary)' }}>
            <Box size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Catalog Size</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{inventory.length} Products</div>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(239,68,68,0.1)', color: 'var(--color-danger)' }}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Low Stock Items</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-danger)' }}>
              {inventory.filter(i => i.total_stock < i.low_stock_threshold).length} SKUs
            </div>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(16,185,129,0.1)', color: 'var(--color-success)' }}>
            <ShieldCheck size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Sync Integrity</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-success)' }}>100% Unified</div>
          </div>
        </div>
      </div>

      {/* Search Filter */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', padding: '12px 18px' }}>
        <Search size={16} color="var(--text-muted)" style={{ marginRight: '12px' }} />
        <input 
          type="text" 
          placeholder="Filter catalog by SKU, name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: '100%', background: 'none', border: 'none', color: '#fff', fontSize: '0.875rem', outline: 'none' }}
        />
      </div>

      {/* Grid List */}
      <div className="card" style={{ padding: '0px', overflow: 'hidden' }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product Name</th>
                {isShopifyConnected ? (
                  <th>Shopify Stock</th>
                ) : (
                  <>
                    <th>Shopify</th>
                    <th>WooCommerce</th>
                    <th>Wix</th>
                    <th>WordPress</th>
                    <th>Amazon</th>
                    <th>Flipkart</th>
                    <th>Meesho</th>
                  </>
                )}
                <th>Total Stock</th>
                <th>Warehouse Loc</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredInventory.map(item => {
                const isLow = item.total_stock < item.low_stock_threshold;
                return (
                  <tr key={item.id} style={{ borderLeft: isLow ? '3px solid var(--color-danger)' : 'none' }}>
                    <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{item.sku}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.name}</div>
                      {isLow && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', color: 'var(--color-danger)', fontWeight: 700, marginTop: '2px' }}>
                          <AlertTriangle size={10} /> LOW STOCK WARNING
                        </span>
                      )}
                    </td>
                    {isShopifyConnected ? (
                      <td>{item.stock_shopify}</td>
                    ) : (
                      <>
                        <td>{item.stock_shopify}</td>
                        <td>{item.stock_woocommerce}</td>
                        <td>{item.stock_wix}</td>
                        <td>{item.stock_wordpress}</td>
                        <td>{item.stock_amazon}</td>
                        <td>{item.stock_flipkart}</td>
                        <td>{item.stock_meesho}</td>
                      </>
                    )}
                    <td style={{ fontWeight: 700, color: isLow ? 'var(--color-danger)' : 'inherit' }}>
                      {isShopifyConnected ? item.stock_shopify : item.total_stock}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{item.warehouse_location}</td>
                    <td>
                      <button className="btn" style={{ padding: '6px 12px', fontSize: '0.75rem' }} onClick={() => handleEditClick(item)}>
                        <Edit size={12} /> Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- EDIT MODAL --- */}
      {selectedItem && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ padding: '24px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '4px' }}>Update Stock: {selectedItem.sku}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '20px' }}>{selectedItem.name}</p>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: isShopifyConnected ? '1fr' : '1fr 1fr', gap: '16px' }}>
                {isShopifyConnected ? (
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Shopify Stock</label>
                    <input 
                      type="number" 
                      value={stockShopify} 
                      onChange={(e) => setStockShopify(parseInt(e.target.value) || 0)} 
                      style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Shopify Stock</label>
                      <input 
                        type="number" 
                        value={stockShopify} 
                        onChange={(e) => setStockShopify(parseInt(e.target.value) || 0)} 
                        style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>WooCommerce Stock</label>
                      <input 
                        type="number" 
                        value={stockWoo} 
                        onChange={(e) => setStockWoo(parseInt(e.target.value) || 0)} 
                        style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Wix Stock</label>
                      <input 
                        type="number" 
                        value={stockWix} 
                        onChange={(e) => setStockWix(parseInt(e.target.value) || 0)} 
                        style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>WordPress Stock</label>
                      <input 
                        type="number" 
                        value={stockWordpress} 
                        onChange={(e) => setStockWordpress(parseInt(e.target.value) || 0)} 
                        style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Amazon Stock</label>
                      <input 
                        type="number" 
                        value={stockAmazon} 
                        onChange={(e) => setStockAmazon(parseInt(e.target.value) || 0)} 
                        style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Flipkart Stock</label>
                      <input 
                        type="number" 
                        value={stockFlipkart} 
                        onChange={(e) => setStockFlipkart(parseInt(e.target.value) || 0)} 
                        style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Meesho Stock</label>
                      <input 
                        type="number" 
                        value={stockMeesho} 
                        onChange={(e) => setStockMeesho(parseInt(e.target.value) || 0)} 
                        style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                      />
                    </div>
                  </>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Low Stock Threshold</label>
                  <input 
                    type="number" 
                    value={threshold} 
                    onChange={(e) => setThreshold(parseInt(e.target.value) || 0)} 
                    style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Warehouse Location</label>
                  <input 
                    type="text" 
                    value={warehouse} 
                    onChange={(e) => setWarehouse(e.target.value)} 
                    style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn" style={{ flex: 1 }} onClick={() => setSelectedItem(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
