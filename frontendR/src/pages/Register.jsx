import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../services/api';
import PasswordField from '../components/PasswordField';
import './Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (message) setMessage(null);
  };

  const validate = () => {
    const { name, email, phone, password, confirmPassword } = formData;
    if (!name.trim() || !email.trim() || !phone.trim() || !password.trim() || !confirmPassword.trim()) {
      setMessage('All fields are required.');
      setIsSuccess(false);
      return false;
    }
    if (!/^[0-9]{10}$/.test(phone)) {
      setMessage('Phone number must be exactly 10 digits.');
      setIsSuccess(false);
      return false;
    }
    if (!/^\p{L}/u.test(name.trim())) {
      setMessage('Name must start with a letter; it cannot start with a number or special character.');
      setIsSuccess(false);
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setMessage('Please enter a valid email address (e.g. you@example.com).');
      setIsSuccess(false);
      return false;
    }
    if (password.length < 6) {
      setMessage('Password must be at least 6 characters long.');
      setIsSuccess(false);
      return false;
    }
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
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
      const { confirmPassword, ...registrationData } = formData;
      const response = await registerUser(registrationData);
      setIsSuccess(true);
      setMessage(response.message || 'User registered successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setIsSuccess(false);
      const errorMsg = err.response?.data?.message || 'Registration failed. Please try again.';
      setMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h2 className="auth-title">Create Account</h2>
          <p className="auth-subtitle">Join Rentify to reserve and manage car rentals</p>
        </div>

        {message && (
          <div className={`alert ${isSuccess ? 'alert-success' : 'alert-error'}`}>
            <span aria-hidden="true">{isSuccess ? '✓' : '!'}</span>
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="name">Full Name</label>
            <input
              type="text"
              id="name"
              name="name"
              className="form-input"
              placeholder="e.g. Rahul Sharma"
              value={formData.name}
              onChange={handleChange}
              required
              autoComplete="name"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-input"
              placeholder="e.g. rahul@example.com"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="phone">Phone Number</label>
            <input
              type="tel"
              id="phone"
              name="phone"
              className="form-input"
              placeholder="e.g. 9876543210"
              value={formData.phone}
              onChange={handleChange}
              required
              autoComplete="tel"
              inputMode="numeric"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="address">Address <span className="form-hint">(optional)</span></label>
            <textarea
              id="address"
              name="address"
              className="form-input form-textarea"
              rows="2"
              placeholder="Your home or mailing address"
              value={formData.address}
              onChange={handleChange}
              autoComplete="street-address"
            />
          </div>

          <PasswordField
            id="password"
            label="Password"
            placeholder="At least 6 characters"
            value={formData.password}
            onChange={handleChange}
            autoComplete="new-password"
            hint="Must contain at least 6 characters"
          />

          <PasswordField
            id="confirmPassword"
            label="Confirm Password"
            placeholder="Re-enter your password"
            value={formData.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
          />

          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="auth-inline-link">
              Login here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
