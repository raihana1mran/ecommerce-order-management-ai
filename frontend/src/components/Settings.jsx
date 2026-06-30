import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Key, Globe, Eye, EyeOff } from 'lucide-react';

export default function Settings() {
  const [settingsMap, setSettingsMap] = useState({});
  const [showKeys, setShowKeys] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [activeCarrierFilter, setActiveCarrierFilter] = useState("");

  const handleSystemReset = async () => {
    if (!confirm("Are you sure you want to completely reset the dashboard? All orders, logs, and tickets will be permanently deleted and inventory stock levels will reset to default baseline counts.")) return;
    setIsResetting(true);
    try {
      const res = await fetch('http://localhost:8000/api/system/reset', {
        method: 'POST'
      });
      if (res.ok) {
        alert("Dashboard has been reset successfully!");
        window.location.reload();
      } else {
        alert("Failed to reset database.");
      }
    } catch (err) {
      console.error(err);
      alert("Error resetting database.");
    } finally {
      setIsResetting(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/settings');
      const data = await res.json();
      setSettingsMap(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleValueChange = (key, value) => {
    setSettingsMap(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        value: value
      }
    }));
  };

  const toggleShowKey = (key) => {
    setShowKeys(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    const payload = Object.keys(settingsMap).map(key => ({
      key: key,
      value: settingsMap[key].value || ""
    }));

    try {
      const res = await fetch('http://localhost:8000/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert("Credentials and settings updated successfully! AI Agents re-loaded configuration keys.");
        fetchSettings();
      } else {
        alert("Failed to save settings.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  // Group settings for nice visual hierarchy
  const keys = Object.keys(settingsMap);
  const aiKeys = keys.filter(k => k === "openrouter_key" || k === "openai_key");
  const ecomKeys = keys.filter(k => 
    k.includes("shopify") || 
    k.includes("woocommerce") || 
    k.includes("wix") || 
    k.includes("wordpress") || 
    k.includes("amazon") || 
    k.includes("flipkart") || 
    k.includes("meesho")
  );
  const erpKeys = keys.filter(k => k.includes("erp"));
  const carrierCredKeys = keys.filter(k => k.startsWith("carrier_") && !k.endsWith("_enabled"));
  const filteredCarrierCredKeys = activeCarrierFilter === ""
    ? []
    : carrierCredKeys.filter(k => k.toLowerCase().includes(activeCarrierFilter.toLowerCase()));

  const carrierEnabledKeys = keys.filter(k => k.startsWith("carrier_") && k.endsWith("_enabled"));
  const filteredCarrierEnabledKeys = activeCarrierFilter === ""
    ? []
    : carrierEnabledKeys.filter(k => k.toLowerCase().includes(activeCarrierFilter.toLowerCase()));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Platform Settings</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Configure API credentials, store webhooks, and AI provider parameters. Settings persist in the database.
        </p>
      </div>

      <form onSubmit={handleSave} className="card settings-grid">
        
        {/* Section: AI Keys */}
        <div className="settings-group">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
            <Key size={16} color="var(--accent-primary)" /> AI Model Providers
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '16px' }}>
            Enter API keys to enable live responses for the support chatbot and risk analyzers instead of rule simulators.
          </p>
          
          {aiKeys.map(key => (
            <div key={key} className="settings-row">
              <span className="settings-label">{settingsMap[key].description.split("for")[0]}</span>
              <div style={{ position: 'relative' }}>
                <input 
                  type={showKeys[key] ? "text" : "password"} 
                  value={settingsMap[key].value || ""}
                  onChange={(e) => handleValueChange(key, e.target.value)}
                  placeholder="Paste credential token here..."
                  className="settings-input"
                />
                <button
                  type="button"
                  onClick={() => toggleShowKey(key)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  {showKeys[key] ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <span className="settings-desc">{settingsMap[key].description}</span>
            </div>
          ))}
        </div>

        {/* Section: eCommerce Integrations */}
        <div className="settings-group">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
            <Globe size={16} color="var(--accent-primary)" /> eCommerce Connectors
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '16px' }}>
            Choose your active e-commerce store platform and provide credentials. Only the chosen platform will be active and visible in your dashboard.
          </p>

          {/* Active Store Channel Dropdown Selection */}
          {settingsMap["active_store_channel"] && (
            <div className="settings-row" style={{ marginBottom: '20px' }}>
              <span className="settings-label">ACTIVE PLATFORM</span>
              <select 
                value={settingsMap["active_store_channel"].value || "Unified Hub"}
                onChange={(e) => handleValueChange("active_store_channel", e.target.value)}
                className="settings-input"
                style={{ cursor: 'pointer' }}
              >
                <option value="Unified Hub">Unified Hub (Show All Platforms)</option>
                <option value="Shopify">Shopify Store Only</option>
                <option value="WooCommerce">WooCommerce Store Only</option>
                <option value="Wix">Wix eCommerce Only</option>
                <option value="WordPress">WordPress Site Only</option>
                <option value="Amazon">Amazon Marketplace Only</option>
                <option value="Flipkart">Flipkart Seller Hub Only</option>
                <option value="Meesho">Meesho Supplier Shop Only</option>
              </select>
              <span className="settings-desc">Dashboard KPIs, catalog stock pages, and order registers will scope to this active channel.</span>
            </div>
          )}

          {/* Conditional Credentials Input Fields */}
          {(() => {
            const selectedChannel = settingsMap["active_store_channel"]?.value || "Unified Hub";
            const visibleEcomKeys = selectedChannel === "Unified Hub" 
              ? ecomKeys 
              : ecomKeys.filter(k => k.toLowerCase().includes(selectedChannel.toLowerCase()));

            if (visibleEcomKeys.length === 0 && selectedChannel !== "Unified Hub") {
              return (
                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', borderRadius: '6px' }}>
                  No credential details required for {selectedChannel}.
                </div>
              );
            }

            return visibleEcomKeys.map(key => (
              <div key={key} className="settings-row">
                <span className="settings-label">{key.replaceAll("_", " ").toUpperCase()}</span>
                <div style={{ position: 'relative' }}>
                  <input 
                    type={key.includes("secret") || key.includes("token") || key.includes("key") ? (showKeys[key] ? "text" : "password") : "text"} 
                    value={settingsMap[key].value || ""}
                    onChange={(e) => handleValueChange(key, e.target.value)}
                    placeholder="Enter integration endpoint details..."
                    className="settings-input"
                  />
                  {(key.includes("secret") || key.includes("token") || key.includes("key")) && (
                    <button
                      type="button"
                      onClick={() => toggleShowKey(key)}
                      style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                    >
                      {showKeys[key] ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                </div>
                <span className="settings-desc">{settingsMap[key].description}</span>
              </div>
            ));
          })()}
        </div>

        {/* Section: Logistics Integrations */}
        <div className="settings-group">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
            <Globe size={16} color="var(--accent-primary)" /> Courier Integrations
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '16px' }}>
            Configure account API tokens and toggle active logistics carriers.
          </p>

          {/* Active Shipping Provider Dropdown Selection */}
          <div className="settings-row" style={{ marginBottom: '20px' }}>
            <span className="settings-label">ACTIVE CARRIER</span>
            <select 
              value={activeCarrierFilter}
              onChange={(e) => setActiveCarrierFilter(e.target.value)}
              className="settings-input"
              style={{ cursor: 'pointer' }}
            >
              <option value="">-- Select a Shipping Provider --</option>
              <option value="delhivery">Delhivery</option>
              <option value="bluedart">Blue Dart</option>
              <option value="dtdc">DTDC</option>
              <option value="xpressbees">XpressBees</option>
              <option value="indiapost">India Post</option>
              <option value="fedex">FedEx Express</option>
              <option value="dhl">DHL Express</option>
              <option value="ups">UPS</option>
              <option value="aramex">Aramex</option>
              <option value="shadowfax">Shadowfax</option>
              <option value="gati">Gati</option>
              <option value="ekart">Ekart Logistics</option>
            </select>
            <span className="settings-desc">Choose a specific shipping provider to configure credentials and toggle status.</span>
          </div>

          {/* Individual Carrier Credentials */}
          {activeCarrierFilter !== "" && (
            <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '12px' }}>
                Carrier Credentials & API Tokens
              </h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: '16px' }}>
                Provide account credentials and API tokens for your contracted shipping providers.
              </p>
              {filteredCarrierCredKeys.length === 0 ? (
                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.01)', color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-color)' }}>
                  No credential variables found for selected carrier.
                </div>
              ) : (
                filteredCarrierCredKeys.map(key => (
                  <div key={key} className="settings-row">
                    <span className="settings-label">{key.replace("carrier_", "").toUpperCase().replaceAll("_", " ")}</span>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type={showKeys[key] ? "text" : "password"} 
                        value={settingsMap[key].value || ""}
                        onChange={(e) => handleValueChange(key, e.target.value)}
                        placeholder="Enter API token / key..."
                        className="settings-input"
                      />
                      <button
                        type="button"
                        onClick={() => toggleShowKey(key)}
                        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                      >
                        {showKeys[key] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <span className="settings-desc">{settingsMap[key].description}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Checkbox grid for active shipping providers */}
          {activeCarrierFilter !== "" && (
            <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '12px' }}>
                Active Shipping Carriers Checklist
              </h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: '16px' }}>
                Checked carriers are active and queried for rate comparisons by the Shipping Agent. Unchecked carriers are disabled.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                {filteredCarrierEnabledKeys.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', padding: '12px', color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center' }}>
                    No carrier checkbox matching selection.
                  </div>
                ) : (
                  filteredCarrierEnabledKeys.map(key => {
                    const carrierName = key.replace("carrier_", "").replace("_enabled", "").toUpperCase().replaceAll("_", " ");
                    const isEnabled = settingsMap[key]?.value === "true";
                    return (
                      <label 
                        key={key} 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '8px', 
                          padding: '10px 12px', 
                          background: 'rgba(255,255,255,0.01)', 
                          border: '1px solid var(--border-color)', 
                          borderRadius: 'var(--radius-sm)',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: isEnabled ? 'var(--text-primary)' : 'var(--text-muted)',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <input 
                          type="checkbox"
                          checked={isEnabled}
                          onChange={(e) => handleValueChange(key, e.target.checked ? "true" : "false")}
                          style={{ cursor: 'pointer' }}
                        />
                        {carrierName}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Save Controls */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={isSaving}
          >
            <Save size={16} />
            {isSaving ? 'Persisting Credentials...' : 'Save Configuration'}
          </button>
        </div>

      </form>

      {/* Danger Zone: System Reset */}
      <div className="card" style={{ border: '1px solid rgba(239, 68, 68, 0.2)', background: 'rgba(239, 68, 68, 0.02)', display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 700, color: 'var(--color-danger)' }}>
          System Administration
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
          Reset the platform database to a fresh state. This will delete all simulated orders, agent processing logs, and support tickets, and restore item inventories to their default baseline stock levels.
        </p>
        <div>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleSystemReset}
            disabled={isResetting}
          >
            {isResetting ? 'Resetting System Data...' : 'Reset Dashboard Data'}
          </button>
        </div>
      </div>

    </div>
  );
}
