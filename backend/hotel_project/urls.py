from django.urls import include, path
from reservations.views import api_book_room
from django.contrib import admin
from reservations import views

urlpatterns = [
    path('admin/', admin.site.urls), 
    path('', views.rooms_view, name='rooms'),
    path('book/', views.book_view, name='book'),
    path("", include("reservations.urls")),
    path('api/book/', api_book_room, name='api_book_room'),
]