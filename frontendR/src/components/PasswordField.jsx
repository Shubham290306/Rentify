import React, { useState } from 'react';

const PasswordField = ({ id, label, value, onChange, placeholder, autoComplete, hint, labelAccessory }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="form-group">
      <div className="password-label-row">
        <label className="form-label" htmlFor={id}>{label}</label>
        {labelAccessory}
      </div>
      <div className="password-input-wrap">
        <input
          type={visible ? 'text' : 'password'}
          id={id}
          name={id}
          className="form-input"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required
          autoComplete={autoComplete}
        />
        <button
          type="button"
          className="password-visibility"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
              <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.6 5 9.5 6.5a1 1 0 0 1 0 1 17 17 0 0 1-3.1 3.7M6.2 6.2A17 17 0 0 0 2.5 11.5a1 1 0 0 0 0 1C3.4 14 6.8 19 12 19c1.1 0 2.1-.2 3-.6" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2.5 12s3.4-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.4 6.5-9.5 6.5S2.5 12 2.5 12Z" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
          )}
        </button>
      </div>
      {hint && <span className="form-hint">{hint}</span>}
    </div>
  );
};

export default PasswordField;
