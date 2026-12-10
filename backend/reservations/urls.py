from django.urls import path
from . import views

urlpatterns = [
    path("", views.rooms_view, name="rooms"),
    path("book/", views.book_view, name="book"),
    path("summary/<int:index>/", views.summary_view, name="summary"),
    path("reset/", views.reset_view, name="reset"),
    path('api/rooms/', views.api_get_rooms, name='api_get_rooms'),
    path('api/book/', views.api_book_room, name='api_book_room'),
    path('api/booking/<str:ref>/', views.api_get_booking, name='api_get_booking'),
        path('api/rooms/search/', views.api_check_availability, name='api_check_availability'),
    
    # New API routes
    path('api/rate/', views.api_submit_rating, name='api_submit_rating'),
    path('api/stats/', views.api_room_stats, name='api_room_stats'),
]