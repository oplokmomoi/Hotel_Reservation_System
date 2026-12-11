from datetime import date
from decimal import Decimal

from django.core.mail import send_mail

from .classes import Booking, DeluxeRoom, Guest, StandardRoom
from .exceptions import HotelError, InvalidRoomError, RoomUnavailableError
from .validator import StayValidator

# Import Django models
from . import models
from .models import Room as DjangoRoom, RoomType, Receipt, Availability

SESSION_KEY = "bookings"

class HotelService:
    """Coordinates everything. Views only call this class."""

    def __init__(self, session, validator=None):
        self._session = session
        self._validator = validator or StayValidator()
        self._rooms = {}
        
        # DYNAMICALLY LOAD ROOMS FROM DATABASE
        django_rooms = DjangoRoom.objects.select_related('room_type').all()
        for d_room in django_rooms:
            room_num = int(d_room.room_number) if d_room.room_number.isdigit() else d_room.room_number
            rate = float(d_room.room_type.base_price)
            
            # Figure out which class to use based on the Room Type name in Admin
            type_name = d_room.room_type.name.lower()
            if "deluxe" in type_name:
                room_obj = DeluxeRoom(room_num, rate)
            else:
                room_obj = StandardRoom(room_num, rate)
                
            self._rooms[room_num] = room_obj

        self._bookings = []
        self._load_bookings()

    @property
    def rooms(self):
        return list(self._rooms.values())

    @property
    def bookings(self):
        return list(self._bookings)

    def find_room(self, raw_number):
        try:
            number = int(raw_number)
        except (TypeError, ValueError):
            raise InvalidRoomError("Please select a valid room.")
        if number not in self._rooms:
            raise InvalidRoomError(f"Room {number} does not exist in the database.")
        return self._rooms[number]

    def book_room(self, guest_name, room_number, check_in_raw, check_out_raw,
                  email="", phone="", address=""):
        # Validate EVERYTHING first.
        guest = Guest(guest_name)
        room = self.find_room(room_number)
        check_in, check_out = self._validator.validate_dates(check_in_raw, check_out_raw)
        self._validator.validate_availability(room, check_in, check_out)

        overlapping = Receipt.objects.filter(
            room__room_number=str(room.number),
            check_in_date__lt=check_out,
            check_out_date__gt=check_in,
        ).exists()
        if overlapping:
            raise RoomUnavailableError(
                f"Room {room.number} is already booked for those dates."
            )

        booking = Booking(guest, room, check_in, check_out)
        django_room = DjangoRoom.objects.get(room_number=str(room.number))

        receipt = Receipt.objects.create(
            guest_name=guest_name,
            email=email,
            phone=phone,
            address=address,
            room=django_room,
            check_in_date=check_in,
            check_out_date=check_out,
            total_amount=booking.total,
        )
        booking.receipt_id = receipt.id

        # Email is optional: a failed email must not break a saved booking
        if email:
            try:
                send_mail(
                    f"Booking Confirmed - Room {room.number}",
                    (
                        f"Dear {guest_name},\n\n"
                        f"Your booking at the Grand Hotel is confirmed!\n\n"
                        f"Details:\n"
                        f"Room: {room.number} ({room.room_type})\n"
                        f"Check-in: {check_in.strftime('%B %d, %Y')}\n"
                        f"Check-out: {check_out.strftime('%B %d, %Y')}\n"
                        f"Nights: {booking.nights}\n"
                        f"Total Price: ₱{booking.total:.2f}\n\n"
                        f"Thank you for choosing us. We look forward to your stay!"
                    ),
                    'reservations@grandhotel.com',
                    [email],
                    fail_silently=False,
                )
            except Exception:
                pass

        room.add_booking(booking)
        self._bookings.append(booking)
        self._save()

        return booking

    def get_booking(self, index):
        if 0 <= index < len(self._bookings):
            return self._bookings[index]
        raise HotelError("Booking not found.")

    def reset(self):
        self._session[SESSION_KEY] = []
        self._session.modified = True

    # ---- session helpers ----
    def _save(self):
        self._session[SESSION_KEY] = [b.to_dict() for b in self._bookings]
        self._session.modified = True

    def _load_bookings(self):
        for data in self._session.get(SESSION_KEY, []):
            room = self._rooms.get(data["room"])
            if room:
                booking = Booking(
                    Guest(data["guest"]),
                    room,
                    date.fromisoformat(data["check_in"]),
                    date.fromisoformat(data["check_out"]),
                )
                room.add_booking(booking)
                self._bookings.append(booking)