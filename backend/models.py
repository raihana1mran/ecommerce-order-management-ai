from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.sql import func
from backend.database import Base

class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String, unique=True, index=True, nullable=False)
    platform = Column(String, nullable=False)  # Shopify, WooCommerce, Wix, WordPress
    customer_name = Column(String, nullable=False)
    customer_email = Column(String, nullable=False)
    customer_phone = Column(String, nullable=True)
    shipping_address = Column(String, nullable=False)
    payment_method = Column(String, nullable=False)  # Stripe, Razorpay, COD, UPI, PayPal
    payment_status = Column(String, default="Pending")  # Pending, Paid, Failed
    total_amount = Column(Float, nullable=False)
    tax_amount = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    items_json = Column(Text, nullable=False)  # JSON-encoded list of items
    status = Column(String, default="Captured")  # Captured, Payment Verified, Processing, Shipped, Delivered, Cancelled, Returned
    fraud_score = Column(Integer, default=0)  # 0 to 100
    fraud_status = Column(String, default="Low Risk")  # Low Risk, Medium Risk, High Risk
    warehouse_assigned = Column(String, nullable=True)
    courier_assigned = Column(String, nullable=True)
    tracking_number = Column(String, nullable=True)
    tracking_status = Column(String, nullable=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

class Inventory(Base):
    __tablename__ = "inventory"

    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    stock_shopify = Column(Integer, default=0)
    stock_woocommerce = Column(Integer, default=0)
    stock_wix = Column(Integer, default=0)
    stock_wordpress = Column(Integer, default=0)
    stock_amazon = Column(Integer, default=0)
    stock_flipkart = Column(Integer, default=0)
    stock_meesho = Column(Integer, default=0)
    total_stock = Column(Integer, default=0)
    low_stock_threshold = Column(Integer, default=10)
    warehouse_location = Column(String, default="Central Warehouse")

class AgentLog(Base):
    __tablename__ = "agent_logs"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String, index=True, nullable=True)
    agent_name = Column(String, nullable=False)  # Agent 1 to 10
    log_level = Column(String, default="INFO")  # INFO, WARNING, ERROR, SUCCESS
    message = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=func.now())

class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(String, unique=True, index=True, nullable=False)
    order_id = Column(String, nullable=True)
    customer_email = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    status = Column(String, default="Open")  # Open, Resolved, Escalated
    messages_json = Column(Text, default="[]")  # JSON-encoded array of message objects: {"sender": "customer|ai|human", "text": "...", "timestamp": "..."}
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

class CredentialSetting(Base):
    __tablename__ = "credentials"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String, unique=True, index=True, nullable=False)
    value = Column(String, nullable=True)
    description = Column(String, nullable=True)
