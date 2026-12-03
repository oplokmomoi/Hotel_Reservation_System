class HotelError(Exception):
    """Base class: views catch this one to catch every hotel error."""

    def __init__(self, message="A hotel booking error occurred."):
        self.message = message
        super().__init__(message)


class InvalidGuestError(HotelError):
    pass


class InvalidRoomError(HotelError):
    pass


class InvalidDateError(HotelError):
    pass


class PastDateError(HotelError):
    pass


class InvalidStayLengthError(HotelError):
    pass


class RoomUnavailableError(HotelError):
    pass