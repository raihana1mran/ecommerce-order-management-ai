from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime

class OrderItemSchema(BaseModel):
    sku: str
    name: str
    quantity: int
    price: float

class OrderCreateSchema(BaseModel):
    platform: str  # Shopify, WooCommerce, Wix, WordPress
    customer_name: str
    customer_email: EmailStr
    customer_phone: Optional[str] = None
    shipping_address: str
    payment_method: str
    payment_status: Optional[str] = "Pending"
    total_amount: float
    tax_amount: Optional[float] = 0.0
    discount_amount: Optional[float] = 0.0
    items: List[OrderItemSchema]

class OrderResponseSchema(BaseModel):
    id: int
    order_id: str
    platform: str
    customer_name: str
    customer_email: str
    customer_phone: Optional[str]
    shipping_address: str
    payment_method: str
    payment_status: str
    total_amount: float
    tax_amount: float
    discount_amount: float
    items_json: str
    status: str
    fraud_score: int
    fraud_status: str
    warehouse_assigned: Optional[str]
    courier_assigned: Optional[str]
    tracking_number: Optional[str]
    tracking_status: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class OrderSimulationInput(BaseModel):
    platform: str
    customer_name: str
    customer_email: str
    shipping_address: str
    payment_method: str
    items: List[OrderItemSchema]

class InventoryResponseSchema(BaseModel):
    id: int
    sku: str
    name: str
    stock_shopify: int
    stock_woocommerce: int
    stock_wix: int
    stock_wordpress: int
    total_stock: int
    low_stock_threshold: int
    warehouse_location: str

    class Config:
        from_attributes = True

class InventoryUpdateSchema(BaseModel):
    stock_shopify: Optional[int] = None
    stock_woocommerce: Optional[int] = None
    stock_wix: Optional[int] = None
    stock_wordpress: Optional[int] = None
    low_stock_threshold: Optional[int] = None
    warehouse_location: Optional[str] = None

class AgentLogResponseSchema(BaseModel):
    id: int
    order_id: Optional[str]
    agent_name: str
    log_level: str
    message: str
    timestamp: datetime

    class Config:
        from_attributes = True

class TicketMessageSchema(BaseModel):
    sender: str  # customer, ai, human
    text: str
    timestamp: str

class TicketResponseSchema(BaseModel):
    id: int
    ticket_id: str
    order_id: Optional[str]
    customer_email: str
    subject: str
    status: str
    messages_json: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class TicketMessageCreateSchema(BaseModel):
    text: str
    sender: str = "customer"

class CredentialUpdateSchema(BaseModel):
    key: str
    value: str
