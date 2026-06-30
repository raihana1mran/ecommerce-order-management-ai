import datetime
import random
from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order

class ReturnRefundAgent(BaseAgent):
    name = "Return & Refund Agent"

    def run(self, order: Order, reason: str = "Customer choice") -> bool:
        self.log(order.order_id, f"Processing return request for order {order.order_id}. Reason: {reason}", "INFO")
        
        # 1. Policy Validation
        # Verify order status is delivered
        if order.status != "Delivered":
            self.log(order.order_id, f"Return rejected: Order status is '{order.status}'. Returns are only eligible for delivered orders.", "ERROR")
            return False
            
        # Verify return window (mocking check: say order created within 30 days is valid, otherwise check dates)
        order_age_days = (datetime.datetime.utcnow() - order.created_at).days
        if order_age_days > 30:
            self.log(order.order_id, f"Return rejected: Order date ({order.created_at.strftime('%Y-%m-%d')}) exceeds our 30-day return policy window ({order_age_days} days elapsed).", "ERROR")
            return False
            
        self.log(order.order_id, "Return policy validation: APPROVED (within 30 days, status: Delivered)", "SUCCESS")
        
        # 2. Refund calculation & product verification simulation
        refund_subtotal = order.total_amount
        restocking_fee = 5.00  # $5.00 flat restocking fee
        refund_total = max(0.0, refund_subtotal - restocking_fee)
        
        self.log(order.order_id, f"Refund calculations: Total amount = ${refund_subtotal:.2f}, Deducting shipping/restocking fee = ${restocking_fee:.2f}. Total Refund Credit: ${refund_total:.2f}", "INFO")
        
        # 3. Return label generation
        carrier = order.courier_assigned or "DTDC"
        return_tracking_num = f"RET-{carrier[:3].upper()}-{random.randint(100000, 999999)}"
        self.log(order.order_id, f"Created reverse logistics return label with {carrier}. Return tracking: {return_tracking_num}", "SUCCESS")
        
        # 4. Process Refund & Update order records
        order.status = "Returned"
        order.payment_status = "Refunded"
        self.db.commit()
        
        self.log(order.order_id, f"Refund of ${refund_total:.2f} finalized. Payment status updated to 'Refunded'. Customer notification queued.", "SUCCESS")
        return True
