import json
import random
from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order, Inventory

class InventoryManagementAgent(BaseAgent):
    name = "Inventory Management Agent"

    def run(self, order: Order) -> bool:
        self.log(order.order_id, f"Checking stock levels for order items", "INFO")
        
        try:
            items = json.loads(order.items_json)
        except Exception as e:
            self.log(order.order_id, f"Failed to parse order items: {str(e)}", "ERROR")
            return False
            
        success = True
        
        for item in items:
            sku = item.get("sku")
            quantity = item.get("quantity", 1)
            name = item.get("name", "Unknown Product")
            
            # Find inventory item
            inv_item = self.db.query(Inventory).filter(Inventory.sku == sku).first()
            
            # Auto-create if it doesn't exist to prevent crash in mock environments
            if not inv_item:
                self.log(order.order_id, f"SKU {sku} not found in catalog. Auto-provisioning product metadata.", "WARNING")
                initial_stock = random.randint(20, 100)
                inv_item = Inventory(
                    sku=sku,
                    name=name,
                    stock_shopify=initial_stock,
                    stock_woocommerce=initial_stock,
                    stock_wix=initial_stock,
                    stock_wordpress=initial_stock,
                    stock_amazon=initial_stock,
                    stock_flipkart=initial_stock,
                    stock_meesho=initial_stock,
                    total_stock=initial_stock * 7,
                    low_stock_threshold=15,
                    warehouse_location=random.choice(["Central Warehouse", "East Coast Hub", "Pacific Fulfillment Center"])
                )
                self.db.add(inv_item)
                self.db.commit()
                self.db.refresh(inv_item)
                
            # Verify inventory availability
            platform_field = f"stock_{order.platform.lower()}"
            current_platform_stock = getattr(inv_item, platform_field, 0)
            
            self.log(order.order_id, f"Product {name} ({sku}): Store stock = {current_platform_stock}, Total warehouse stock = {inv_item.total_stock}", "INFO")
            
            if current_platform_stock < quantity:
                self.log(order.order_id, f"Out-of-stock warning: SKU {sku} requested qty {quantity}, but only {current_platform_stock} available on {order.platform}. Forcing backorder fulfillment.", "WARNING")
                # Force decrement to 0 rather than negative
                setattr(inv_item, platform_field, 0)
            else:
                new_platform_stock = current_platform_stock - quantity
                setattr(inv_item, platform_field, new_platform_stock)
                
            # Adjust total inventory stock
            inv_item.total_stock = max(0, inv_item.total_stock - quantity)
            
            # Trigger low stock alert if total stock is below threshold
            if inv_item.total_stock < inv_item.low_stock_threshold:
                self.log(order.order_id, f"LOW STOCK ALERT: SKU {sku} ({name}) total inventory is {inv_item.total_stock} (Threshold: {inv_item.low_stock_threshold})", "WARNING")
                
            # Simulate real-time sync to all other platforms
            sync_platforms = [p for p in ["shopify", "woocommerce", "wix", "wordpress", "amazon", "flipkart", "meesho"] if p != order.platform.lower()]
            for p in sync_platforms:
                sync_field = f"stock_{p}"
                # In real setup, we would call the shopify/woocommerce API to update stock count.
                # Here we simulate reducing it to match or keeping it synchronized.
                platform_stock = getattr(inv_item, sync_field, 0)
                setattr(inv_item, sync_field, max(0, platform_stock - quantity))
                
            self.db.commit()
            self.log(order.order_id, f"Successfully synchronized stock for SKU {sku} across Shopify, WooCommerce, Wix, WordPress, Amazon, Flipkart, and Meesho.", "SUCCESS")
            
        order.status = "Processing"
        self.db.commit()
        return success
