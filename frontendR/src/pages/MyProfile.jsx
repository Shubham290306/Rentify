import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateCurrentUser } from '../services/api';
import './CustomerAccount.css';

const MyProfile = () => {
  const { user, login } = useAuth();
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setForm({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' });
  }, [user]);

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const updated = await updateCurrentUser(form);
      login(updated);
      setMessage('Your profile has been updated.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rental-page customer-account-page">
      <div className="page-heading"><div><span className="section-kicker">YOUR RENTIFY ACCOUNT</span><h1>My profile</h1><p>Keep your contact details current for rental updates.</p></div></div>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      <form className="panel profile-edit-panel" onSubmit={submit}>
        <div className="form-grid">
          <div className="form-group"><label className="form-label" htmlFor="profile-name">Full name</label>
            <input id="profile-name" className="form-input" name="name" value={form.name} onChange={updateField} maxLength="120" required /></div>
          <div className="form-group"><label className="form-label" htmlFor="profile-email">Email address</label>
            <input id="profile-email" className="form-input" value={user?.email || ''} readOnly /></div>
          <div className="form-group"><label className="form-label" htmlFor="profile-phone">Phone number</label>
            <input id="profile-phone" className="form-input" name="phone" value={form.phone} onChange={updateField} maxLength="40" required /></div>
          <div className="form-group account-full-width"><label className="form-label" htmlFor="profile-address">Address</label>
            <textarea id="profile-address" className="form-input form-textarea" name="address" rows="3" maxLength="500" value={form.address} onChange={updateField} /></div>
        </div>
        <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
      </form>
    </div>
  );
};

export default MyProfile;
