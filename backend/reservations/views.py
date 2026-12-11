from datetime import datetime
import json

from django.db.models import Avg
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.views.decorators.csrf import csrf_exempt

from .exceptions import HotelError
from .models import Rating, Receipt, Room, RoomType
from .service import HotelService

# --- HTML VIEWS ---


def rooms_view(request):
    service = HotelService(request.session)

    rooms_ctx = [
        {
            "number": r.number,
            "room_type": r.room_type,
            "nightly_rate": r.nightly_rate,
            "pricing_note": r.pricing_note,
            "bookings": r.bookings,
        }
        for r in service.rooms
    ]

    bookings_ctx = [
        {
            "guest": {"name": rc.guest_name},
            "room": {"number": rc.room.room_number},
            "check_in": rc.check_in_date,
            "check_out": rc.check_out_date,
            "total": rc.total_amount,
        }
        for rc in Receipt.objects.select_related("room").order_by("-created_at")
    ]

    return render(
        request,
        "reservations/rooms.html",
        {
            "rooms": rooms_ctx,
            "bookings": bookings_ctx,
        },
    )


def book_view(request):
    return redirect("https://hotelreservationsystem-frontend.vercel.app/booking")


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


# --- API VIEWS ---


@csrf_exempt
def api_get_rooms(request):
    if request.method == "GET":
        rooms = Room.objects.all()
        data = []
        for room in rooms:
            avail = getattr(room, "availability", None)
            data.append(
                {
                    "id": room.room_id,
                    "number": room.room_number,
                    "type": room.room_type.name,
                    "price": float(room.room_type.base_price),
                    "available": avail.status == "Available" if avail else True,
                }
            )
        return JsonResponse(data, safe=False)
    return JsonResponse({"error": "Only GET allowed"}, status=405)


@csrf_exempt
def api_book_room(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)

            # Handle both single 'guest_name' and separate 'fname'/'lname'
            guest_name = data.get("guest_name")
            if not guest_name:
                fname = data.get("fname", "").strip()
                lname = data.get("lname", "").strip()
                guest_name = f"{fname} {lname}".strip()

            room_number = data.get("room_number") or data.get("roomId")
            check_in = data.get("check_in")
            check_out = data.get("check_out")
            email = data.get("email", "")
            phone = data.get("phone", "")
            address = data.get("address", "")

            service = HotelService(request.session)
            booking = service.book_room(
                guest_name,
                room_number,
                check_in,
                check_out,
                email=email,
                phone=phone,
                address=address,
            )
            return JsonResponse(
                {
                    "status": "success",
                    "message": "Booking confirmed!",
                    "booking": booking.to_dict(),
                },
                status=201,
            )
        except HotelError as e:
            return JsonResponse({"status": "error", "message": e.message}, status=400)
        except Exception as e:
            return JsonResponse({"status": "error", "message": str(e)}, status=500)
    return JsonResponse({"error": "Only POST allowed"}, status=405)


@csrf_exempt
def api_get_booking(request, ref):
    if request.method == "GET":
        try:
            receipt = Receipt.objects.get(id=ref)
            return JsonResponse(
                {
                    "guest_name": receipt.guest_name,
                    "room_number": receipt.room.room_number,
                    "check_in": receipt.check_in_date.isoformat(),
                    "check_out": receipt.check_out_date.isoformat(),
                    "total": float(receipt.total_amount),
                }
            )
        except Receipt.DoesNotExist:
            return JsonResponse({"error": "Booking not found"}, status=404)
    return JsonResponse({"error": "Only GET allowed"}, status=405)


@csrf_exempt
def api_submit_rating(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            room_type_name = data.get("room_type")
            stars = int(data.get("stars", 5))
            room = Room.objects.filter(room_type__name__iexact=room_type_name).first()
            if not room:
                return JsonResponse({"error": "Room type not found"}, status=404)
            Rating.objects.create(room=room, stars=stars)
            return JsonResponse(
                {"status": "success", "message": "Rating submitted!"}, status=201
            )
        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)
    return JsonResponse({"error": "Only POST allowed"}, status=405)


@csrf_exempt
def api_room_stats(request):
    if request.method == "GET":
        stats = []
        room_types = RoomType.objects.all()
        for rt in room_types:
            available_count = Room.objects.filter(
                room_type=rt, availability__status="Available"
            ).count()
            avg_rating = Rating.objects.filter(room__room_type=rt).aggregate(
                Avg("stars")
            )["stars__avg"]
            stats.append(
                {
                    "type": rt.name.lower(),
                    "available_count": available_count,
                    "average_rating": round(avg_rating, 1) if avg_rating else 0.0,
                }
            )
        return JsonResponse(stats, safe=False)
    return JsonResponse({"error": "Only GET allowed"}, status=405)


@csrf_exempt
def api_check_availability(request):
    if request.method == "GET":
        check_in_str = request.GET.get("checkin") or request.GET.get("check_in")
        check_out_str = request.GET.get("checkout") or request.GET.get("check_out")

        if not check_in_str or not check_out_str:
            return JsonResponse([], safe=False)

        try:
            check_in = datetime.strptime(check_in_str, "%Y-%m-%d").date()
            check_out = datetime.strptime(check_out_str, "%Y-%m-%d").date()
        except ValueError:
            return JsonResponse({"error": "Invalid date format"}, status=400)

        booked_rooms = Receipt.objects.filter(
            check_in_date__lt=check_out, check_out_date__gt=check_in
        ).values_list("room__room_number", flat=True)

        available = Room.objects.exclude(room_number__in=booked_rooms)

        data = []
        for room in available:
            data.append(
                {
                    "id": room.room_id,
                    "number": room.room_number,
                    "type": room.room_type.name,
                    "price": float(room.room_type.base_price),
                    "available": True,
                    "capacity": 2,
                    "name": f"{room.room_type.name} Room #{room.room_number}",
                    "description": f"{room.room_type.name} room accommodation.",
                    "price_per_night": float(room.room_type.base_price),
                    "room_type": room.room_type.name,
                    "nightly_rate": float(room.room_type.base_price),
                }
            )

        return JsonResponse(data, safe=False)
    return JsonResponse({"error": "Only GET allowed"}, status=405)