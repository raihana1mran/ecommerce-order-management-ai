from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order

class CustomerCommunicationAgent(BaseAgent):
    name = "Customer Communication Agent"

    def run(self, order: Order, event_type: str) -> bool:
        self.log(order.order_id, f"Processing customer communication payload for event: {event_type.upper()}", "INFO")
        
        customer_email = order.customer_email
        customer_phone = order.customer_phone or "N/A"
        customer_name = order.customer_name
        
        email_body = ""
        sms_body = ""
        whatsapp_template = ""
        
        if event_type == "Captured":
            email_body = f"Hi {customer_name},\n\nWe have received your order {order.order_id} from {order.platform}! We are currently verifying payment details.\n\nTotal: ${order.total_amount:.2f}\n\nThank you for shopping with us!"
            sms_body = f"Order {order.order_id} received. Thank you for shopping with us!"
            whatsapp_template = "order_received_alert"
            
        elif event_type == "Payment Verified":
            email_body = f"Hi {customer_name},\n\nGood news! The payment for your order {order.order_id} has been verified successfully. We are now preparing your items for packaging.\n\nThank you!"
            sms_body = f"Payment for order {order.order_id} verified. Processing has started."
            whatsapp_template = "payment_success_alert"
            
        elif event_type == "Shipped":
            carrier_lower = (order.courier_assigned or "").lower()
            if "delhivery" in carrier_lower:
                tracking_url = f"https://www.delhivery.com/track/package/{order.tracking_number}"
            elif "blue" in carrier_lower:
                tracking_url = f"https://www.bluedart.com/tracking?track={order.tracking_number}"
            elif "fedex" in carrier_lower:
                tracking_url = f"https://www.fedex.com/apps/fedextrack/?tracknumbers={order.tracking_number}"
            elif "dhl" in carrier_lower:
                tracking_url = f"https://www.dhl.com/en/express/tracking.html?AWB={order.tracking_number}"
            elif "ups" in carrier_lower:
                tracking_url = f"https://www.ups.com/track?tracknum={order.tracking_number}"
            else:
                tracking_url = f"https://track.order-management.com/{carrier_lower.replace(' ', '')}/{order.tracking_number}"
            email_body = f"Hi {customer_name},\n\nYour order {order.order_id} has been shipped via {order.courier_assigned}!\n\nTracking Number: {order.tracking_number}\nTrack here: {tracking_url}\n\nExpect delivery in 1-3 business days!"
            sms_body = f"Your order {order.order_id} is shipped via {order.courier_assigned}. Tracking: {order.tracking_number}"
            whatsapp_template = "order_shipped_alert"
            
        elif event_type == "Delivered":
            email_body = f"Hi {customer_name},\n\nYour order {order.order_id} has been delivered successfully! We hope you love your purchase. If you have any issues, please contact our support agent.\n\nBest wishes!"
            sms_body = f"Order {order.order_id} delivered. Let us know your feedback!"
            whatsapp_template = "order_delivered_alert"
            
        elif event_type == "Return Approved":
            email_body = f"Hi {customer_name},\n\nYour return request for order {order.order_id} has been approved. A refund is being initiated back to your original payment method.\n\nBest regards!"
            sms_body = f"Return approved for order {order.order_id}. Refund is being processed."
            whatsapp_template = "return_approved_alert"
            
        else:
            email_body = f"Hi {customer_name},\n\nThe status of your order {order.order_id} has updated to: {order.status}."
            sms_body = f"Order {order.order_id} status update: {order.status}."
            whatsapp_template = "status_update_generic"

        # Log simulated dispatches
        self.log(order.order_id, f"Dispatching EMAIL to {customer_email}:\n--- Subject: Status Update {order.order_id} ---\n{email_body}", "SUCCESS")
        self.log(order.order_id, f"Dispatching SMS to {customer_phone}: {sms_body}", "SUCCESS")
        self.log(order.order_id, f"Dispatching WhatsApp (Template: '{whatsapp_template}') to {customer_phone}", "SUCCESS")
        
        return True
