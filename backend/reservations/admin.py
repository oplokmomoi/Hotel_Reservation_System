from django.contrib import admin
from .models import RoomType, Room, Availability, Receipt, Rating


@admin.register(RoomType)
class RoomTypeAdmin(admin.ModelAdmin):
    list_display = ("name", "base_price", "description")
    search_fields = ("name",)


@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ("room_number", "room_type")
    list_filter = ("room_type",)
    search_fields = ("room_number",)


@admin.register(Availability)
class AvailabilityAdmin(admin.ModelAdmin):
    list_display = ("room", "status")
    list_filter = ("status",)
    list_editable = ("status",)
    search_fields = ("room__room_number",)


@admin.register(Receipt)
class ReceiptAdmin(admin.ModelAdmin):
    # This is what you see when you open Django admin -> Receipts
    list_display = (
        "id",
        "guest_name",
        "room",
        "check_in_date",
        "check_out_date",
        "total_amount",
        "created_at",
    )
    list_filter = ("check_in_date", "check_out_date", "room__room_type", "created_at")
    search_fields = ("guest_name", "email", "phone", "room__room_number")
    date_hierarchy = "created_at"
    readonly_fields = ("created_at",)
    fieldsets = (
        ("Guest", {"fields": ("guest_name", "email", "phone")}),
        ("Stay", {"fields": ("room", "check_in_date", "check_out_date")}),
        ("Payment", {"fields": ("total_amount", "created_at")}),
    )


@admin.register(Rating)
class RatingAdmin(admin.ModelAdmin):
    list_display = ("room", "stars", "created_at")
    list_filter = ("stars", "created_at", "room__room_type")
    search_fields = ("room__room_number", "room__room_type__name")
    readonly_fields = ("created_at",)