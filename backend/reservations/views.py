from datetime import date
from django.shortcuts import redirect, render
from .exceptions import HotelError
from .service import HotelService
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .models import Room, RoomType, Receipt, Availability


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

# 1. Fetch Rooms (for rooms.html)
@csrf_exempt
def api_get_rooms(request):
    if request.method == "GET":
        rooms = Room.objects.all()
        data = []
        for room in rooms:
            avail = getattr(room, 'availability', None)
            data.append({
                "id": room.room_id,
                "number": room.room_number,
                "type": room.room_type.name,
                "price": float(room.room_type.base_price),
                "available": avail.status == 'Available' if avail else True
            })
        return JsonResponse(data, safe=False)
    return JsonResponse({"error": "Only GET allowed"}, status=405)

# 2. Create Booking (for form.html)
@csrf_exempt
def api_book_room(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            service = HotelService(request.session)
            booking = service.book_room(
                data.get("guest_name"),
                data.get("room_number"),
                data.get("check_in"),
                data.get("check_out")
            )
            return JsonResponse({
                "status": "success",
                "message": "Booking confirmed!",
                "booking": booking.to_dict()
            }, status=201)
        except HotelError as e:
            return JsonResponse({"status": "error", "message": e.message}, status=400)
        except Exception as e:
            return JsonResponse({"status": "error", "message": str(e)}, status=500)
    return JsonResponse({"error": "Only POST allowed"}, status=405)

# 3. Get Booking by Reference (for form.html confirmation)
@csrf_exempt
def api_get_booking(request, ref):
    if request.method == "GET":
        try:
            # Assuming ref is the receipt ID
            receipt = Receipt.objects.get(id=ref)
            return JsonResponse({
                "guest_name": receipt.guest_name,
                "room_number": receipt.room.room_number,
                "check_in": receipt.check_in_date.isoformat(),
                "check_out": receipt.check_out_date.isoformat(),
                "total": float(receipt.total_amount)
            })
        except Receipt.DoesNotExist:
            return JsonResponse({"error": "Booking not found"}, status=404)
    return JsonResponse({"error": "Only GET allowed"}, status=405)