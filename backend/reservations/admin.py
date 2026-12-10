from django.contrib import admin
from .models import RoomType, Room, Availability, Receipt, Rating

admin.site.register(RoomType)
admin.site.register(Room)
admin.site.register(Availability)
admin.site.register(Receipt)
admin.site.register(Rating)