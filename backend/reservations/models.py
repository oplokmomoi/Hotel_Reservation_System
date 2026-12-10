from django.db import models
from django.core.exceptions import ValidationError

class RoomType(models.Model):
    name = models.CharField(max_length=50) 
    description = models.TextField(blank=True)
    base_price = models.DecimalField(max_digits=8, decimal_places=2)

    def __str__(self):
        return self.name

class Room(models.Model):
    room_id = models.AutoField(primary_key=True)
    room_number = models.CharField(max_length=10, unique=True)
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE)
    
    def save(self, *args, **kwargs):
        if not self.pk: 
            if Room.objects.count() >= 50: 
                raise ValidationError("Room limit reached! You cannot add more than 50 rooms.")
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Room {self.room_number} - {self.room_type.name}"

class Availability(models.Model):
    STATUS_CHOICES = (
        ('Available', 'Available'),
        ('Booked', 'Booked'),
        ('In Maintenance', 'Maintenance'),
    )       
    room = models.OneToOneField(Room, on_delete=models.CASCADE, primary_key=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Available')

    def __str__(self):
        return f"{self.room.room_number} is {self.status}"

class Receipt(models.Model):
    guest_name = models.CharField(max_length=100)
    email = models.EmailField(default="") 
    phone = models.CharField(max_length=20, default="")
    address = models.TextField(default="")
    room = models.ForeignKey(Room, on_delete=models.CASCADE)
    check_in_date = models.DateField()
    check_out_date = models.DateField()
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Receipt #{self.id} - {self.guest_name} (Room {self.room.room_number})"

# THIS IS NOW OUTSIDE THE RECEIPT CLASS
class Rating(models.Model):
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='ratings')
    stars = models.IntegerField(default=5)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.room.room_type.name} - {self.stars} Stars"