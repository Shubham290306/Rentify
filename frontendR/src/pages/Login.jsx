import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginUser, loginAdmin } from '../services/api';
import PasswordField from '../components/PasswordField';
import './Auth.css';

const Login = () => {
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleTabSwitch = (admin) => {
    setIsAdminMode(admin);
    setMessage(null);
    // Optional preset for quick demo convenience if switched to admin
    if (admin && !formData.email) {
      setFormData({ email: 'admin@rentify.com', password: '' });
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (message) setMessage(null);
  };

  const validate = () => {
    const { email, password } = formData;
    if (!email.trim() || !password.trim()) {
      setMessage('Email and password are required.');
      setIsSuccess(false);
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setMessage('Please enter a valid email address.');
      setIsSuccess(false);
      return false;
    }
    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      setIsSuccess(false);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setMessage(null);

    try {
      const response = isAdminMode
        ? await loginAdmin(formData)
        : await loginUser(formData);

      if (response.success && response.user) {
        if (!response.token) {
          throw new Error('The server did not return an access token. Please try again.');
        }
        setIsSuccess(true);
        setMessage(response.message || 'Login successful!');
        login(response.user, response.token);
        setTimeout(() => {
          let pendingCarId = null;
          try {
            pendingCarId = sessionStorage.getItem('rentify_pending_car_id');
            sessionStorage.removeItem('rentify_pending_car_id');
          } catch {
            pendingCarId = null;
          }
          const bookingRoute = response.user.role === 'USER' && /^\d+$/.test(pendingCarId || '')
            ? `/cars/${pendingCarId}/book`
            : null;
          navigate(response.user.role === 'ADMIN' ? '/admin' : bookingRoute || '/');
        }, 1000);
      } else {
        setIsSuccess(false);
        setMessage(response.message || 'Login failed.');
      }
    } catch (err) {
      setIsSuccess(false);
      const errorMsg =
        err.response?.data?.message || err.message || 'Invalid email or password. Please try again.';
      setMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h2 className="auth-title">Welcome Back</h2>
          <p className="auth-subtitle">
            Sign in to your Rentify {isAdminMode ? 'Admin Portal' : 'Account'}
          </p>
        </div>

        {/* User vs Admin Toggle Tabs */}
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab-btn ${!isAdminMode ? 'active' : ''}`}
            onClick={() => handleTabSwitch(false)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.3" /><path d="M5.5 20v-1.6a6.5 6.5 0 0 1 13 0V20Z" /></svg>
            User Login
          </button>
          <button
            type="button"
            className={`auth-tab-btn ${isAdminMode ? 'active' : ''}`}
            onClick={() => handleTabSwitch(true)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5.1c0 4.4-2.8 7.7-7 9.9-4.2-2.2-7-5.5-7-9.9V6Z" /><path d="m9 12 2 2 4-4" /></svg>
            Admin Login
          </button>
        </div>

        {message && (
          <div className={`alert ${isSuccess ? 'alert-success' : 'alert-error'}`}>
            <span aria-hidden="true">{isSuccess ? '✓' : '!'}</span>
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              {isAdminMode ? 'Admin Email' : 'Email Address'}
            </label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-input"
              placeholder={isAdminMode ? 'admin@rentify.com' : 'you@example.com'}
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
            />
          </div>

          <PasswordField
            id="password"
            label="Password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            labelAccessory={!isAdminMode && (
              <Link to="/forgot-password" className="forgot-password-link">
                Forgot Password?
              </Link>
            )}
          />

          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={loading}
          >
            {loading ? 'Authenticating...' : isAdminMode ? 'Sign In as Admin' : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer">
          {!isAdminMode && (
            <p>
              Don't have an account yet?{' '}
              <Link to="/register" className="auth-inline-link">
                Register here
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
