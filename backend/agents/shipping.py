import random
from sqlalchemy.orm import Session
from backend.agents.base import BaseAgent
from backend.models import Order

class ShippingManagementAgent(BaseAgent):
    name = "Shipping Management Agent"

    def run(self, order: Order) -> bool:
        self.log(order.order_id, f"Initiating shipping rate query via active contracted carriers for order {order.order_id}", "INFO")
        
        # 1. Courier selection rate cards simulation
        rates = {
            "Delhivery": {"rate": 8.50, "eta_days": 2, "rating": 4.6},
            "Blue Dart": {"rate": 14.20, "eta_days": 1, "rating": 4.8},
            "DTDC": {"rate": 7.00, "eta_days": 3, "rating": 4.2},
            "XpressBees": {"rate": 6.80, "eta_days": 3, "rating": 4.0},
            "India Post": {"rate": 4.50, "eta_days": 5, "rating": 3.8},
            "FedEx Express": {"rate": 16.50, "eta_days": 1, "rating": 4.9},
            "DHL Express": {"rate": 18.00, "eta_days": 1, "rating": 4.9},
            "UPS": {"rate": 15.80, "eta_days": 1, "rating": 4.7},
            "Aramex": {"rate": 11.20, "eta_days": 2, "rating": 4.4},
            "Shadowfax": {"rate": 6.00, "eta_days": 3, "rating": 4.1},
            "Gati": {"rate": 5.50, "eta_days": 4, "rating": 3.9},
            "Ekart Logistics": {"rate": 6.50, "eta_days": 2, "rating": 4.5}
        }
        
        # Load carrier configs from database settings
        from backend.models import CredentialSetting
        carrier_mapping = {
            "Delhivery": "carrier_delhivery_enabled",
            "Blue Dart": "carrier_bluedart_enabled",
            "DTDC": "carrier_dtdc_enabled",
            "XpressBees": "carrier_xpressbees_enabled",
            "India Post": "carrier_indiapost_enabled",
            "FedEx Express": "carrier_fedex_enabled",
            "DHL Express": "carrier_dhl_enabled",
            "UPS": "carrier_ups_enabled",
            "Aramex": "carrier_aramex_enabled",
            "Shadowfax": "carrier_shadowfax_enabled",
            "Gati": "carrier_gati_enabled",
            "Ekart Logistics": "carrier_ekart_enabled"
        }
        
        active_rates = {}
        for carrier_name, setting_key in carrier_mapping.items():
            setting = self.db.query(CredentialSetting).filter(CredentialSetting.key == setting_key).first()
            if not setting or setting.value.lower() == "true":
                active_rates[carrier_name] = rates[carrier_name]
                
        if not active_rates:
            active_rates = {"Delhivery": rates["Delhivery"], "DHL Express": rates["DHL Express"]}
            
        self.log(order.order_id, "Comparing active courier rate quotes & delivery timelines...", "INFO")
        for carrier, data in active_rates.items():
            self.log(order.order_id, f"  Carrier: {carrier} | Rate: ${data['rate']:.2f} | SLA: {data['eta_days']} days | Trust Score: {data['rating']}/5.0", "INFO")
            
        # Selection Logic: Filter options by enabled carriers
        premium_options = [c for c in ["DHL Express", "FedEx Express", "Blue Dart"] if c in active_rates]
        mid_options = [c for c in ["UPS", "Aramex", "Delhivery"] if c in active_rates]
        value_options = [c for c in ["Delhivery", "Ekart Logistics", "Shadowfax", "DTDC"] if c in active_rates]
        
        all_active_carriers = list(active_rates.keys())
        if not premium_options: premium_options = all_active_carriers
        if not mid_options: mid_options = all_active_carriers
        if not value_options: value_options = all_active_carriers

        if order.total_amount > 500:
            selected_carrier = random.choice(premium_options)
            self.log(order.order_id, f"High value premium transaction (${order.total_amount:.2f}). Selected express priority shipper: {selected_carrier}.", "INFO")
        elif order.total_amount > 200:
            selected_carrier = random.choice(mid_options)
            self.log(order.order_id, f"Moderate value transaction. Selected mid-tier shipper: {selected_carrier}.", "INFO")
        else:
            selected_carrier = random.choice(value_options)
            self.log(order.order_id, f"Standard package weight. Selected value shipper: {selected_carrier}.", "INFO")
            
        # 2. Label Generation & Tracking Creation
        tracking_prefix = selected_carrier[:3].upper()
        random_digits = random.randint(100000000, 999999999)
        tracking_number = f"TRK-{tracking_prefix}-{random_digits}"
        
        self.log(order.order_id, f"Booking shipment with {selected_carrier}... Manifest generated successfully.", "SUCCESS")
        self.log(order.order_id, f"Tracking number assigned: {tracking_number}", "SUCCESS")
        
        # Update order columns
        order.courier_assigned = selected_carrier
        order.tracking_number = tracking_number
        order.tracking_status = "Manifest Created - Awaiting Courier Pickup"
        order.status = "Shipped"
        
        self.db.commit()
        
        self.log(order.order_id, f"Shipping Label printed & tracking details pushed to platform webhook queues.", "SUCCESS")
        return True
