import uuid
from datetime import datetime

from sqlalchemy import Column, String, Integer, DateTime, Text, ForeignKey, Float
from sqlalchemy.orm import relationship

from database import Base


def _uid() -> str:
    return uuid.uuid4().hex[:12]


class User(Base):
    """One of the 4 platform roles: ems_command, ambulance_staff, doctor, family."""

    __tablename__ = "users"

    id = Column(String, primary_key=True, default=_uid)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False)  # ems_command | ambulance_staff | doctor | family
    hospital = Column(String, nullable=True)
    specialty = Column(String, nullable=True)   # for doctors: Cardiology, Neurology, etc.
    created_at = Column(DateTime, default=datetime.utcnow)


class PatientRecord(Base):
    """A patient registered from the Ambulance Staff dashboard.

    Extends the original schema with complaint / specialty / doctor assignment
    so the doctor dashboard can show what condition the patient has and which
    specialist was pre-assigned by the ambulance crew.
    """

    __tablename__ = "patients"

    id = Column(String, primary_key=True, default=_uid)
    ambulance_id = Column(String, index=True, nullable=False)
    name = Column(String, nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String, nullable=False)
    blood_group = Column(String, nullable=False)
    phone_number = Column(String, nullable=True)
    emergency_contact = Column(String, nullable=True)
    medical_history = Column(Text, nullable=True)
    allergies = Column(Text, nullable=True)
    # New fields for specialty routing
    complaint = Column(String, nullable=True)        # e.g. "Chest Pain"
    specialty = Column(String, nullable=True)        # e.g. "Cardiology"
    assigned_doctor_name = Column(String, nullable=True)
    assigned_doctor_id = Column(String, ForeignKey("users.id"), nullable=True)
    registered_by = Column(String, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    registrar = relationship("User", foreign_keys=[registered_by])
    assigned_doctor = relationship("User", foreign_keys=[assigned_doctor_id])


class AmbulanceBooking(Base):
    """A booking created by a family user requesting ambulance pickup.

    Status lifecycle: pending → accepted → completed | cancelled
    """

    __tablename__ = "bookings"

    id = Column(String, primary_key=True, default=_uid)
    ambulance_id = Column(String, index=True, nullable=False)
    family_user_id = Column(String, ForeignKey("users.id"), nullable=True)
    patient_name = Column(String, nullable=False)
    complaint = Column(String, nullable=False)
    pickup_lat = Column(Float, nullable=True)
    pickup_lng = Column(Float, nullable=True)
    pickup_address = Column(String, nullable=True)
    status = Column(String, default="pending")  # pending | accepted | completed | cancelled
    created_at = Column(DateTime, default=datetime.utcnow)

    family_user = relationship("User", foreign_keys=[family_user_id])


class ReportRecord(Base):
    """Metadata for a generated PDF report, so reports can be listed/re-downloaded."""

    __tablename__ = "reports"

    id = Column(String, primary_key=True, default=_uid)
    ambulance_id = Column(String, index=True, nullable=False)
    patient_name = Column(String, nullable=False)
    hospital = Column(String, nullable=True)
    generated_by = Column(String, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
