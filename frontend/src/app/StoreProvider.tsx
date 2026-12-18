/* eslint-disable react-hooks/refs */
// src/app/StoreProvider.tsx
'use client';
import { useEffect, useRef } from 'react';
import { Provider } from 'react-redux';
import { setupListeners } from '@reduxjs/toolkit/query';
import { AppStore, makeStore } from '@/redux/store';

export default function StoreProvider({children}: {children: React.ReactNode;}) {
  const storeRef = useRef<AppStore | null>(null);

  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  useEffect(() => {
    if (storeRef.current) {
      // ট্যাব ফোকাস বা ইন্টারনেট রিকানেক্ট হলে স্টেল ডেটা (Room Status, POS) অটো রিফ্রেশ হবে
      const unsubscribe = setupListeners(storeRef.current.dispatch);
      return unsubscribe;
    }
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}