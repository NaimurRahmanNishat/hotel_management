# backend/apps/operations/consumers.py
# backend/apps/operations/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from django.conf import settings
from rest_framework_simplejwt.tokens import AccessToken


class HotelUpdatesConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        cookies = self.scope.get('cookies', {})
        raw_token = cookies.get(settings.ACCESS_TOKEN_COOKIE)
        if not raw_token:
            await self.close(code=4001)
            return

        try:
            token = AccessToken(raw_token)
            if token.get('user_type') != 'STAFF':
                await self.close(code=4003)
                return
        except Exception:
            await self.close(code=4001)
            return

        await self.channel_layer.group_add('hotel_staff_updates', self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard('hotel_staff_updates', self.channel_name)

    async def hotel_event(self, event):
        await self.send(text_data=json.dumps({
            'event_type': event['event_type'],
            'payload': event['payload'],
        }))
