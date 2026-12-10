from datetime import timedelta
from .exceptions import InvalidGuestError, InvalidRoomError
from .validator import StayValidator

class Guest:
    def __init__(self, name):
        self.name = name  # goes through the setter below (validation)

    @property
    def name(self):
        return self._name

    @name.setter
    def name(self, value):
        value = (value or "").strip()
        if len(value) < 2:
            raise InvalidGuestError("Guest name must be at least 2 characters.")
        self._name = value


class Room:
    """Parent class. Children override calculate_rate() (polymorphism)."""

    room_type = "Room"
    pricing_note = "Flat nightly rate"
    WEEKEND_SURCHARGE = 0.20  # 20% extra for Friday & Saturday

    def __init__(self, number, nightly_rate):
        self._number = number
        self.nightly_rate = nightly_rate  # uses the setter
        self._bookings = []               # encapsulated: private list

    @property
    def number(self):
        return self._number

    @property
    def nightly_rate(self):
        return self._nightly_rate

    @nightly_rate.setter
    def nightly_rate(self, value):
        if value <= 0:
            raise InvalidRoomError("Nightly rate must be greater than zero.")
        self._nightly_rate = value

    @property
    def bookings(self):
        return list(self._bookings)  # a copy, so outside code can't edit it

    def is_available(self, check_in, check_out):
        """Overlap if new_in < existing_out AND new_out > existing_in.
        Back-to-back (new_in == existing_out) is allowed."""
        for b in self._bookings:
            if check_in < b.check_out and check_out > b.check_in:
                return False
        return True

    def add_booking(self, booking):
        self._bookings.append(booking)

    def calculate_rate(self, check_in, check_out):
        """
        Calculates the total by looping through each night.
        Applies a 20% surcharge for Friday (4) and Saturday (5).
        """
        total = 0.0
        current_date = check_in
        while current_date < check_out:
            night_rate = self._nightly_rate
            # 4 = Friday, 5 = Saturday
            if current_date.weekday() in (4, 5):
                night_rate *= (1 + self.WEEKEND_SURCHARGE)
            total += night_rate
            current_date += timedelta(days=1)
        return round(total, 2)


class StandardRoom(Room):
    room_type = "Standard"
    pricing_note = "Weekend +20% | 10% off for stays of 7+ nights"

    def calculate_rate(self, check_in, check_out):
        total = super().calculate_rate(check_in, check_out)
        nights = (check_out - check_in).days
        if nights >= 7:
            total *= 0.90  # 10% discount for 7+ nights
        return round(total, 2)


class DeluxeRoom(Room):
    room_type = "Deluxe"
    SERVICE_CHARGE = 0.12
    pricing_note = "Weekend +20% | +12% service charge"

    def calculate_rate(self, check_in, check_out):
        total = super().calculate_rate(check_in, check_out)
        total *= (1 + self.SERVICE_CHARGE)  # Add 12% service charge
        return round(total, 2)


class Booking:
    def __init__(self, guest, room, check_in, check_out):
        self.guest = guest
        self.room = room
        self.check_in = check_in
        self.check_out = check_out

    @property
    def nights(self):
        return StayValidator.nights_between(self.check_in, self.check_out)

    @property
    def total(self):
        # Polymorphism: same call, different result per room type.
        return self.room.calculate_rate(self.check_in, self.check_out)

    def to_dict(self):
        """Plain data so it can be saved in the Django session."""
        return {
            "guest": self.guest.name,
            "room": self.room.number,
            "check_in": self.check_in.isoformat(),
            "check_out": self.check_out.isoformat(),
        }