from datetime import date, datetime

from .exceptions import (
    InvalidDateError,
    InvalidStayLengthError,
    PastDateError,
    RoomUnavailableError,
)


class StayValidator:
    """All check-in / check-out rules live here (not in views or templates)."""

    MAX_NIGHTS = 30

    def __init__(self, today=None):
        self._today = today or date.today()

    def parse_date(self, value, label):
        """Rule 1: must be a real date (YYYY-MM-DD)."""
        text = (value or "").strip()
        if not text:
            raise InvalidDateError(f"{label} date is required.")
        try:
            return datetime.strptime(text, "%Y-%m-%d").date()
        except ValueError:
            raise InvalidDateError(
                f"{label} date is not a valid date (use YYYY-MM-DD)."
            )

    @staticmethod
    def nights_between(check_in, check_out):
        """Rule 6: the number of nights is computed in one place only."""
        return (check_out - check_in).days

    def validate_dates(self, check_in_raw, check_out_raw):
        """Rules 1-4. Returns (check_in, check_out) as date objects."""
        check_in = self.parse_date(check_in_raw, "Check-in")
        check_out = self.parse_date(check_out_raw, "Check-out")

        if check_in < self._today:                      # Rule 2
            raise PastDateError("Check-in date cannot be in the past.")

        nights = self.nights_between(check_in, check_out)
        if nights < 1:                                  # Rule 3
            raise InvalidStayLengthError(
                "Check-out must be at least 1 night after check-in."
            )
        if nights > self.MAX_NIGHTS:                    # Rule 4
            raise InvalidStayLengthError(
                f"Maximum stay is {self.MAX_NIGHTS} nights."
            )
        return check_in, check_out

    def validate_availability(self, room, check_in, check_out):
        """Rule 5: no overlap with existing bookings of this room."""
        if not room.is_available(check_in, check_out):
            raise RoomUnavailableError(
                f"Room {room.number} is already booked for those dates."
            )