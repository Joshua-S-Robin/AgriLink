TRANSPORTERS = [
    {"id": "t1", "name": "Kerala Kisan Carriers", "vehicle": "Tata 407 (Open)", "capacity_quintal": 40, "base_district": "Ernakulam", "state": "Kerala", "rate_per_km": 34, "refrigerated": False, "phone": "+91 94470 11223", "rating": 4.6, "available": True},
    {"id": "t2", "name": "ColdMove Logistics", "vehicle": "Reefer Truck 20ft", "capacity_quintal": 120, "base_district": "Thrissur", "state": "Kerala", "rate_per_km": 62, "refrigerated": True, "phone": "+91 94470 44556", "rating": 4.8, "available": True},
    {"id": "t3", "name": "Kaveri Freight", "vehicle": "Ashok Leyland Dost", "capacity_quintal": 15, "base_district": "Coimbatore", "state": "Tamil Nadu", "rate_per_km": 22, "refrigerated": False, "phone": "+91 90030 77889", "rating": 4.2, "available": True},
    {"id": "t4", "name": "Nilgiri Cool Chain", "vehicle": "Reefer Tempo", "capacity_quintal": 35, "base_district": "Erode", "state": "Tamil Nadu", "rate_per_km": 55, "refrigerated": True, "phone": "+91 90030 33221", "rating": 4.5, "available": True},
    {"id": "t5", "name": "Malnad Movers", "vehicle": "Eicher Pro 16t", "capacity_quintal": 160, "base_district": "Hassan", "state": "Karnataka", "rate_per_km": 48, "refrigerated": False, "phone": "+91 98860 12345", "rating": 4.4, "available": True},
    {"id": "t6", "name": "Deccan Trailers", "vehicle": "Trailer 30ft", "capacity_quintal": 300, "base_district": "Bengaluru Rural", "state": "Karnataka", "rate_per_km": 71, "refrigerated": False, "phone": "+91 98860 56789", "rating": 4.1, "available": True},
]

STORAGES = [
    {"id": "s1", "name": "Vembanad Cold Chain", "district": "Ernakulam", "state": "Kerala", "type": "Cold Storage", "total_capacity_quintal": 5000, "available_capacity_quintal": 1450, "rate_per_quintal_per_day": 3.5, "temp_range": "2°C – 6°C", "phone": "+91 94470 10101", "distance_km": 12},
    {"id": "s2", "name": "Wayanad Spice Warehouse", "district": "Wayanad", "state": "Kerala", "type": "Dry Warehouse", "total_capacity_quintal": 12000, "available_capacity_quintal": 6100, "rate_per_quintal_per_day": 1.2, "temp_range": "Ambient", "phone": "+91 94470 20202", "distance_km": 34},
    {"id": "s3", "name": "Kongu Agro Cold", "district": "Coimbatore", "state": "Tamil Nadu", "type": "Cold Storage", "total_capacity_quintal": 3000, "available_capacity_quintal": 320, "rate_per_quintal_per_day": 2.9, "temp_range": "0°C – 4°C", "phone": "+91 90030 30303", "distance_km": 8},
    {"id": "s4", "name": "Thanjavur Paddy Silos", "district": "Thanjavur", "state": "Tamil Nadu", "type": "Silo", "total_capacity_quintal": 25000, "available_capacity_quintal": 9800, "rate_per_quintal_per_day": 0.9, "temp_range": "Ambient", "phone": "+91 90030 40404", "distance_km": 21},
    {"id": "s5", "name": "Kolar Fresh Storage", "district": "Kolar", "state": "Karnataka", "type": "Cold Storage", "total_capacity_quintal": 7000, "available_capacity_quintal": 2750, "rate_per_quintal_per_day": 3.1, "temp_range": "1°C – 5°C", "phone": "+91 98860 50505", "distance_km": 17},
    {"id": "s6", "name": "Hubballi Grain Hub", "district": "Dharwad", "state": "Karnataka", "type": "Dry Warehouse", "total_capacity_quintal": 15000, "available_capacity_quintal": 5400, "rate_per_quintal_per_day": 1.1, "temp_range": "Ambient", "phone": "+91 98860 60606", "distance_km": 29},
]

DEMAND = [
    {"id": "d1", "crop": "Banana", "city": "Kochi", "state": "Kerala", "demand_quintal": 3200, "offer_price": 2450, "trend": "up", "distance_km": 42, "lat": 9.93, "lon": 76.27},
    {"id": "d2", "crop": "Coconut", "city": "Kozhikode", "state": "Kerala", "demand_quintal": 5600, "offer_price": 3150, "trend": "up", "distance_km": 175, "lat": 11.25, "lon": 75.78},
    {"id": "d3", "crop": "Black Pepper", "city": "Thiruvananthapuram", "state": "Kerala", "demand_quintal": 640, "offer_price": 62000, "trend": "flat", "distance_km": 205, "lat": 8.52, "lon": 76.94},
    {"id": "d4", "crop": "Tomato", "city": "Coimbatore", "state": "Tamil Nadu", "demand_quintal": 2400, "offer_price": 1980, "trend": "up", "distance_km": 190, "lat": 11.02, "lon": 76.96},
    {"id": "d5", "crop": "Rice", "city": "Madurai", "state": "Tamil Nadu", "demand_quintal": 11000, "offer_price": 2620, "trend": "flat", "distance_km": 320, "lat": 9.93, "lon": 78.12},
    {"id": "d6", "crop": "Banana", "city": "Chennai", "state": "Tamil Nadu", "demand_quintal": 4300, "offer_price": 2310, "trend": "up", "distance_km": 690, "lat": 13.08, "lon": 80.27},
    {"id": "d7", "crop": "Tomato", "city": "Bengaluru", "state": "Karnataka", "demand_quintal": 6800, "offer_price": 2120, "trend": "up", "distance_km": 540, "lat": 12.97, "lon": 77.59},
    {"id": "d8", "crop": "Onion", "city": "Hubballi", "state": "Karnataka", "demand_quintal": 5200, "offer_price": 2480, "trend": "down", "distance_km": 780, "lat": 15.36, "lon": 75.12},
    {"id": "d9", "crop": "Arecanut", "city": "Mangaluru", "state": "Karnataka", "demand_quintal": 900, "offer_price": 41000, "trend": "up", "distance_km": 370, "lat": 12.91, "lon": 74.86},
    {"id": "d10", "crop": "Ragi", "city": "Mysuru", "state": "Karnataka", "demand_quintal": 3900, "offer_price": 3450, "trend": "flat", "distance_km": 420, "lat": 12.30, "lon": 76.64},
]

PERISHABILITY = {
    "tomato": 4, "banana": 6, "banana - green": 8, "onion": 45, "potato": 60, "rice": 240, "paddy": 240,
    "coconut": 120, "black pepper": 365, "cardamom": 300, "cardamoms": 300,
    "arecanut(betelnut/supari)": 300, "arecanut": 300, "rubber": 180,
    "ragi (finger millet)": 240, "ragi": 240, "coffee": 300, "mango": 8, "brinjal": 6, "okra": 5, "tapioca": 5,
    "cabbage": 10, "chilli": 30, "maize": 200, "groundnut": 180, "turmeric": 300, "sugarcane": 5,
}

FALLBACK_PRICES = [
    {"market": "Ernakulam", "district": "Ernakulam", "state": "Kerala", "commodity": "Banana", "min_price": 1900, "max_price": 2900, "modal_price": 2450, "arrival_date": "demo"},
    {"market": "Thrissur", "district": "Thrissur", "state": "Kerala", "commodity": "Banana", "min_price": 1750, "max_price": 2600, "modal_price": 2200, "arrival_date": "demo"},
    {"market": "Palakkad", "district": "Palakkad", "state": "Kerala", "commodity": "Banana", "min_price": 1600, "max_price": 2400, "modal_price": 2050, "arrival_date": "demo"},
    {"market": "Kozhikode", "district": "Kozhikode", "state": "Kerala", "commodity": "Banana", "min_price": 1820, "max_price": 2750, "modal_price": 2320, "arrival_date": "demo"},
    {"market": "Coimbatore", "district": "Coimbatore", "state": "Tamil Nadu", "commodity": "Banana", "min_price": 1500, "max_price": 2450, "modal_price": 1980, "arrival_date": "demo"},
    {"market": "Madurai", "district": "Madurai", "state": "Tamil Nadu", "commodity": "Banana", "min_price": 1420, "max_price": 2300, "modal_price": 1860, "arrival_date": "demo"},
    {"market": "Chennai (Koyambedu)", "district": "Chennai", "state": "Tamil Nadu", "commodity": "Banana", "min_price": 1700, "max_price": 2800, "modal_price": 2310, "arrival_date": "demo"},
    {"market": "Bengaluru (Yeshwanthpur)", "district": "Bengaluru", "state": "Karnataka", "commodity": "Banana", "min_price": 1650, "max_price": 2700, "modal_price": 2180, "arrival_date": "demo"},
    {"market": "Mysuru", "district": "Mysuru", "state": "Karnataka", "commodity": "Banana", "min_price": 1480, "max_price": 2350, "modal_price": 1920, "arrival_date": "demo"},
    {"market": "Hubballi", "district": "Dharwad", "state": "Karnataka", "commodity": "Banana", "min_price": 1380, "max_price": 2200, "modal_price": 1790, "arrival_date": "demo"},
]
