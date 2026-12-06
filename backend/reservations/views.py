from datetime import date

from django.shortcuts import redirect, render

from .exceptions import HotelError
from .service import HotelService
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt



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

@csrf_exempt
def api_book_room(request):
    if request.method == "POST":
        try:
            # Receive the data from the frontend request
            data = json.loads(request.body)
            guest_name = data.get("guest_name")
            room_number = data.get("room_number")
            check_in = data.get("check_in")
            check_out = data.get("check_out")

            # Initialize the Service 
            service = HotelService(request.session)

            # Pass data to the service
            booking = service.book_room(guest_name, room_number, check_in, check_out)

            # Return the specific data back to the frontend
            return JsonResponse({
                "status": "success",
                "message": "Booking confirmed!",
                "booking": booking.to_dict()
            }, status=201)

        except HotelError as error:
            # If the validator fails, return a 400 Bad Request with the error message
            return JsonResponse({
                "status": "error",
                "message": error.message
            }, status=400)
        except Exception as e:
            return JsonResponse({"status": "error", "message": str(e)}, status=500)

    return JsonResponse({"error": "Only POST requests are allowed"}, status=405)