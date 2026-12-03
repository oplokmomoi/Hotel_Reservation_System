from datetime import date

from .classes import Booking, DeluxeRoom, Guest, StandardRoom
from .exceptions import HotelError, InvalidRoomError
from .validator import StayValidator

SESSION_KEY = "bookings"


class HotelService:
    """Coordinates everything. Views only call this class."""

    def __init__(self, session, validator=None):
        self._session = session
        self._validator = validator or StayValidator()
        self._rooms = {
            room.number: room
            for room in (
                StandardRoom(101, 1500),
                StandardRoom(102, 1500),
                StandardRoom(103, 1800),
                DeluxeRoom(201, 3500),
                DeluxeRoom(202, 4200),
            )
        }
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
            raise InvalidRoomError(f"Room {number} does not exist.")
        return self._rooms[number]

    def book_room(self, guest_name, room_number, check_in_raw, check_out_raw):
        # Validate EVERYTHING first. Any error raises before state changes,
        # so a rejected request never changes bookings (Rule 7).
        guest = Guest(guest_name)
        room = self.find_room(room_number)
        check_in, check_out = self._validator.validate_dates(
            check_in_raw, check_out_raw
        )
        self._validator.validate_availability(room, check_in, check_out)

        booking = Booking(guest, room, check_in, check_out)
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
            room = self._rooms[data["room"]]
            booking = Booking(
                Guest(data["guest"]),
                room,
                date.fromisoformat(data["check_in"]),
                date.fromisoformat(data["check_out"]),
            )
            room.add_booking(booking)
            self._bookings.append(booking)