from fastapi import FastAPI, APIRouter, HTTPException, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import math

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="WowCut API", description="Barber-Customer Appointment Booking API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Helper functions for MongoDB serialization
def prepare_for_mongo(data):
    """Convert datetime objects to ISO strings for MongoDB storage"""
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

def parse_from_mongo(item):
    """Convert ISO strings back to datetime objects from MongoDB"""
    if isinstance(item, dict):
        for key, value in item.items():
            if isinstance(value, str) and key in ['created_at', 'appointment_date', 'slot_time']:
                try:
                    item[key] = datetime.fromisoformat(value.replace('Z', '+00:00'))
                except:
                    pass
    return item

# Models
class BarberCreate(BaseModel):
    name: str
    shop_name: str
    mobile_number: str
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class Barber(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    shop_name: str
    mobile_number: str
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CustomerLogin(BaseModel):
    mobile_number: str
    name: Optional[str] = None

class TimeSlot(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    barber_id: str
    date: str  # YYYY-MM-DD format
    time: str  # HH:MM format
    is_available: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TimeSlotCreate(BaseModel):
    date: str  # YYYY-MM-DD format
    time: str  # HH:MM format

class AppointmentCreate(BaseModel):
    barber_id: str
    customer_name: str
    customer_mobile: str
    slot_id: str
    service_type: Optional[str] = "Haircut"

class Appointment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    barber_id: str
    customer_name: str
    customer_mobile: str
    slot_id: str
    service_type: Optional[str] = "Haircut"
    appointment_date: str
    appointment_time: str
    status: str = "confirmed"  # confirmed, cancelled, completed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Authentication endpoints
@api_router.post("/auth/barber/login")
async def barber_login(mobile_number: str):
    """Barber login with mobile number only"""
    barber = await db.barbers.find_one({"mobile_number": mobile_number})
    if not barber:
        raise HTTPException(status_code=404, detail="Barber not found. Please register first.")
    
    barber = parse_from_mongo(barber)
    return {"message": "Login successful", "barber": Barber(**barber)}

@api_router.post("/auth/barber/register", response_model=Barber)
async def barber_register(barber_data: BarberCreate):
    """Register a new barber"""
    # Check if barber already exists
    existing_barber = await db.barbers.find_one({"mobile_number": barber_data.mobile_number})
    if existing_barber:
        raise HTTPException(status_code=400, detail="Barber with this mobile number already exists")
    
    barber = Barber(**barber_data.dict())
    barber_dict = prepare_for_mongo(barber.dict())
    await db.barbers.insert_one(barber_dict)
    return barber

@api_router.post("/auth/customer/login")
async def customer_login(customer_data: CustomerLogin):
    """Customer login - simple mobile number based"""
    return {"message": "Customer login successful", "mobile_number": customer_data.mobile_number, "name": customer_data.name}

# Barber endpoints
@api_router.get("/barbers/nearby")
async def get_nearby_barbers(lat: Optional[float] = None, lng: Optional[float] = None, radius_km: float = 10):
    """Get nearby barbers based on location"""
    barbers = await db.barbers.find().to_list(1000)
    
    # Clean up MongoDB ObjectId fields
    cleaned_barbers = []
    for barber in barbers:
        # Remove MongoDB ObjectId field
        if '_id' in barber:
            del barber['_id']
        cleaned_barbers.append(parse_from_mongo(barber))
    
    if lat and lng:
        # Filter barbers within radius
        nearby_barbers = []
        for barber in cleaned_barbers:
            if barber.get('latitude') and barber.get('longitude'):
                distance = calculate_distance(lat, lng, barber['latitude'], barber['longitude'])
                if distance <= radius_km:
                    barber['distance_km'] = round(distance, 2)
                    nearby_barbers.append(barber)
        
        # Sort by distance
        nearby_barbers.sort(key=lambda x: x.get('distance_km', float('inf')))
        return nearby_barbers
    
    return cleaned_barbers

@api_router.get("/barbers/{barber_id}")
async def get_barber(barber_id: str):
    """Get barber details"""
    barber = await db.barbers.find_one({"id": barber_id})
    if not barber:
        raise HTTPException(status_code=404, detail="Barber not found")
    
    # Remove MongoDB ObjectId field
    if '_id' in barber:
        del barber['_id']
    
    return parse_from_mongo(barber)

# Time slot management
@api_router.post("/barbers/{barber_id}/slots", response_model=TimeSlot)
async def create_time_slot(barber_id: str, slot_data: TimeSlotCreate):
    """Create a time slot for a barber"""
    # Check if barber exists
    barber = await db.barbers.find_one({"id": barber_id})
    if not barber:
        raise HTTPException(status_code=404, detail="Barber not found")
    
    # Check if slot already exists
    existing_slot = await db.time_slots.find_one({
        "barber_id": barber_id,
        "date": slot_data.date,
        "time": slot_data.time
    })
    
    if existing_slot:
        raise HTTPException(status_code=400, detail="Time slot already exists")
    
    time_slot = TimeSlot(
        barber_id=barber_id,
        date=slot_data.date,
        time=slot_data.time
    )
    
    slot_dict = prepare_for_mongo(time_slot.dict())
    await db.time_slots.insert_one(slot_dict)
    return time_slot

@api_router.get("/barbers/{barber_id}/slots")
async def get_barber_slots(barber_id: str, date: Optional[str] = None):
    """Get available slots for a barber"""
    query = {"barber_id": barber_id}
    if date:
        query["date"] = date
    
    slots = await db.time_slots.find(query).to_list(1000)
    
    # Clean up MongoDB ObjectId fields
    cleaned_slots = []
    for slot in slots:
        if '_id' in slot:
            del slot['_id']
        cleaned_slots.append(parse_from_mongo(slot))
    
    return cleaned_slots

@api_router.put("/slots/{slot_id}/availability")
async def update_slot_availability(slot_id: str, is_available: bool):
    """Update slot availability"""
    result = await db.time_slots.update_one(
        {"id": slot_id},
        {"$set": {"is_available": is_available}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Time slot not found")
    
    return {"message": "Slot availability updated"}

# Appointment management
@api_router.post("/appointments", response_model=Appointment)
async def create_appointment(appointment_data: AppointmentCreate):
    """Book an appointment"""
    # Check if slot exists and is available
    slot = await db.time_slots.find_one({"id": appointment_data.slot_id})
    if not slot:
        raise HTTPException(status_code=404, detail="Time slot not found")
    
    if not slot.get("is_available", True):
        raise HTTPException(status_code=400, detail="Time slot is not available")
    
    # Create appointment
    appointment = Appointment(
        barber_id=appointment_data.barber_id,
        customer_name=appointment_data.customer_name,
        customer_mobile=appointment_data.customer_mobile,
        slot_id=appointment_data.slot_id,
        service_type=appointment_data.service_type,
        appointment_date=slot["date"],
        appointment_time=slot["time"]
    )
    
    appointment_dict = prepare_for_mongo(appointment.dict())
    await db.appointments.insert_one(appointment_dict)
    
    # Mark slot as unavailable
    await db.time_slots.update_one(
        {"id": appointment_data.slot_id},
        {"$set": {"is_available": False}}
    )
    
    return appointment

@api_router.get("/appointments/customer/{mobile_number}")
async def get_customer_appointments(mobile_number: str):
    """Get appointments for a customer"""
    appointments = await db.appointments.find({"customer_mobile": mobile_number}).to_list(1000)
    
    # Clean up appointments and get barber details
    cleaned_appointments = []
    for appointment in appointments:
        if '_id' in appointment:
            del appointment['_id']
        
        barber = await db.barbers.find_one({"id": appointment["barber_id"]})
        if barber:
            appointment["barber_name"] = barber["name"]
            appointment["shop_name"] = barber["shop_name"]
            appointment["barber_address"] = barber["address"]
        
        cleaned_appointments.append(parse_from_mongo(appointment))
    
    return cleaned_appointments

@api_router.get("/appointments/barber/{barber_id}")
async def get_barber_appointments(barber_id: str):
    """Get appointments for a barber"""
    appointments = await db.appointments.find({"barber_id": barber_id}).to_list(1000)
    
    # Clean up MongoDB ObjectId fields
    cleaned_appointments = []
    for appointment in appointments:
        if '_id' in appointment:
            del appointment['_id']
        cleaned_appointments.append(parse_from_mongo(appointment))
    
    return cleaned_appointments

@api_router.put("/appointments/{appointment_id}/status")
async def update_appointment_status(appointment_id: str, status: str):
    """Update appointment status (confirmed, cancelled, completed)"""
    if status not in ["confirmed", "cancelled", "completed"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    appointment = await db.appointments.find_one({"id": appointment_id})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    result = await db.appointments.update_one(
        {"id": appointment_id},
        {"$set": {"status": status}}
    )
    
    # If cancelled, make the slot available again
    if status == "cancelled":
        await db.time_slots.update_one(
            {"id": appointment["slot_id"]},
            {"$set": {"is_available": True}}
        )
    
    return {"message": f"Appointment status updated to {status}"}

# Utility functions
def calculate_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate distance between two points in kilometers"""
    R = 6371  # Earth's radius in kilometers
    
    lat1_rad = math.radians(lat1)
    lng1_rad = math.radians(lng1)
    lat2_rad = math.radians(lat2)
    lng2_rad = math.radians(lng2)
    
    dlat = lat2_rad - lat1_rad
    dlng = lng2_rad - lng1_rad
    
    a = (math.sin(dlat/2) * math.sin(dlat/2) + 
         math.cos(lat1_rad) * math.cos(lat2_rad) * 
         math.sin(dlng/2) * math.sin(dlng/2))
    
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    distance = R * c
    
    return distance

# Sample data creation endpoint (for testing)
@api_router.post("/sample-data")
async def create_sample_data():
    """Create sample barbers and slots for testing - only if they don't exist"""
    
    # Check if sample data already exists
    existing_barbers = await db.barbers.count_documents({})
    if existing_barbers > 0:
        return {"message": "Sample data already exists, skipping creation"}
    
    sample_barbers = [
        {
            "id": str(uuid.uuid4()),
            "name": "John Smith",
            "shop_name": "Classic Cuts",
            "mobile_number": "9876543210",
            "address": "123 Main St, Downtown",
            "latitude": 40.7128,
            "longitude": -74.0060,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Mike Johnson",
            "shop_name": "Modern Styles",
            "mobile_number": "9876543211",
            "address": "456 Oak Ave, Midtown",
            "latitude": 40.7580,
            "longitude": -73.9855,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    # Insert sample barbers (no clearing of existing data)
    await db.barbers.insert_many(sample_barbers)
    
    # Create sample slots for each barber only if no slots exist
    existing_slots = await db.time_slots.count_documents({})
    if existing_slots == 0:
        for barber in sample_barbers:
            for day_offset in range(7):  # Next 7 days
                date = (datetime.now() + timedelta(days=day_offset)).strftime("%Y-%m-%d")
                for hour in [10, 11, 14, 15, 16, 17]:  # Sample hours
                    slot = {
                        "id": str(uuid.uuid4()),
                        "barber_id": barber["id"],
                        "date": date,
                        "time": f"{hour:02d}:00",
                        "is_available": True,
                        "created_at": datetime.now(timezone.utc).isoformat()
                    }
                    await db.time_slots.insert_one(slot)
    
    return {"message": "Sample data created successfully"}

# Health check
@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc)}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()