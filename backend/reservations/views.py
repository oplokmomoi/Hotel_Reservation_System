from django.db.models import Avg
from datetime import date

from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json

from .exceptions import HotelError
from .service import HotelService
from .models import Room, Receipt, RoomType, Rating

# --- HTML VIEWS ---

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


# --- API VIEWS (endpoints) ---

# 1. Fetch Rooms (for rooms.html and frontend JS)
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

# 2. Create Booking (for form.html)
@csrf_exempt
def api_book_room(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            
            # Get all fields from the checkout form
            guest_name = data.get("guest_name")
            room_number = data.get("room_number")
            check_in = data.get("check_in")
            check_out = data.get("check_out")
            email = data.get("email", "")
            phone = data.get("phone", "")
            address = data.get("address", "")

            # 1. Use HotelService to validate
            service = HotelService(request.session)
            booking = service.book_room(guest_name, room_number, check_in, check_out)

            # 2. Get the Room from DB
            django_room = Room.objects.get(room_number=str(room_number))

            # 3. Save the Receipt to the database with the new fields
            Receipt.objects.create(
                guest_name=guest_name,
                email=email,
                phone=phone,
                address=address,
                room=django_room,
                check_in_date=check_in,
                check_out_date=check_out,
                total_amount=booking.total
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

# 4. Submit a Rating (for rating.html)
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
            return JsonResponse({"status": "success", "message": "Rating submitted!"}, status=201)
        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)
    return JsonResponse({"error": "Only POST allowed"}, status=405)

# 5. Get Room Stats for Explore Page (Availability + Average Rating)
@csrf_exempt
def api_room_stats(request):
    if request.method == "GET":
        stats = []
        room_types = RoomType.objects.all()
        
        for rt in room_types:
            available_count = Room.objects.filter(
                room_type=rt, 
                availability__status='Available'
            ).count()
            
            avg_rating = Rating.objects.filter(room__room_type=rt).aggregate(Avg('stars'))['stars__avg']
            
            stats.append({
                "type": rt.name.lower(), 
                "available_count": available_count,
                "average_rating": round(avg_rating, 1) if avg_rating else 0.0
            })
            
        return JsonResponse(stats, safe=False)
<<<<<<< HEAD
    return JsonResponse({"error": "Only GET allowed"}, status=405)
=======
    return JsonResponse({"error": "Only GET allowed"}, status=405)
>>>>>>> 0933764c9a37fb6344f9d47766d0cfc7a94e5f65
