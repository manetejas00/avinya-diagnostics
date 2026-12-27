import React from 'react';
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
const [scrollPosition, setScrollPosition] = useState({ x: 0, y: 0 });

useEffect(() => {
  // Save current scroll position on unload/navigate away
  const handleBeforeUnload = () => {
    setScrollPosition({ x: window.scrollX, y: window.scrollY });
  };
  window.addEventListener('beforeunload', handleBeforeUnload);
  // Save on page hide (tabs closed, navigation)
  const handleVisibilityChange = () => {
    if (document.hidden) {
      setScrollPosition({ x: window.scrollX, y: window.scrollY });
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => {
    window.removeEventListener('beforeunload', handleBeforeUnload);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}, []);

useEffect(() => {
  // Restore scroll position after mount when coming from internal nav
  const saved = sessionStorage.getItem('avinyaScrollPos');
  if (saved) {
    const pos = JSON.parse(saved);
    window.scrollTo(pos.x, pos.y);
    sessionStorage.removeItem('avinyaScrollPos');
  }
}, []);

function App() {
  // Persist scroll position on route change
  useEffect(() => {
    return () => {
      sessionStorage.setItem('avinyaScrollPos', JSON.stringify({ x: window.scrollX, y: window.scrollY }));
    };
  }, []);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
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
