import json
import httpx
from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order, Ticket, CredentialSetting

class CustomerSupportAgent(BaseAgent):
    name = "Customer Support Agent"

    def run(self, ticket: Ticket, user_query: str) -> str:
        self.log(ticket.order_id, f"Customer Support Chat triggered. Query: '{user_query}'", "INFO")
        
        # 1. Fetch relevant order context if order_id is associated
        order = None
        if ticket.order_id:
            order = self.db.query(Order).filter(Order.order_id == ticket.order_id).first()
            
        # 2. Check if API keys are available for live LLM mode
        api_key_setting = self.db.query(CredentialSetting).filter(
            CredentialSetting.key.in_(["openrouter_key", "openai_key"])
        ).all()
        
        api_keys = {setting.key: setting.value for setting in api_key_setting if setting.value}
        
        # Try to use live LLM if key is present
        if "openrouter_key" in api_keys and api_keys["openrouter_key"]:
            try:
                response_text = self._call_openrouter(api_keys["openrouter_key"], order, user_query)
                self.log(ticket.order_id, "Generated support response using OpenRouter LLM.", "SUCCESS")
                return response_text
            except Exception as e:
                self.log(ticket.order_id, f"OpenRouter LLM failed, falling back to rule engine. Error: {str(e)}", "WARNING")
                
        # 3. Rule-based NLP Resolution Engine (Fallback/Default)
        response_text = self._resolve_via_rules(order, user_query, ticket)
        self.log(ticket.order_id, "Generated support response using Rule-based NLP Engine.", "SUCCESS")
        return response_text

    def _call_openrouter(self, key: str, order: Order | None, query: str) -> str:
        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "Order Management Agent Platform"
        }
        
        order_context = "No specific order selected."
        if order:
            order_context = (
                f"Order ID: {order.order_id}\n"
                f"Status: {order.status}\n"
                f"Total: ${order.total_amount:.2f}\n"
                f"Payment Status: {order.payment_status}\n"
                f"Courier: {order.courier_assigned or 'Not Assigned'}\n"
                f"Tracking Number: {order.tracking_number or 'N/A'}\n"
                f"Tracking Status: {order.tracking_status or 'N/A'}\n"
                f"Shipping Address: {order.shipping_address}\n"
            )
            
        system_prompt = (
            "You are the AI Customer Support Agent for our e-commerce platform. "
            "Help the customer based on the following order details:\n"
            f"{order_context}\n"
            "Keep replies brief, polite, and action-oriented. "
            "If the customer asks to speak to a human or has a complex request that you cannot complete "
            "(like modifying a shipped order), say you will escalate this to a supervisor."
        )
        
        payload = {
            "model": "google/gemma-2-9b-it:free",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": query}
            ]
        }
        
        with httpx.Client(timeout=15.0) as client:
            r = client.post(url, headers=headers, json=payload)
            if r.status_code == 200:
                result = r.json()
                return result["choices"][0]["message"]["content"]
            else:
                raise Exception(f"OpenRouter returned status {r.status_code}: {r.text}")

    def _resolve_via_rules(self, order: Order | None, query: str, ticket: Ticket) -> str:
        q = query.lower()
        
        # Human agent escalation request
        if "human" in q or "agent" in q or "supervisor" in q or "person" in q or "talk to someone" in q:
            ticket.status = "Escalated"
            self.db.commit()
            self.log(ticket.order_id, "Ticket status updated: Escalated to human supervisor", "WARNING")
            return "I understand you'd like to speak with a human. I have escalated this ticket to our customer support supervisor. A representative will contact you shortly."
            
        # Order location query
        if "where" in q or "track" in q or "status" in q:
            if not order:
                return "I'd be happy to track your order! Could you please provide your Order ID (e.g., ORD-SHO-1234)?"
            
            if order.status == "Captured":
                return f"Your order {order.order_id} has been captured. We are currently verifying payment details."
            elif order.status == "Payment Verified" or order.status == "Processing":
                return f"Your order {order.order_id} is verified and being packed at our {order.warehouse_assigned or 'warehouse'}."
            elif order.status == "Shipped":
                return f"Good news! Your order {order.order_id} has been shipped via {order.courier_assigned}. Your tracking number is {order.tracking_number}. Current status: {order.tracking_status}."
            elif order.status == "Delivered":
                return f"According to our records, order {order.order_id} was successfully delivered. Let us know if you didn't receive it."
            elif order.status == "Cancelled":
                return f"Order {order.order_id} was cancelled. If you believe this is an error, please let us know."
            else:
                return f"Your order {order.order_id} is currently: {order.status}."
                
        # Cancellation request
        if "cancel" in q:
            if not order:
                return "Could you please specify the Order ID you wish to cancel?"
            
            if order.status in ["Captured", "Payment Verified", "Processing"]:
                order.status = "Cancelled"
                order.payment_status = "Refunded" if order.payment_status == "Paid" else "Cancelled"
                self.db.commit()
                self.log(order.order_id, "Customer support agent cancelled order on customer request.", "WARNING")
                return f"I have successfully cancelled order {order.order_id}. A refund has been processed back to your payment method (if applicable) and should reflect in 3-5 business days."
            else:
                return f"I'm sorry, but order {order.order_id} is already in '{order.status}' status and cannot be cancelled automatically. I will escalate this to a supervisor to see if we can halt courier dispatch."
                
        # Address change
        if "address" in q or "location" in q or "change shipping" in q:
            if not order:
                return "Please provide your Order ID and the new shipping address."
                
            if order.status in ["Captured", "Payment Verified", "Processing"]:
                # Parse address if details provided or ask for it
                # For demo, simulate extracting address or mock it
                new_address = "Address update requested (Awaiting confirmation)"
                if "to" in q:
                    parts = query.split("to", 1)
                    if len(parts) > 1:
                        new_address = parts[1].strip()
                        order.shipping_address = new_address
                        self.db.commit()
                        self.log(order.order_id, f"Shipping address updated to: {new_address}", "SUCCESS")
                        return f"I have updated the shipping address for order {order.order_id} to: {new_address}."
                return f"Yes, we can update the address for order {order.order_id} since it has not shipped yet. Please reply with: 'Change address to [Your New Address]'."
            else:
                ticket.status = "Escalated"
                self.db.commit()
                self.log(order.order_id, "Address change requested for shipped order. Escalating ticket.", "WARNING")
                return f"I'm sorry, but order {order.order_id} has already shipped via {order.courier_assigned} and cannot be modified. I've escalated this to a support supervisor to request package redirection."
                
        # Refund/Return
        if "refund" in q or "return" in q:
            if not order:
                return "Please provide your Order ID to initiate a return or refund request."
                
            if order.status == "Delivered":
                return f"To return items from order {order.order_id}, please reply with: 'Request return for order {order.order_id}'. This will trigger our Returns Agent to generate a shipping label."
            elif order.status == "Cancelled":
                return f"Order {order.order_id} was already cancelled. Refunds take 3-5 days to clear."
            else:
                return f"Your order {order.order_id} is currently in '{order.status}' status. Returns can only be initiated after delivery."
                
        # Default fallback
        return "Thank you for contacting customer support! How can I help you today with your orders, tracking, refunds, or cancellations?"
