import random
from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order

class PaymentVerificationAgent(BaseAgent):
    name = "Payment Verification Agent"

    def run(self, order: Order) -> bool:
        self.log(order.order_id, f"Verifying payment of ${order.total_amount:.2f} via {order.payment_method}", "INFO")
        
        method = order.payment_method.upper()
        
        # Test hook for triggering failure in demo
        if "fail" in order.customer_name.lower() or "fail" in order.payment_method.lower():
            order.payment_status = "Failed"
            order.status = "Cancelled"
            self.db.commit()
            self.log(order.order_id, f"Payment failed: Transaction declined by gateway issuer ({order.payment_method})", "ERROR")
            return False
            
        # Verify based on gateway type
        if method in ["COD", "CASH ON DELIVERY"]:
            order.payment_status = "Pending (COD)"
            order.status = "Payment Verified"
            self.db.commit()
            self.log(order.order_id, "Cash on Delivery payment registered. Order authorized for fulfillment.", "SUCCESS")
            return True
            
        elif method in ["BANK TRANSFER", "WIRE TRANSFER"]:
            order.payment_status = "Awaiting Settlement"
            # In simulation, we'll let bank transfer proceed to "Payment Verified" to simulate automatic reconciliation
            order.status = "Payment Verified"
            self.db.commit()
            self.log(order.order_id, "Bank Transfer transaction matching identified. Awaiting clearing house clearance.", "INFO")
            return True
            
        else:
            # Gateways: Stripe, Razorpay, PayPal, UPI
            txn_id = f"TXN-{random.randint(10000000, 99999999)}"
            self.log(order.order_id, f"Querying {order.payment_method} API for transaction details...", "INFO")
            
            # Simulate 95% success rate for online payments
            if random.random() < 0.05:
                order.payment_status = "Failed"
                order.status = "Cancelled"
                self.db.commit()
                self.log(order.order_id, f"Payment failure: Insufficient funds or gateway timeout. Transaction: {txn_id}", "ERROR")
                return False
            else:
                order.payment_status = "Paid"
                order.status = "Payment Verified"
                self.db.commit()
                self.log(order.order_id, f"Payment verified successfully. Gateway ID: {txn_id}. Status: SETTLED", "SUCCESS")
                return True
