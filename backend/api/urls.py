from django.contrib import admin
from django.urls import path
from api.views import get_rooms

urlpatterns = [
    path('api/rooms/', get_rooms, name='get_rooms'),
]