from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.agents.base import BaseAgent
from backend.models import Order, Inventory, Ticket

class ReportingAgent(BaseAgent):
    name = "Reporting & Analytics Agent"

    def run(self) -> dict:
        self.log(None, "Compiling real-time dashboard KPIs and platform health statistics", "INFO")
        
        # Check active store channel
        from backend.models import CredentialSetting
        active_channel_setting = self.db.query(CredentialSetting).filter(CredentialSetting.key == "active_store_channel").first()
        active_channel = active_channel_setting.value if active_channel_setting else "Unified Hub"
        is_filtered = active_channel and active_channel.upper() != "UNIFIED HUB"
        
        # Base queries
        orders_q = self.db.query(Order)
        if is_filtered:
            orders_q = orders_q.filter(Order.platform == active_channel)
            
        # 1. Gather counts and financial metrics
        total_orders = orders_q.with_entities(func.count(Order.id)).scalar() or 0
        total_revenue = orders_q.with_entities(func.sum(Order.total_amount)).scalar() or 0.0
        
        # Breakdown by status
        new_orders = orders_q.filter(Order.status == "Captured").with_entities(func.count(Order.id)).scalar() or 0
        processing_orders = orders_q.filter(Order.status.in_(["Payment Verified", "Processing", "Ready for Shipment"])).with_entities(func.count(Order.id)).scalar() or 0
        shipped_orders = orders_q.filter(Order.status == "Shipped").with_entities(func.count(Order.id)).scalar() or 0
        delivered_orders = orders_q.filter(Order.status == "Delivered").with_entities(func.count(Order.id)).scalar() or 0
        cancelled_orders = orders_q.filter(Order.status == "Cancelled").with_entities(func.count(Order.id)).scalar() or 0
        returned_orders = orders_q.filter(Order.status == "Returned").with_entities(func.count(Order.id)).scalar() or 0
        
        # AOV (Average Order Value)
        aov = total_revenue / total_orders if total_orders > 0 else 0.0
        
        # Return and refund counts
        refunded_orders = orders_q.filter(Order.payment_status == "Refunded").with_entities(func.count(Order.id)).scalar() or 0
        
        return_rate = (returned_orders / total_orders * 100) if total_orders > 0 else 0.0
        refund_rate = (refunded_orders / total_orders * 100) if total_orders > 0 else 0.0
        
        # 2. Inventory alerts aggregation
        if is_filtered:
            platform_stock_col = getattr(Inventory, f"stock_{active_channel.lower()}")
            low_stock_items = self.db.query(func.count(Inventory.id)).filter(platform_stock_col < Inventory.low_stock_threshold).scalar() or 0
            total_stock = self.db.query(func.sum(platform_stock_col)).scalar() or 0
        else:
            low_stock_items = self.db.query(func.count(Inventory.id)).filter(Inventory.total_stock < Inventory.low_stock_threshold).scalar() or 0
            total_stock = self.db.query(func.sum(Inventory.total_stock)).scalar() or 0
        
        # 3. Platform order distribution
        shopify_orders = self.db.query(func.count(Order.id)).filter(Order.platform == "Shopify").scalar() or 0
        woocommerce_orders = self.db.query(func.count(Order.id)).filter(Order.platform == "WooCommerce").scalar() or 0
        wix_orders = self.db.query(func.count(Order.id)).filter(Order.platform == "Wix").scalar() or 0
        wordpress_orders = self.db.query(func.count(Order.id)).filter(Order.platform == "WordPress").scalar() or 0
        amazon_orders = self.db.query(func.count(Order.id)).filter(Order.platform == "Amazon").scalar() or 0
        flipkart_orders = self.db.query(func.count(Order.id)).filter(Order.platform == "Flipkart").scalar() or 0
        meesho_orders = self.db.query(func.count(Order.id)).filter(Order.platform == "Meesho").scalar() or 0
        
        # 4. Support statistics
        total_tickets = self.db.query(func.count(Ticket.id)).scalar() or 0
        resolved_tickets = self.db.query(func.count(Ticket.id)).filter(Ticket.status == "Resolved").scalar() or 0
        escalated_tickets = self.db.query(func.count(Ticket.id)).filter(Ticket.status == "Escalated").scalar() or 0
        
        # Mock conversions, CSAT, courier delays for operational insights
        conversion_rate = 2.75 if total_orders > 0 else 0.0
        csat = 0.0 if total_orders == 0 else (4.75 if total_tickets == 0 else max(3.5, 5.0 - (escalated_tickets * 0.3 / (total_tickets or 1))))
        fulfillment_sla = 94.2 if total_orders > 0 else 0.0
        
        report_data = {
            "summary": {
                "total_orders": total_orders,
                "total_revenue": round(total_revenue, 2),
                "aov": round(aov, 2),
                "conversion_rate": conversion_rate,
                "return_rate": round(return_rate, 2),
                "refund_rate": round(refund_rate, 2),
                "fulfillment_sla": fulfillment_sla,
                "customer_satisfaction": round(csat, 2)
            },
            "status_breakdown": {
                "new": new_orders,
                "processing": processing_orders,
                "shipped": shipped_orders,
                "delivered": delivered_orders,
                "cancelled": cancelled_orders,
                "returned": returned_orders
            },
            "inventory": {
                "total_stock": total_stock,
                "low_stock_items": low_stock_items
            },
            "platforms": {
                "Shopify": shopify_orders,
                "WooCommerce": woocommerce_orders,
                "Wix": wix_orders,
                "WordPress": wordpress_orders,
                "Amazon": amazon_orders,
                "Flipkart": flipkart_orders,
                "Meesho": meesho_orders
            },
            "support": {
                "total_tickets": total_tickets,
                "resolved": resolved_tickets,
                "escalated": escalated_tickets
            }
        }
        
        self.log(None, f"Report compiled successfully: Revenue: ${total_revenue:.2f} | Orders: {total_orders} | Low Stock alerts: {low_stock_items}", "SUCCESS")
        return report_data
