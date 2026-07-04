from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models_db as models
import schemas
from auth import get_current_user, require_role
from database import get_db

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.post("", response_model=schemas.BookingOut)
def create_booking(
    payload: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Family user books an available ambulance with their GPS pickup location."""
    # Reject if ambulance already has an active booking
    existing = (
        db.query(models.AmbulanceBooking)
        .filter(
            models.AmbulanceBooking.ambulance_id == payload.ambulance_id,
            models.AmbulanceBooking.status.in_(["pending", "accepted"]),
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="This ambulance already has an active booking.")

    booking = models.AmbulanceBooking(
        **payload.model_dump(),
        family_user_id=current_user.id,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


@router.get("/pending", response_model=list[schemas.BookingOut])
def get_pending_bookings(
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user),
):
    """Ambulance staff / EMS polls this for new unaccepted booking requests."""
    return (
        db.query(models.AmbulanceBooking)
        .filter(models.AmbulanceBooking.status == "pending")
        .order_by(models.AmbulanceBooking.created_at.desc())
        .all()
    )


@router.get("/my-bookings", response_model=list[schemas.BookingOut])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Family user sees their own booking history."""
    return (
        db.query(models.AmbulanceBooking)
        .filter(models.AmbulanceBooking.family_user_id == current_user.id)
        .order_by(models.AmbulanceBooking.created_at.desc())
        .limit(20)
        .all()
    )


@router.get("", response_model=list[schemas.BookingOut])
def list_all_bookings(
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(require_role("ems_command", "ambulance_staff")),
):
    """EMS Command — all bookings, most recent first."""
    return (
        db.query(models.AmbulanceBooking)
        .order_by(models.AmbulanceBooking.created_at.desc())
        .limit(100)
        .all()
    )


@router.put("/{booking_id}/accept", response_model=schemas.BookingOut)
def accept_booking(
    booking_id: str,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(require_role("ambulance_staff", "ems_command")),
):
    """Ambulance staff accepts a booking — sets status to accepted."""
    booking = db.query(models.AmbulanceBooking).filter(models.AmbulanceBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status != "pending":
        raise HTTPException(status_code=400, detail=f"Booking is already {booking.status}")
    booking.status = "accepted"
    db.commit()
    db.refresh(booking)
    return booking


@router.put("/{booking_id}/complete", response_model=schemas.BookingOut)
def complete_booking(
    booking_id: str,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(require_role("ambulance_staff", "ems_command")),
):
    """Mark booking as completed (patient picked up and registered)."""
    booking = db.query(models.AmbulanceBooking).filter(models.AmbulanceBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    booking.status = "completed"
    db.commit()
    db.refresh(booking)
    return booking


@router.put("/{booking_id}/cancel", response_model=schemas.BookingOut)
def cancel_booking(
    booking_id: str,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user),
):
    """Cancel a pending booking."""
    booking = db.query(models.AmbulanceBooking).filter(models.AmbulanceBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status not in ("pending", "accepted"):
        raise HTTPException(status_code=400, detail="Cannot cancel a completed booking")
    booking.status = "cancelled"
    db.commit()
    db.refresh(booking)
    return booking
