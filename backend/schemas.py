from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, EmailStr, Field

Role = Literal["ems_command", "ambulance_staff", "doctor", "family"]


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=6)
    role: Role
    hospital: Optional[str] = None
    specialty: Optional[str] = None


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: Role
    hospital: Optional[str] = None
    specialty: Optional[str] = None

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class PatientCreate(BaseModel):
    ambulance_id: str
    name: str
    age: int
    gender: str
    blood_group: str
    phone_number: Optional[str] = None
    emergency_contact: Optional[str] = None
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    # Specialty routing fields
    complaint: Optional[str] = None
    specialty: Optional[str] = None
    assigned_doctor_name: Optional[str] = None
    assigned_doctor_id: Optional[str] = None


class PatientOut(PatientCreate):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


class BookingCreate(BaseModel):
    ambulance_id: str
    patient_name: str
    complaint: str
    pickup_lat: Optional[float] = None
    pickup_lng: Optional[float] = None
    pickup_address: Optional[str] = None


class BookingOut(BaseModel):
    id: str
    ambulance_id: str
    patient_name: str
    complaint: str
    pickup_lat: Optional[float] = None
    pickup_lng: Optional[float] = None
    pickup_address: Optional[str] = None
    status: str
    created_at: datetime
    family_user_id: Optional[str] = None

    class Config:
        from_attributes = True
