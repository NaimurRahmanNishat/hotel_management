# backend/apps/bookings/admin.py
from django.contrib import admin
from .models import Booking, BookingRoom, Guest, GuestRequest, PromoCode, StayingGuest

admin.site.register([Guest, PromoCode, Booking, BookingRoom, StayingGuest, GuestRequest])
