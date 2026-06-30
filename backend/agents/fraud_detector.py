import json
from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order

class FraudDetectionAgent(BaseAgent):
    name = "Fraud Detection Agent"

    def run(self, order: Order) -> Order:
        self.log(order.order_id, f"Initiating fraud detection risk analysis for order {order.order_id}", "INFO")
        
        risk_score = 0
        risk_reasons = []
        
        # Check 1: High Value Order Risk
        if order.total_amount > 1000:
            risk_score += 35
            risk_reasons.append("High value transaction (over $1000)")
        elif order.total_amount > 500:
            risk_score += 15
            risk_reasons.append("Moderate value transaction (over $500)")
            
        # Check 2: Cash on Delivery (COD) with High Value
        if order.payment_method.upper() in ["COD", "CASH ON DELIVERY"] and order.total_amount > 200:
            risk_score += 30
            risk_reasons.append("High value Cash on Delivery (COD) order")
            
        # Check 3: Suspicious domain checks
        suspicious_domains = ["tempmail.com", "throwaway.com", "mailinator.com", "yopmail.com"]
        email_domain = order.customer_email.split("@")[-1].lower() if "@" in order.customer_email else ""
        if email_domain in suspicious_domains:
            risk_score += 40
            risk_reasons.append(f"Suspicious disposable email domain ({email_domain})")
            
        # Check 4: Suspicious address keywords
        suspicious_keywords = ["fake st", "dummy", "test address", "unknown road", "po box 000"]
        addr_lower = order.shipping_address.lower()
        if any(keyword in addr_lower for keyword in suspicious_keywords):
            risk_score += 25
            risk_reasons.append("Shipping address contains suspicious/test placeholder keywords")
            
        # Check 5: Special test trigger for UI demo
        if "fraud" in order.customer_name.lower():
            risk_score = 85
            risk_reasons.append("Explicit test name containing 'fraud'")
            
        # Calculate Risk status
        if risk_score < 30:
            fraud_status = "Low Risk"
            log_level = "SUCCESS"
        elif risk_score < 70:
            fraud_status = "Medium Risk"
            log_level = "WARNING"
        else:
            fraud_status = "High Risk"
            log_level = "ERROR"
            
        # Update order model
        order.fraud_score = min(risk_score, 100)
        order.fraud_status = fraud_status
        self.db.commit()
        
        # Log findings
        if risk_reasons:
            reasons_str = "; ".join(risk_reasons)
            self.log(order.order_id, f"Risk analysis completed: Score {order.fraud_score}% ({fraud_status}). Triggers: {reasons_str}", log_level)
        else:
            self.log(order.order_id, f"Risk analysis completed: Score {order.fraud_score}% ({fraud_status}). No risk indicators triggered.", "SUCCESS")
            
        return order
