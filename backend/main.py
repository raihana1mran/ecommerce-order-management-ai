from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
import json
import datetime
import random

# Import DB and models
from backend.database import engine, Base, get_db
from backend.models import Order, Inventory, AgentLog, Ticket, CredentialSetting
from backend import schemas
from backend.orchestrator import OrderOrchestrator
from backend.agents.reporting import ReportingAgent
from backend.agents.returns import ReturnRefundAgent
from backend.agents.support import CustomerSupportAgent

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Order Management AI Agent Platform API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Seed database on startup if empty
@app.on_event("startup")
def startup_populate_db():
    db = next(get_db())
    # Seeding inventory is disabled to allow empty inventory slate
        
    # 2. Seed default settings
    default_keys = [
        {"key": "openrouter_key", "value": "", "description": "OpenRouter API Key for live LLM chatbot responses"},
        {"key": "openai_key", "value": "", "description": "OpenAI API Key (alternative model provider)"},
        {"key": "shopify_store_url", "value": "https://my-mock-store.myshopify.com", "description": "Shopify Admin Store URL"},
        {"key": "shopify_access_token", "value": "", "description": "Shopify Admin API Access Token"},
        {"key": "woocommerce_url", "value": "https://my-mock-wc-store.com", "description": "WooCommerce REST URL"},
        {"key": "woocommerce_consumer_key", "value": "", "description": "WooCommerce Consumer Key"},
        {"key": "woocommerce_consumer_secret", "value": "", "description": "WooCommerce Consumer Secret"},
        {"key": "wix_api_key", "value": "", "description": "Wix Store API Token"},
        {"key": "wordpress_url", "value": "https://my-mock-wp-store.com", "description": "WordPress REST URL"},
        {"key": "wordpress_api_key", "value": "", "description": "WordPress Application Password / API Key"},
        {"key": "amazon_merchant_id", "value": "", "description": "Amazon Merchant Token / Seller ID"},
        {"key": "amazon_aws_access_key", "value": "", "description": "Amazon AWS Access Key ID for SP-API"},
        {"key": "flipkart_seller_id", "value": "", "description": "Flipkart Seller Username / ID"},
        {"key": "flipkart_api_token", "value": "", "description": "Flipkart SP-API Access Token"},
        {"key": "meesho_api_key", "value": "", "description": "Meesho Supplier Panel API Token"},
        {"key": "carrier_delhivery_api_key", "value": "delh_mock_key_9982173", "description": "Delhivery REST API Endpoint Token"},
        {"key": "carrier_bluedart_license_key", "value": "blue_mock_lic_1102948", "description": "Blue Dart Web Services License Key"},
        {"key": "carrier_dtdc_api_key", "value": "dtdc_mock_api_3847291", "description": "DTDC Merchant Web API Key"},
        {"key": "carrier_xpressbees_token", "value": "xprs_mock_tok_8849201", "description": "XpressBees API Authentication Token"},
        {"key": "carrier_indiapost_account_id", "value": "post_mock_acct_5521", "description": "India Post Speed Post Customer Account ID"},
        {"key": "carrier_fedex_api_key", "value": "fedx_mock_key_0029381", "description": "FedEx Web Services Access API Key"},
        {"key": "carrier_dhl_api_key", "value": "dhlex_mock_api_773921", "description": "DHL Express Global API Access Key"},
        {"key": "carrier_ups_api_key", "value": "ups_mock_license_66551", "description": "UPS Developer Portal Access API Key"},
        {"key": "carrier_aramex_api_key", "value": "aram_mock_key_554921", "description": "Aramex Web Services Authenticated Key"},
        {"key": "carrier_shadowfax_token", "value": "shdw_mock_tok_443921", "description": "Shadowfax Logistics API Token"},
        {"key": "carrier_gati_api_key", "value": "gati_mock_key_221039", "description": "Gati KWE Client API Access Key"},
        {"key": "carrier_ekart_token", "value": "ekrt_mock_tok_339281", "description": "Ekart Logistics Partner Integration Token"},
        {"key": "active_erp", "value": "Odoo", "description": "Active ERP Platform selected by the customer (SAP, Oracle NetSuite, Odoo, Zoho ERP, Microsoft Dynamics, Tally)"},
        {"key": "erp_api_url", "value": "https://odoo.mycompany.com/api", "description": "Active ERP Base API Endpoint Url"},
        {"key": "erp_api_token", "value": "", "description": "Active ERP Authentication Token or API Key"},
        {"key": "active_store_channel", "value": "Unified Hub", "description": "Active Sales Channel (Shopify, WooCommerce, Wix, WordPress, Amazon, Flipkart, Meesho, Unified Hub)"},
        {"key": "carrier_delhivery_enabled", "value": "true", "description": "Enable Delhivery shipping"},
        {"key": "carrier_bluedart_enabled", "value": "true", "description": "Enable Blue Dart shipping"},
        {"key": "carrier_dtdc_enabled", "value": "true", "description": "Enable DTDC shipping"},
        {"key": "carrier_xpressbees_enabled", "value": "true", "description": "Enable XpressBees shipping"},
        {"key": "carrier_indiapost_enabled", "value": "true", "description": "Enable India Post shipping"},
        {"key": "carrier_fedex_enabled", "value": "true", "description": "Enable FedEx Express shipping"},
        {"key": "carrier_dhl_enabled", "value": "true", "description": "Enable DHL Express shipping"},
        {"key": "carrier_ups_enabled", "value": "true", "description": "Enable UPS shipping"},
        {"key": "carrier_aramex_enabled", "value": "true", "description": "Enable Aramex shipping"},
        {"key": "carrier_shadowfax_enabled", "value": "true", "description": "Enable Shadowfax shipping"},
        {"key": "carrier_gati_enabled", "value": "true", "description": "Enable Gati shipping"},
        {"key": "carrier_ekart_enabled", "value": "true", "description": "Enable Ekart Logistics shipping"}
    ]
    for setting in default_keys:
        exists = db.query(CredentialSetting).filter(CredentialSetting.key == setting["key"]).first()
        if not exists:
            db.add(CredentialSetting(
                key=setting["key"],
                value=setting["value"],
                description=setting["description"]
            ))
    db.commit()

# --- Order Routes ---

@app.post("/api/orders/simulate", status_code=status.HTTP_202_ACCEPTED)
def simulate_incoming_order(
    payload: schemas.OrderSimulationInput,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    Simulates receiving a new order from a platform. Runs the Capture Agent
    immediately, then registers a background task to process the rest of
    the 10-agent orchestration loop.
    """
    orchestrator = OrderOrchestrator(db)
    
    # 1. Map simulation input to create schema
    # Taxes = 18%, Discounts = 10% on random basis
    subtotal = sum(item.price * item.quantity for item in payload.items)
    tax = round(subtotal * 0.18, 2)
    discount = round(subtotal * 0.05, 2)
    total = round(subtotal + tax - discount, 2)
    
    create_schema = schemas.OrderCreateSchema(
        platform=payload.platform,
        customer_name=payload.customer_name,
        customer_email=payload.customer_email,
        customer_phone="+1-555-019-2831",
        shipping_address=payload.shipping_address,
        payment_method=payload.payment_method,
        payment_status="Pending",
        total_amount=total,
        tax_amount=tax,
        discount_amount=discount,
        items=payload.items
    )
    
    # 2. Run capture synchronously to establish database ID
    order_id = orchestrator.process_new_order_pipeline(create_schema)
    
    # 3. Queue agents pipeline in background
    background_tasks.add_task(orchestrator.execute_pipeline_background, order_id)
    
    return {"order_id": order_id, "status": "Queued for AI Agent Processing"}

@app.get("/api/orders", response_model=List[schemas.OrderResponseSchema])
def get_orders(db: Session = Depends(get_db)):
    return db.query(Order).order_by(Order.created_at.desc()).all()

@app.get("/api/orders/{order_id}", response_model=schemas.OrderResponseSchema)
def get_order_by_id(order_id: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@app.post("/api/orders/{order_id}/return")
def return_order(order_id: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    returns_agent = ReturnRefundAgent(db)
    success = returns_agent.run(order, reason="Customer Initiated Return (Dashboard Action)")
    
    if not success:
        raise HTTPException(status_code=400, detail="Return policy validation failed or order not delivered.")
        
    return {"status": "Success", "message": "Order return processed and refund issued."}

@app.post("/api/orders/{order_id}/cancel")
def cancel_order(order_id: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    if order.status in ["Shipped", "Delivered", "Returned"]:
        raise HTTPException(status_code=400, detail="Cannot cancel orders that have already been shipped or completed.")
        
    order.status = "Cancelled"
    order.payment_status = "Cancelled"
    db.commit()
    
    # Log cancel event
    log_entry = AgentLog(
        order_id=order_id,
        agent_name="Order Management Platform",
        log_level="WARNING",
        message="Order manually cancelled via administrative override."
    )
    db.add(log_entry)
    db.commit()
    
    return {"status": "Success", "message": "Order successfully cancelled."}

@app.post("/api/system/reset")
def reset_database(db: Session = Depends(get_db)):
    try:
        # Clear logs, tickets, orders
        db.query(AgentLog).delete()
        db.query(Ticket).delete()
        db.query(Order).delete()
        
        # Reset inventory to default startup seed values
        db.query(Inventory).delete()
        products = [
            {"sku": "SKU-LAP-772", "name": "MacBook Pro 14-inch M3", "stock": 15},
            {"sku": "SKU-PHN-883", "name": "iPhone 15 Pro Max 256GB", "stock": 25},
            {"sku": "SKU-EAR-991", "name": "Sony WH-1000XM5 ANC Headphones", "stock": 40},
            {"sku": "SKU-KB-112", "name": "Keychron K2 Mechanical Keyboard", "stock": 80},
            {"sku": "SKU-MON-445", "name": "Dell UltraSharp 27-inch 4K Monitor", "stock": 12}
        ]
        for p in products:
            item = Inventory(
                sku=p["sku"],
                name=p["name"],
                stock_shopify=p["stock"],
                stock_woocommerce=p["stock"] + 2,
                stock_wix=p["stock"] - 3,
                stock_wordpress=p["stock"] - 1,
                stock_amazon=p["stock"] + 5,
                stock_flipkart=p["stock"] + 4,
                stock_meesho=p["stock"] + 8,
                total_stock=p["stock"] * 7 + 15,
                low_stock_threshold=10,
                warehouse_location="Central Warehouse"
            )
            db.add(item)
            
        # Re-set active_store_channel to default Unified Hub
        active_channel_setting = db.query(CredentialSetting).filter(CredentialSetting.key == "active_store_channel").first()
        if active_channel_setting:
            active_channel_setting.value = "Unified Hub"
            
        db.commit()
        return {"status": "success", "message": "Database reset to fresh state successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# --- Inventory Routes ---

@app.get("/api/inventory", response_model=List[schemas.InventoryResponseSchema])
def get_inventory(db: Session = Depends(get_db)):
    return db.query(Inventory).all()

@app.put("/api/inventory/{sku}", response_model=schemas.InventoryResponseSchema)
def update_inventory_sku(sku: str, payload: schemas.InventoryUpdateSchema, db: Session = Depends(get_db)):
    item = db.query(Inventory).filter(Inventory.sku == sku).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
        
    if payload.stock_shopify is not None:
        item.stock_shopify = payload.stock_shopify
    if payload.stock_woocommerce is not None:
        item.stock_woocommerce = payload.stock_woocommerce
    if payload.stock_wix is not None:
        item.stock_wix = payload.stock_wix
    if payload.stock_wordpress is not None:
        item.stock_wordpress = payload.stock_wordpress
        
    # Re-calculate total
    item.total_stock = item.stock_shopify + item.stock_woocommerce + item.stock_wix + item.stock_wordpress
    
    if payload.low_stock_threshold is not None:
        item.low_stock_threshold = payload.low_stock_threshold
    if payload.warehouse_location is not None:
        item.warehouse_location = payload.warehouse_location
        
    db.commit()
    db.refresh(item)
    return item

# --- Agent Log Routes ---

@app.get("/api/logs", response_model=List[schemas.AgentLogResponseSchema])
def get_agent_logs(order_id: Optional[str] = None, limit: int = 100, db: Session = Depends(get_db)):
    query = db.query(AgentLog)
    if order_id:
        query = query.filter(AgentLog.order_id == order_id)
    return query.order_by(AgentLog.timestamp.desc()).limit(limit).all()

# --- Customer Support / Ticket Routes ---

@app.get("/api/tickets", response_model=List[schemas.TicketResponseSchema])
def get_tickets(db: Session = Depends(get_db)):
    return db.query(Ticket).order_by(Ticket.created_at.desc()).all()

@app.get("/api/tickets/{ticket_id}", response_model=schemas.TicketResponseSchema)
def get_ticket(ticket_id: str, db: Session = Depends(get_db)):
    tkt = db.query(Ticket).filter(Ticket.ticket_id == ticket_id).first()
    if not tkt:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return tkt

@app.post("/api/tickets", response_model=schemas.TicketResponseSchema)
def create_ticket(order_id: Optional[str] = None, customer_email: str = "customer@example.com", subject: str = "Order Status Inquiry", db: Session = Depends(get_db)):
    ticket_id = f"TKT-{datetime.datetime.now().strftime('%m%d%H%M')}-{random.randint(10, 99)}"
    
    # Initialize with default greeting message
    initial_msg = [
        {
            "sender": "ai",
            "text": f"Hello! I am your AI Support Assistant. I've opened ticket {ticket_id} for you. How can I help you with your order?",
            "timestamp": datetime.datetime.now().isoformat()
        }
    ]
    
    tkt = Ticket(
        ticket_id=ticket_id,
        order_id=order_id,
        customer_email=customer_email,
        subject=subject,
        status="Open",
        messages_json=json.dumps(initial_msg)
    )
    db.add(tkt)
    db.commit()
    db.refresh(tkt)
    return tkt

@app.post("/api/tickets/{ticket_id}/messages")
def send_ticket_message(ticket_id: str, payload: schemas.TicketMessageCreateSchema, db: Session = Depends(get_db)):
    tkt = db.query(Ticket).filter(Ticket.ticket_id == ticket_id).first()
    if not tkt:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    # 1. Parse current messages
    try:
        messages = json.loads(tkt.messages_json)
    except:
        messages = []
        
    # 2. Append new user message
    user_msg = {
        "sender": payload.sender,
        "text": payload.text,
        "timestamp": datetime.datetime.now().isoformat()
    }
    messages.append(user_msg)
    
    # Update ticket status if coming from human admin override
    if payload.sender == "human":
        tkt.status = "Resolved"
        
    # 3. If sender is customer, trigger CustomerSupportAgent response
    ai_reply = None
    if payload.sender == "customer" and tkt.status != "Resolved":
        support_agent = CustomerSupportAgent(db)
        ai_reply = support_agent.run(tkt, payload.text)
        
        # Append AI response
        ai_msg = {
            "sender": "ai",
            "text": ai_reply,
            "timestamp": datetime.datetime.now().isoformat()
        }
        messages.append(ai_msg)
        
    tkt.messages_json = json.dumps(messages)
    tkt.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(tkt)
    
    return {
        "ticket": tkt,
        "ai_response": ai_reply
    }

# --- Reporting Route ---

@app.get("/api/reports")
def get_reports(db: Session = Depends(get_db)):
    reporting_agent = ReportingAgent(db)
    return reporting_agent.run()

# --- Settings / Credentials Routes ---

@app.get("/api/settings")
def get_settings(db: Session = Depends(get_db)):
    settings_records = db.query(CredentialSetting).all()
    return {setting.key: {"value": setting.value, "description": setting.description} for setting in settings_records}

@app.post("/api/settings")
def update_settings(payload: List[schemas.CredentialUpdateSchema], db: Session = Depends(get_db)):
    for setting in payload:
        record = db.query(CredentialSetting).filter(CredentialSetting.key == setting.key).first()
        if record:
            record.value = setting.value
        else:
            db.add(CredentialSetting(key=setting.key, value=setting.value, description="Custom credential"))
    db.commit()
    return {"status": "Success", "message": "Settings updated successfully."}
