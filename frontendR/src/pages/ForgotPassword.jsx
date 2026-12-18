import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { forgotPassword, verifyOtp, resetPassword } from '../services/api';
import PasswordField from '../components/PasswordField';
import './Auth.css';

const ForgotPassword = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const navigate = useNavigate();

  // Clear message when editing fields
  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (message) setMessage(null);
  };

  const handleOtpChange = (e) => {
    setOtp(e.target.value);
    if (message) setMessage(null);
  };

  const handlePasswordChange = (e) => {
    setNewPassword(e.target.value);
    if (message) setMessage(null);
  };

  const handleConfirmChange = (e) => {
    setConfirmPassword(e.target.value);
    if (message) setMessage(null);
  };

  // STEP 1: Request OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setMessage('Please enter your email address.');
      setIsSuccess(false);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setMessage('Please enter a valid email address.');
      setIsSuccess(false);
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const response = await forgotPassword(email.trim());
      setIsSuccess(true);
      setMessage(response.message || 'OTP has been sent to your email.');
      setTimeout(() => {
        setMessage(null);
        setStep(2);
      }, 1000);
    } catch (err) {
      setIsSuccess(false);
      const errorMsg = err.response?.data?.message || 'Failed to send OTP. Please check your email.';
      setMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      setMessage('Please enter the 6-digit OTP code.');
      setIsSuccess(false);
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const response = await verifyOtp(email.trim(), otp.trim());
      setIsSuccess(true);
      setMessage(response.message || 'OTP verified successfully!');
      setTimeout(() => {
        setMessage(null);
        setStep(3);
      }, 1000);
    } catch (err) {
      setIsSuccess(false);
      const errorMsg = err.response?.data?.message || 'Invalid or expired OTP. Please try again.';
      setMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword.trim() || !confirmPassword.trim()) {
      setMessage('Please fill in both password fields.');
      setIsSuccess(false);
      return;
    }
    if (newPassword.length < 6) {
      setMessage('Password must be at least 6 characters long.');
      setIsSuccess(false);
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage('Passwords do not match. Please re-enter.');
      setIsSuccess(false);
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const response = await resetPassword(email.trim(), otp.trim(), newPassword);
      setIsSuccess(true);
      setMessage(response.message || 'Password reset successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setIsSuccess(false);
      const errorMsg = err.response?.data?.message || 'Failed to reset password. Please try again.';
      setMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h2 className="auth-title">Reset Password</h2>
          <p className="auth-subtitle">Follow the 3-step verification to secure your account</p>
        </div>

        {/* Step Progress Indicator */}
        <div className="step-indicator">
          <div className={`step-item ${step === 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
            <div className="step-number">{step > 1 ? '✓' : '1'}</div>
            <span className="step-label">Email</span>
          </div>
          <div className={`step-item ${step === 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
            <div className="step-number">{step > 2 ? '✓' : '2'}</div>
            <span className="step-label">OTP</span>
          </div>
          <div className={`step-item ${step === 3 ? 'active' : ''}`}>
            <div className="step-number">3</div>
            <span className="step-label">Password</span>
          </div>
        </div>

        {message && (
          <div className={`alert ${isSuccess ? 'alert-success' : 'alert-error'}`}>
            <span aria-hidden="true">{isSuccess ? '✓' : '!'}</span>
            <span>{message}</span>
          </div>
        )}

        {/* STEP 1: Enter Email */}
        {step === 1 && (
          <form onSubmit={handleSendOtp} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="reset-email">Your Account Email</label>
              <input
                type="email"
                id="reset-email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={handleEmailChange}
                required
                autoComplete="email"
              />
              <span className="form-hint">We will send a 6-digit verification code to this address</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={loading}
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        )}

        {/* STEP 2: Verify OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} noValidate>
            <div className="info-box">
              <span className="info-label">Target Email:</span>
              <span className="info-value">{email}</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="otp">6-Digit Verification Code</label>
              <input
                type="text"
                id="otp"
                className="form-input"
                placeholder="e.g. 123456"
                value={otp}
                onChange={handleOtpChange}
                maxLength="6"
                required
                autoComplete="one-time-code"
                style={{ textAlign: 'center', letterSpacing: '0.3em', fontSize: '1.25rem', fontWeight: 'bold' }}
              />
              <span className="form-hint">Enter the 6-digit code sent to your email (valid for 5 mins)</span>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => { setStep(1); setMessage(null); }}
                style={{ flex: 1 }}
              >
                Change Email
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ flex: 2 }}
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: New Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} noValidate>
            <div className="info-box">
              <div>
                <span className="info-label">Account: </span>
                <span className="info-value" style={{ fontSize: '0.85rem' }}>{email}</span>
              </div>
              <span className="badge badge-user">OTP Verified</span>
            </div>

            <PasswordField
              id="newPassword"
              label="New Password"
              placeholder="At least 6 characters"
              value={newPassword}
              onChange={handlePasswordChange}
              autoComplete="new-password"
            />

            <PasswordField
              id="confirmPassword"
              label="Confirm New Password"
              placeholder="Re-type your password"
              value={confirmPassword}
              onChange={handleConfirmChange}
              autoComplete="new-password"
            />

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={loading}
            >
              {loading ? 'Updating Password...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div className="auth-footer">
          <p>
            Remember your credentials?{' '}
            <Link to="/login" className="auth-inline-link">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
