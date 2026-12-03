from datetime import date

from django.shortcuts import redirect, render

from .exceptions import HotelError
from .service import HotelService


def rooms_view(request):
    service = HotelService(request.session)
    return render(request, "reservations/rooms.html", {
        "rooms": service.rooms,
        "bookings": service.bookings,
    })


def book_view(request):
    service = HotelService(request.session)
    context = {
        "rooms": service.rooms,
        "form": {},
        "today": date.today().isoformat(),
    }
    if request.method == "POST":
        data = request.POST
        try:
            service.book_room(
                data.get("guest_name"),
                data.get("room_number"),
                data.get("check_in"),
                data.get("check_out"),
            )
        except HotelError as error:        # custom exceptions -> readable message
            context["error"] = error.message
            context["form"] = data         # keep what the user typed
        else:
            return redirect("summary", index=len(service.bookings) - 1)
    return render(request, "reservations/book.html", context)


def summary_view(request, index):
    service = HotelService(request.session)
    try:
        booking = service.get_booking(index)
    except HotelError as error:
        return render(request, "reservations/summary.html", {"error": error.message})
    return render(request, "reservations/summary.html", {"booking": booking})


def reset_view(request):
    if request.method == "POST":
        HotelService(request.session).reset()
    return redirect("rooms")