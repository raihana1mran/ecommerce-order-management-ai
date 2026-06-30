import json
import random
from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order, Inventory

class OrderFulfillmentAgent(BaseAgent):
    name = "Order Fulfillment Agent"

    def run(self, order: Order) -> bool:
        self.log(order.order_id, f"Initiating order fulfillment workflow for order {order.order_id}", "INFO")
        
        # Load items to see their locations
        try:
            items = json.loads(order.items_json)
        except Exception as e:
            self.log(order.order_id, f"Fulfillment aborted: Failed to parse items: {str(e)}", "ERROR")
            return False
            
        # 1. Warehouse Allocation Logic
        # Look at the first item's warehouse or pick a default
        assigned_warehouse = "Central Warehouse"
        if items:
            first_sku = items[0].get("sku")
            inv_item = self.db.query(Inventory).filter(Inventory.sku == first_sku).first()
            if inv_item:
                assigned_warehouse = inv_item.warehouse_location
                
        order.warehouse_assigned = assigned_warehouse
        self.db.commit()
        
        self.log(order.order_id, f"Order assigned to: {assigned_warehouse} (proximity allocation)", "INFO")
        
        # 2. Generate Pick List
        picklist = []
        for idx, item in enumerate(items):
            # Simulate aisle/bin coordinates
            aisle = random.randint(1, 25)
            shelf = random.choice(["A", "B", "C", "D", "E"])
            bin_num = random.randint(10, 99)
            location_coord = f"Aisle {aisle}-Shelf {shelf}-Bin {bin_num}"
            
            picklist.append({
                "line": idx + 1,
                "sku": item.get("sku"),
                "name": item.get("name"),
                "qty": item.get("quantity"),
                "bin_location": location_coord
            })
            
        pick_list_str = "\n".join([f"  Line {p['line']}: SKU {p['sku']} | {p['name']} | Qty {p['qty']} | Loc: {p['bin_location']}" for p in picklist])
        self.log(order.order_id, f"Generated Pick List for warehouse team:\n{pick_list_str}", "SUCCESS")
        
        # 3. Generate Packing Slip
        packing_slip = {
            "invoice_id": f"INV-{order.order_id.split('-')[-1]}",
            "bill_to": order.customer_name,
            "ship_to": order.shipping_address,
            "items": [{"name": i.get("name"), "qty": i.get("quantity")} for i in items]
        }
        
        packing_slip_json = json.dumps(packing_slip, indent=2)
        self.log(order.order_id, f"Generated Packing Slip & Invoice {packing_slip['invoice_id']} successfully.", "SUCCESS")
        
        # Update order status to ready for shipment
        order.status = "Ready for Shipment"
        self.db.commit()
        
        self.log(order.order_id, f"Fulfillment package prepared and staged at Dispatch Bay #4.", "SUCCESS")
        return True
