import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import './styles/app.css';
import './styles/extra.css';
import './styles/hero.css';

// Scroll position persistence
const scrollPos = { x: 0, y: 0 };
useEffect(() => {
  const handleBeforeUnload = () => {
    sessionStorage.setItem('avinyaScrollPos', JSON.stringify({ x: window.scrollX, y: window.scrollY }));
  };
  window.addEventListener('beforeunload', handleBeforeUnload);
  const handleVisibilityChange = () => {
    if (document.hidden) {
      sessionStorage.setItem('avinyaScrollPos', JSON.stringify({ x: window.scrollX, y: window.scrollY }));
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => {
    window.removeEventListener('beforeunload', handleBeforeUnload);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}, []);

useEffect(() => {
  const saved = sessionStorage.getItem('avinyaScrollPos');
  if (saved) {
    const pos = JSON.parse(saved);
    window.scrollTo(pos.x, pos.y);
    sessionStorage.removeItem('avinyaScrollPos');
  }
}, []);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                borderRadius: '10px',
                background: '#0b1c3f',
                color: '#fff',
                fontSize: '0.87rem',
              },
              success: { iconTheme: { primary: '#f26b0f', secondary: '#0b1c3f' } },
            }}
          />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
