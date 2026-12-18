import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../services/api';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('rentify_theme') === 'dark' ? 'dark' : 'light';
    } catch (error) {
      console.error('Failed to read theme preference', error);
      return 'light';
    }
  });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('rentify_theme', theme);
    } catch (error) {
      console.error('Failed to save theme preference', error);
    }
  }, [theme]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const toggleTheme = () => setTheme((current) => current === 'light' ? 'dark' : 'light');

  const handleContactClick = (event) => {
    setMenuOpen(false);
    if (location.pathname === '/') {
      event.preventDefault();
      document.getElementById('contact-footer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error('Failed to end the server session', error);
    }
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-container">
        <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
          <svg className="brand-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.22.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z" />
          </svg>
          <span>Rentify</span>
          {user?.role === 'ADMIN' && <span className="badge badge-admin">ADMIN</span>}
        </Link>

        <button
          className="nav-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
        </button>

        <nav className={`navbar-nav ${menuOpen ? 'open' : ''}`}>
          <NavLink
            to="/"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            Home
          </NavLink>
          <NavLink
            to="/fleet"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            Fleet
          </NavLink>
          {user?.role !== 'ADMIN' && (
            <>
              <NavLink
                to="/about"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                About
              </NavLink>
              <NavLink
                to="/#contact-footer"
                end
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={handleContactClick}
              >
                Contact
              </NavLink>
            </>
          )}
          {user?.role === 'USER' && (
            <NavLink
              to="/wishlist"
              className={({ isActive }) => `wishlist-nav-toggle ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
              aria-label="Wishlist"
              title="Wishlist"
            >
              <span aria-hidden="true">♡</span>
            </NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              Admin Dashboard
            </NavLink>
          )}
          <div className="nav-auth">
            {user ? (
              user.role === 'USER' ? (
                <div className="user-menu" ref={userMenuRef}>
                  <button
                    type="button"
                    className="user-profile user-menu-trigger"
                    onClick={() => setUserMenuOpen((open) => !open)}
                    aria-expanded={userMenuOpen}
                  >
                    <span className="user-avatar">{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
                    <span className="user-name">{user.name || 'Account'}</span>
                    <span className="user-menu-icon" aria-hidden="true">☰</span>
                  </button>
                  {userMenuOpen && (
                    <div className="user-menu-dropdown">
                      <NavLink to="/profile" onClick={() => { setUserMenuOpen(false); setMenuOpen(false); }}>Profile</NavLink>
                      <NavLink to="/user-dashboard" onClick={() => { setUserMenuOpen(false); setMenuOpen(false); }}>My bookings</NavLink>
                      <NavLink to="/documents" onClick={() => { setUserMenuOpen(false); setMenuOpen(false); }}>Documents</NavLink>
                    </div>
                  )}
                </div>
              ) : (
                <div className="user-profile">
                  <div className="user-avatar">{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</div>
                  <span className="user-name">{user.name || 'Account'}</span>
                  <span className={`badge ${user.role === 'ADMIN' ? 'badge-admin' : 'badge-user'}`}>{user.role}</span>
                </div>
              )
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  Login
                </NavLink>
                <Link
                  to="/register"
                  className="btn btn-primary"
                  onClick={() => setMenuOpen(false)}
                >
                  Register
                </Link>
              </>
            )}
          </div>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? (
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v2m0 14v2M5.64 5.64l1.42 1.42m9.88 9.88 1.42 1.42M3 12h2m14 0h2M5.64 18.36l1.42-1.42m9.88-9.88 1.42-1.42M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" /></svg>
            )}
          </button>
          {user && (
            <button className="btn btn-outline btn-danger nav-logout" onClick={handleLogout}>
              Logout
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
