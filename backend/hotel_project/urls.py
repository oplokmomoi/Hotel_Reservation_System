from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    # This line includes ALL reservation URLs (views + api)
    path('', include('reservations.urls')),
]