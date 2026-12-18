# backend/apps/operations/routing.py
from django.urls import path
from .consumers import HotelUpdatesConsumer

websocket_urlpatterns = [
    path('ws/hotel-updates/', HotelUpdatesConsumer.as_asgi()),
]