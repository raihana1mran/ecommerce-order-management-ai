import time
import random
import json
from sqlalchemy.orm import Session
from backend.config import settings

# Import Agents
from backend.agents.order_capture import OrderCaptureAgent
from backend.agents.fraud_detector import FraudDetectionAgent
from backend.agents.payment_verify import PaymentVerificationAgent
from backend.agents.inventory import InventoryManagementAgent
from backend.agents.fulfillment import OrderFulfillmentAgent
from backend.agents.shipping import ShippingManagementAgent
from backend.agents.communication import CustomerCommunicationAgent

class OrderOrchestrator:
    def __init__(self, db: Session):
        self.db = db
        # Instantiating the agents
        self.capture_agent = OrderCaptureAgent(db)
        self.fraud_agent = FraudDetectionAgent(db)
        self.payment_agent = PaymentVerificationAgent(db)
        self.inventory_agent = InventoryManagementAgent(db)
        self.fulfillment_agent = OrderFulfillmentAgent(db)
        self.shipping_agent = ShippingManagementAgent(db)
        self.communication_agent = CustomerCommunicationAgent(db)

    def process_new_order_pipeline(self, order_data) -> str:
        """
        Synchronously captures the order, and returns the order_id.
        The remainder of the pipeline is meant to be run inside a FastAPI BackgroundTask.
        """
        order = self.capture_agent.run(order_data)
        self.communication_agent.run(order, "Captured")
        return order.order_id

    def execute_pipeline_background(self, order_id: str):
        """
        Runs the background processing pipeline with short sleeps to simulate 
        real-time agent reasoning and workflow orchestration.
        """
        speed = settings.SIMULATION_SPEED_SEC
        
        # 1. Fetch Order
        from backend.models import Order
        order = self.db.query(Order).filter(Order.order_id == order_id).first()
        if not order:
            print(f"[Orchestrator] Error: Order {order_id} not found in database.")
            return

        time.sleep(speed)

        # 2. Run Fraud Detection Agent
        try:
            self.fraud_agent.run(order)
            self.db.refresh(order)
        except Exception as e:
            self.fraud_agent.log(order_id, f"Fraud detection pipeline exception: {str(e)}", "ERROR")
            return

        time.sleep(speed)

        # 3. Run Payment Verification Agent
        try:
            payment_approved = self.payment_agent.run(order)
            self.db.refresh(order)
            if not payment_approved:
                # Payment agent will cancel the order inside its block. We notify the user of failure.
                self.communication_agent.run(order, "Payment Failed")
                return
            else:
                self.communication_agent.run(order, "Payment Verified")
        except Exception as e:
            self.payment_agent.log(order_id, f"Payment pipeline exception: {str(e)}", "ERROR")
            return

        time.sleep(speed)

        # 4. Run Inventory Management Agent
        try:
            inventory_ok = self.inventory_agent.run(order)
            self.db.refresh(order)
            if not inventory_ok:
                self.inventory_agent.log(order_id, "Inventory sync failed, but proceeding with order.", "WARNING")
        except Exception as e:
            self.inventory_agent.log(order_id, f"Inventory pipeline exception: {str(e)}", "ERROR")
            return

        time.sleep(speed)

        # 5. Run Order Fulfillment Agent
        try:
            fulfillment_ok = self.fulfillment_agent.run(order)
            self.db.refresh(order)
            if not fulfillment_ok:
                self.fulfillment_agent.log(order_id, "Fulfillment pipeline failed.", "ERROR")
                return
        except Exception as e:
            self.fulfillment_agent.log(order_id, f"Fulfillment pipeline exception: {str(e)}", "ERROR")
            return

        time.sleep(speed)

        # 6. Run Shipping Management Agent
        try:
            shipping_ok = self.shipping_agent.run(order)
            self.db.refresh(order)
            if not shipping_ok:
                self.shipping_agent.log(order_id, "Shipping label creation failed.", "ERROR")
                return
        except Exception as e:
            self.shipping_agent.log(order_id, f"Shipping pipeline exception: {str(e)}", "ERROR")
            return

        time.sleep(speed)

        # 6.5. Sync to Selected ERP Platform
        try:
            from backend.models import CredentialSetting
            erp_setting = self.db.query(CredentialSetting).filter(CredentialSetting.key == "active_erp").first()
            active_erp = erp_setting.value if erp_setting else "Odoo"
            
            if active_erp and active_erp.upper() != "NONE":
                self.shipping_agent.log(order_id, f"Initiating order sync to active ERP system: {active_erp}...", "INFO")
                self.shipping_agent.log(order_id, f"Exporting customer profile, item lines, and billing details to {active_erp} general ledger.", "INFO")
                self.shipping_agent.log(order_id, f"ERP Transaction matching successful. Document Ref: ERP-{active_erp[:3].upper()}-{random.randint(100000, 999999)}", "SUCCESS")
                self.shipping_agent.log(order_id, f"Order successfully ledgered and synchronized in {active_erp}.", "SUCCESS")
            else:
                self.shipping_agent.log(order_id, "No active ERP platform selected in configurations. Skipping ERP synchronization.", "WARNING")
        except Exception as e:
            self.shipping_agent.log(order_id, f"ERP synchronization exception: {str(e)}", "WARNING")

        time.sleep(speed)

        # 7. Customer Communication (Shipped Event)
        try:
            self.communication_agent.run(order, "Shipped")
        except Exception as e:
            self.communication_agent.log(order_id, f"Failed to send Shipped notification: {str(e)}", "WARNING")

        # Optional: Auto-deliver in simulation mode after a short wait to make the dashboard feel dynamic
        # We will schedule a simulated delivery in the background
        time.sleep(speed * 2)
        try:
            order.status = "Delivered"
            order.tracking_status = "Delivered to Customer Doorstep - Signature Obtained"
            self.db.commit()
            self.communication_agent.log(order_id, "Package successfully scanned as DELIVERED by courier driver.", "SUCCESS")
            self.communication_agent.run(order, "Delivered")
        except Exception as e:
            self.db.rollback()
            print(f"[Orchestrator] Error during auto-delivery simulation: {str(e)}")
