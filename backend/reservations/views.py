from datetime import date

from django.http import JsonResponse
from django.shortcuts import redirect, render
from .exceptions import HotelError
from .service import HotelService
from .validator import StayValidator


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
        except HotelError as error:
            context["error"] = error.message
            context["form"] = data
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


def api_rooms_search(request):
    service = HotelService(request.session)
    checkin_raw = request.GET.get("checkin", "").strip()
    checkout_raw = request.GET.get("checkout", "").strip()

    try:
        adults = max(1, int(request.GET.get("adults", 1) or 1))
    except (TypeError, ValueError):
        adults = 1

    try:
        children = max(0, int(request.GET.get("children", 0) or 0))
    except (TypeError, ValueError):
        children = 0

    try:
        check_in = date.fromisoformat(checkin_raw)
        check_out = date.fromisoformat(checkout_raw)
    except ValueError:
        return JsonResponse(
            {"error": "Invalid check-in or check-out date.", "rooms": []},
            status=400,
        )

    if check_out <= check_in:
        return JsonResponse(
            {"error": "Check-out date must be after check-in date.", "rooms": []},
            status=400,
        )

    nights = StayValidator.nights_between(check_in, check_out)
    available_rooms = []

    for room in service.rooms:
        if room.is_available(check_in, check_out):
            total = room.calculate_rate(nights)
            available_rooms.append({
                "id": room.number,
                "number": room.number,
                "room_type": room.room_type,
                "name": f"{room.room_type} Room #{room.number}",
                "description": room.pricing_note,
                "price_per_night": room.nightly_rate,
                "total": total,
            })

    return JsonResponse({
        "checkin": check_in.isoformat(),
        "checkout": check_out.isoformat(),
        "nights": nights,
        "adults": adults,
        "children": children,
        "rooms": available_rooms,
    })
