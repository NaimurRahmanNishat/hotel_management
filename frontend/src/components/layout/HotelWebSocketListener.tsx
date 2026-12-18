// src/components/layout/HotelWebSocketListener.tsx
'use client';
import { useEffect } from 'react';
import { baseApi } from '@/redux/api/baseApi';
import { useAppDispatch } from '@/redux/hooks';

export default function HotelWebSocketListener() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ENABLE_WS !== 'true') return;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const wsUrl = `${protocol}://${window.location.host}/ws/hotel-updates/`;
    let socket: WebSocket | null = null;

    try {
      socket = new WebSocket(wsUrl);
      socket.onmessage = () => {
        dispatch(baseApi.util.invalidateTags(['Room', 'Housekeeping']));
      };
    } catch {
      // WSGI runserver-WebSocket 
    }

    return () => {
      socket?.close();
    };
  }, [dispatch]);

  return null;
}
