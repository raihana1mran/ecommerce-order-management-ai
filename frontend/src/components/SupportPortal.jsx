import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, User, Send, CheckCircle, AlertCircle, PlusCircle, ArrowRight, X } from 'lucide-react';

export default function SupportPortal() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [inputText, setInputText] = useState('');
  const [activeTicketDetails, setActiveTicketDetails] = useState(null);
  
  // New ticket form states
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false);
  const [newOrderID, setNewOrderID] = useState('');
  const [newEmail, setNewEmail] = useState('customer@example.com');
  const [newSubject, setNewSubject] = useState('Order Location Help');

  const messagesEndRef = useRef(null);

  const fetchTickets = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/tickets');
      const data = await res.json();
      setTickets(data);
      
      // Auto select first ticket if none selected
      if (data.length > 0 && !selectedTicket) {
        setSelectedTicket(data[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTicketDetails = async (ticketId) => {
    try {
      const res = await fetch(`http://localhost:8000/api/tickets/${ticketId}`);
      const data = await res.json();
      setActiveTicketDetails(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    if (selectedTicket) {
      fetchTicketDetails(selectedTicket.ticket_id);
    }
  }, [selectedTicket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeTicketDetails]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const ticketId = selectedTicket.ticket_id;
    const userText = inputText;
    setInputText('');

    // Optimistically update UI
    if (activeTicketDetails) {
      const currentMsgs = JSON.parse(activeTicketDetails.messages_json);
      currentMsgs.push({
        sender: 'customer',
        text: userText,
        timestamp: new Date().toISOString()
      });
      setActiveTicketDetails({
        ...activeTicketDetails,
        messages_json: JSON.stringify(currentMsgs)
      });
    }

    try {
      const res = await fetch(`http://localhost:8000/api/tickets/${ticketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: userText, sender: 'customer' })
      });
      if (res.ok) {
        const data = await res.json();
        setActiveTicketDetails(data.ticket);
        fetchTickets(); // Refresh list to update timestamps/statuses
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:8000/api/tickets?order_id=${newOrderID}&customer_email=${newEmail}&subject=${newSubject}`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        setIsNewTicketOpen(false);
        setNewOrderID('');
        setSelectedTicket(data);
        fetchTickets();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveTicket = async (ticketId) => {
    try {
      // Send a resolving text from human supervisor
      const res = await fetch(`http://localhost:8000/api/tickets/${ticketId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: "Ticket marked as RESOLVED by Support Team.", sender: "human" })
      });
      if (res.ok) {
        fetchTickets();
        if (selectedTicket && selectedTicket.ticket_id === ticketId) {
          fetchTicketDetails(ticketId);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getStatusStyle = (status) => {
    switch (status.toUpperCase()) {
      case 'OPEN': return { color: 'var(--color-info)', bg: 'var(--color-info-bg)' };
      case 'ESCALATED': return { color: 'var(--color-warning)', bg: 'var(--color-warning-bg)' };
      default: return { color: 'var(--color-success)', bg: 'var(--color-success-bg)' };
    }
  };

  const messages = activeTicketDetails ? JSON.parse(activeTicketDetails.messages_json) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Support Operations</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Interact with the Agent 7 Customer Chatbot. Human overrides resolve escalated queues.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsNewTicketOpen(true)}>
          <PlusCircle size={16} /> Open Help Ticket
        </button>
      </div>

      {/* Main Chat Layout */}
      <div className="chat-container">
        
        {/* Sidebar of tickets */}
        <div className="chat-sidebar">
          <div style={{ padding: '16px', fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Active Tickets ({tickets.length})
          </div>
          {tickets.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              No tickets open.
            </div>
          ) : (
            tickets.map(tkt => {
              const theme = getStatusStyle(tkt.status);
              const isActive = selectedTicket && selectedTicket.ticket_id === tkt.ticket_id;
              return (
                <div 
                  key={tkt.id} 
                  className={`ticket-item ${isActive ? 'active' : ''}`}
                  onClick={() => setSelectedTicket(tkt)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.8rem', color: isActive ? 'var(--accent-primary)' : '#fff' }}>
                      {tkt.ticket_id}
                    </span>
                    <span className="badge" style={{ backgroundColor: theme.bg, color: theme.color, fontSize: '0.6rem', padding: '1px 6px' }}>
                      {tkt.status}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {tkt.subject}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {tkt.customer_email}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Chat Area */}
        <div className="chat-main">
          {selectedTicket && activeTicketDetails ? (
            <>
              {/* Chat Header */}
              <div className="chat-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{activeTicketDetails.subject}</h3>
                    {activeTicketDetails.order_id && (
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)', background: 'rgba(99,102,241,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                        Order: {activeTicketDetails.order_id}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ticket ID: {activeTicketDetails.ticket_id}</span>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  {activeTicketDetails.status === 'Escalated' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--color-warning-bg)', border: '1px solid rgba(245,158,11,0.2)', padding: '8px 12px', borderRadius: '6px', fontSize: '0.75rem', color: 'var(--color-warning)', fontWeight: 600 }}>
                      <AlertCircle size={14} /> Escalated to Human
                    </div>
                  )}
                  {activeTicketDetails.status !== 'Resolved' && (
                    <button className="btn" onClick={() => handleResolveTicket(activeTicketDetails.ticket_id)}>
                      <CheckCircle size={14} color="var(--color-success)" /> Close Ticket
                    </button>
                  )}
                </div>
              </div>

              {/* Chat Messages */}
              <div className="chat-messages">
                {messages.map((msg, idx) => {
                  const isUser = msg.sender === 'customer';
                  const isHuman = msg.sender === 'human';
                  let bubbleClass = 'chat-bubble-ai';
                  if (isUser) bubbleClass = 'chat-bubble-customer';
                  if (isHuman) bubbleClass = 'chat-bubble-human';

                  return (
                    <div 
                      key={idx} 
                      className={`chat-bubble ${bubbleClass}`}
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column',
                        gap: '2px' 
                      }}
                    >
                      <div style={{ fontSize: '0.85rem' }}>{msg.text}</div>
                      <span style={{ 
                        fontSize: '0.6rem', 
                        color: isUser ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)',
                        alignSelf: isUser ? 'flex-end' : 'flex-start',
                        marginTop: '4px'
                      }}>
                        {msg.sender.toUpperCase()}
                      </span>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              {activeTicketDetails.status === 'Resolved' ? (
                <div style={{ padding: '16px 20px', background: 'rgba(255,255,255,0.01)', borderTop: '1px solid var(--border-color)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600 }}>
                  This ticket has been marked as Resolved.
                </div>
              ) : (
                <form onSubmit={handleSendMessage} className="chat-input-area">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type message as the customer (e.g. 'Where is my order?', 'Cancel my order')..."
                    className="chat-input"
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '10px 20px' }}>
                    <Send size={14} /> Send
                  </button>
                </form>
              )}
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexGrow: 1, color: 'var(--text-muted)', gap: '12px' }}>
              <MessageSquare size={36} />
              <span>Select an active ticket from the list or open a new one.</span>
            </div>
          )}
        </div>

      </div>

      {/* --- CREATE NEW TICKET MODAL --- */}
      {isNewTicketOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Open AI Support Ticket</h2>
              <button onClick={() => setIsNewTicketOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Associated Order ID (Optional)</label>
                <input 
                  type="text" 
                  value={newOrderID}
                  onChange={(e) => setNewOrderID(e.target.value)}
                  placeholder="e.g. ORD-SHO-1234"
                  style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Customer Email Address</label>
                <input 
                  type="email" 
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Issue Subject</label>
                <select 
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  style={{ width: '100%', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}
                >
                  <option value="Where is my order?">Where is my order? (Tracking help)</option>
                  <option value="Cancel my order">Request Cancellation</option>
                  <option value="Change shipping address">Update Shipping Address</option>
                  <option value="Refund or Return Query">Returns and Refund Policy Help</option>
                  <option value="Other billing query">Billing/Payment Issue</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn" style={{ flex: 1 }} onClick={() => setIsNewTicketOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Initialize Chatbot</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
