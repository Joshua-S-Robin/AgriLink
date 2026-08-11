TRANSPORTERS = [
    {"id": "t1", "name": "Kisan Carriers", "vehicle": "Tata 407 (Open)", "capacity_quintal": 40, "base_district": "Nashik", "state": "Maharashtra", "rate_per_km": 34, "refrigerated": False, "phone": "+91 98200 11223", "rating": 4.6, "available": True},
    {"id": "t2", "name": "ColdMove Logistics", "vehicle": "Reefer Truck 20ft", "capacity_quintal": 120, "base_district": "Pune", "state": "Maharashtra", "rate_per_km": 62, "refrigerated": True, "phone": "+91 98200 44556", "rating": 4.8, "available": True},
    {"id": "t3", "name": "Annadata Transport", "vehicle": "Ashok Leyland Dost", "capacity_quintal": 15, "base_district": "Indore", "state": "Madhya Pradesh", "rate_per_km": 22, "refrigerated": False, "phone": "+91 90040 77889", "rating": 4.2, "available": True},
    {"id": "t4", "name": "GreenLine Freight", "vehicle": "Eicher Pro 16t", "capacity_quintal": 160, "base_district": "Ludhiana", "state": "Punjab", "rate_per_km": 48, "refrigerated": False, "phone": "+91 99140 33221", "rating": 4.4, "available": True},
    {"id": "t5", "name": "Sahyadri Reefer", "vehicle": "Reefer Tempo", "capacity_quintal": 35, "base_district": "Nashik", "state": "Maharashtra", "rate_per_km": 55, "refrigerated": True, "phone": "+91 98600 12345", "rating": 4.5, "available": True},
    {"id": "t6", "name": "Godavari Movers", "vehicle": "Trailer 30ft", "capacity_quintal": 300, "base_district": "Hyderabad", "state": "Telangana", "rate_per_km": 71, "refrigerated": False, "phone": "+91 90000 56789", "rating": 4.1, "available": True},
]

STORAGES = [
    {"id": "s1", "name": "Sahyadri Cold Chain", "district": "Nashik", "state": "Maharashtra", "type": "Cold Storage", "total_capacity_quintal": 5000, "available_capacity_quintal": 1450, "rate_per_quintal_per_day": 3.5, "temp_range": "2°C – 6°C", "phone": "+91 98220 10101", "distance_km": 12},
    {"id": "s2", "name": "Krishi Warehouse Hub", "district": "Pune", "state": "Maharashtra", "type": "Dry Warehouse", "total_capacity_quintal": 12000, "available_capacity_quintal": 6100, "rate_per_quintal_per_day": 1.2, "temp_range": "Ambient", "phone": "+91 98220 20202", "distance_km": 34},
    {"id": "s3", "name": "Malwa Agro Cold", "district": "Indore", "state": "Madhya Pradesh", "type": "Cold Storage", "total_capacity_quintal": 3000, "available_capacity_quintal": 320, "rate_per_quintal_per_day": 2.9, "temp_range": "0°C – 4°C", "phone": "+91 90050 30303", "distance_km": 8},
    {"id": "s4", "name": "Punjab Grain Silos", "district": "Ludhiana", "state": "Punjab", "type": "Silo", "total_capacity_quintal": 25000, "available_capacity_quintal": 9800, "rate_per_quintal_per_day": 0.9, "temp_range": "Ambient", "phone": "+91 99140 40404", "distance_km": 21},
    {"id": "s5", "name": "Deccan Fresh Storage", "district": "Hyderabad", "state": "Telangana", "type": "Cold Storage", "total_capacity_quintal": 7000, "available_capacity_quintal": 2750, "rate_per_quintal_per_day": 3.1, "temp_range": "1°C – 5°C", "phone": "+91 90000 50505", "distance_km": 17},
]

DEMAND = [
    {"id": "d1", "crop": "Onion", "city": "Mumbai", "state": "Maharashtra", "demand_quintal": 4200, "offer_price": 2450, "trend": "up", "distance_km": 165, "lat": 19.08, "lon": 72.88},
    {"id": "d2", "crop": "Tomato", "city": "Surat", "state": "Gujarat", "demand_quintal": 1800, "offer_price": 1980, "trend": "up", "distance_km": 310, "lat": 21.17, "lon": 72.83},
    {"id": "d3", "crop": "Potato", "city": "Delhi", "state": "Delhi", "demand_quintal": 9500, "offer_price": 1420, "trend": "flat", "distance_km": 1180, "lat": 28.61, "lon": 77.21},
    {"id": "d4", "crop": "Wheat", "city": "Kanpur", "state": "Uttar Pradesh", "demand_quintal": 15000, "offer_price": 2520, "trend": "up", "distance_km": 880, "lat": 26.45, "lon": 80.33},
    {"id": "d5", "crop": "Soyabean", "city": "Indore", "state": "Madhya Pradesh", "demand_quintal": 6400, "offer_price": 4680, "trend": "down", "distance_km": 45, "lat": 22.72, "lon": 75.86},
    {"id": "d6", "crop": "Banana", "city": "Bengaluru", "state": "Karnataka", "demand_quintal": 2300, "offer_price": 1750, "trend": "up", "distance_km": 620, "lat": 12.97, "lon": 77.59},
    {"id": "d7", "crop": "Onion", "city": "Kolkata", "state": "West Bengal", "demand_quintal": 3100, "offer_price": 2610, "trend": "up", "distance_km": 1680, "lat": 22.57, "lon": 88.36},
    {"id": "d8", "crop": "Grapes", "city": "Chennai", "state": "Tamil Nadu", "demand_quintal": 900, "offer_price": 5400, "trend": "flat", "distance_km": 1230, "lat": 13.08, "lon": 80.27},
    {"id": "d9", "crop": "Wheat", "city": "Ahmedabad", "state": "Gujarat", "demand_quintal": 7400, "offer_price": 2480, "trend": "up", "distance_km": 520, "lat": 23.02, "lon": 72.57},
    {"id": "d10", "crop": "Potato", "city": "Hyderabad", "state": "Telangana", "demand_quintal": 5200, "offer_price": 1560, "trend": "up", "distance_km": 640, "lat": 17.38, "lon": 78.48},
]

PERISHABILITY = {
    "tomato": 4, "banana": 6, "onion": 45, "potato": 60, "wheat": 240, "soyabean": 180,
    "rice": 240, "cabbage": 10, "cauliflower": 7, "mango": 8, "grapes": 10, "chilli": 30,
    "maize": 200, "cotton": 300, "sugarcane": 5, "apple": 90, "brinjal": 6, "okra": 5,
}

FALLBACK_PRICES = [
    {"market": "Lasalgaon", "district": "Nashik", "state": "Maharashtra", "commodity": "Onion", "min_price": 1100, "max_price": 2600, "modal_price": 2150, "arrival_date": "demo"},
    {"market": "Pune", "district": "Pune", "state": "Maharashtra", "commodity": "Onion", "min_price": 1300, "max_price": 2400, "modal_price": 1950, "arrival_date": "demo"},
    {"market": "Vashi", "district": "Mumbai", "state": "Maharashtra", "commodity": "Onion", "min_price": 1500, "max_price": 2800, "modal_price": 2450, "arrival_date": "demo"},
]
