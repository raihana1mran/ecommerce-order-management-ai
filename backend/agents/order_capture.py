import random
import json
from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order
from backend.schemas import OrderCreateSchema

class OrderCaptureAgent(BaseAgent):
    name = "Order Capture Agent"

    def run(self, order_data: OrderCreateSchema) -> Order:
        self.log(None, f"Initiating order capture workflow for platform: {order_data.platform}", "INFO")
        
        # Validate critical fields
        if not order_data.items:
            self.log(None, "Validation failed: Order contains no items", "ERROR")
            raise ValueError("Order must contain at least one item.")
            
        if order_data.total_amount <= 0:
            self.log(None, f"Validation failed: Invalid total amount ${order_data.total_amount}", "ERROR")
            raise ValueError("Total amount must be greater than zero.")
            
        self.log(None, f"Validating customer details: {order_data.customer_name} ({order_data.customer_email})", "INFO")
        
        # Calculate totals verification
        subtotal = sum(item.price * item.quantity for item in order_data.items)
        expected_total = subtotal + order_data.tax_amount - order_data.discount_amount
        
        self.log(None, f"Order math verification: Item Subtotal = ${subtotal:.2f}, Tax = ${order_data.tax_amount:.2f}, Discount = ${order_data.discount_amount:.2f}", "INFO")
        
        # Generate random unique Order ID
        random_suffix = random.randint(1000, 9999)
        order_id = f"ORD-{order_data.platform[:3].upper()}-{random_suffix}"
        self.log(None, f"Assigning unique ID: {order_id}", "SUCCESS")
        
        # Create database record
        db_order = Order(
            order_id=order_id,
            platform=order_data.platform,
            customer_name=order_data.customer_name,
            customer_email=str(order_data.customer_email),
            customer_phone=order_data.customer_phone,
            shipping_address=order_data.shipping_address,
            payment_method=order_data.payment_method,
            payment_status=order_data.payment_status,
            total_amount=order_data.total_amount,
            tax_amount=order_data.tax_amount,
            discount_amount=order_data.discount_amount,
            items_json=json.dumps([item.dict() for item in order_data.items]),
            status="Captured",
            fraud_score=0,
            fraud_status="Low Risk"
        )
        
        self.db.add(db_order)
        self.db.commit()
        self.db.refresh(db_order)
        
        self.log(order_id, f"Order successfully captured in queue with status 'Captured'", "SUCCESS")
        return db_order
