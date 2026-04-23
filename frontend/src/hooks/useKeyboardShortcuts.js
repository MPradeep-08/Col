import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function useKeyboardShortcuts(onNew, onSearch, onHome, onEscape) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Alt+N (New)
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (onNew) {
          onNew();
        } else {
          // Context aware new
          if (location.pathname.includes('jobs')) {
            navigate('/admin/jobs'); // Assuming job creation is here
          } else if (location.pathname.includes('users')) {
            navigate('/admin/users');
          }
        }
      }

      // Alt+S (Search)
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (onSearch) {
          onSearch();
        } else {
          const searchInput = document.querySelector('input[placeholder*="Search"]');
          if (searchInput) searchInput.focus();
        }
      }

      // Alt+H (Home)
      if (e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (onHome) {
          onHome();
        } else {
          let user = null
          try {
            user = JSON.parse(localStorage.getItem('user'))
          } catch (e) {
            user = null
          }
          if (user?.role === 'admin' && (e.key === '?' || e.key === '/')) {  
            navigate(`/${user.role}/dashboard`);
          } else {
            navigate('/login');
          }
        }
      }

      // Escape (Close)
      if (e.key === 'Escape') {
        if (onEscape) {
          onEscape();
        } else {
          // Close modals/panels by clicking their overlays
          const overlays = document.querySelectorAll('[style*="rgba(15, 23, 42"]');
          overlays.forEach(overlay => {
            if (overlay instanceof HTMLElement) overlay.click();
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate, location, onNew, onSearch, onHome, onEscape]);
}
