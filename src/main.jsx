import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, useLocation, useNavigationType } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import './styles/app.css';
import './styles/extra.css';
import './styles/hero.css';
import './styles/home.css';

// ---------------------------------------------------------------------------
// Scroll position persistence (kept per history entry so Back returns to the
// same place, e.g. from a test detail page to the test listing).
// Implemented as a component inside the router: hooks must never be called at
// module top level.
// ---------------------------------------------------------------------------
const SCROLL_KEY = 'avinyaScrollPositions';

function readScrollPositions() {
  try {
    const raw = sessionStorage.getItem(SCROLL_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeScrollPosition(key, y) {
  try {
    const positions = readScrollPositions();
    positions[key] = y;
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(positions));
  } catch {
    /* sessionStorage unavailable: ignore */
  }
}

function ScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    // Restore when going back/forward; start at top for new navigations.
    if (navigationType === 'POP') {
      const saved = readScrollPositions()[location.key];
      if (typeof saved === 'number') window.scrollTo(0, saved);
    } else {
      window.scrollTo(0, 0);
    }

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        writeScrollPosition(location.key, window.scrollY);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [location.key, navigationType]);

  return null;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <CartProvider>
          <ScrollRestoration />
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
