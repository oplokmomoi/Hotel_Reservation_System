from django.urls import path

from . import views

urlpatterns = [
    path("", views.rooms_view, name="rooms"),
    path("book/", views.book_view, name="book"),
    path("summary/<int:index>/", views.summary_view, name="summary"),
    path("reset/", views.reset_view, name="reset"),
    path("api/rooms/search/", views.api_rooms_search, name="api_rooms_search"),
]