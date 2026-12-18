import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { deleteMyDocument, getMyDocuments, submitDocuments, updateMyDocuments } from '../services/api';
import './CustomerAccount.css';

const MyDocuments = () => {
  const { user, login } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [front, setFront] = useState(null);
  const [back, setBack] = useState(null);
  const [governmentId, setGovernmentId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditingVerified, setIsEditingVerified] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    getMyDocuments()
      .then(setDocuments)
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load your documents.'))
      .finally(() => setLoading(false));
  }, []);

  const latest = documents[0];
  const validUntil = latest?.expiryDate ? new Date(`${latest.expiryDate}T00:00:00`) : null;
  const hasCurrentVerification = latest?.verificationStatus === 'VERIFIED'
    && validUntil >= new Date(new Date().toDateString());
  const isVerified = latest?.verificationStatus === 'VERIFIED';
  const isLocked = latest?.verificationStatus === 'PENDING' || (isVerified && !isEditingVerified);
  const previewUrls = useMemo(() => ({
    front: front ? URL.createObjectURL(front) : '',
    back: back ? URL.createObjectURL(back) : '',
    governmentId: governmentId ? URL.createObjectURL(governmentId) : ''
  }), [front, back, governmentId]);

  useEffect(() => () => {
    Object.values(previewUrls).filter(Boolean).forEach(URL.revokeObjectURL);
  }, [previewUrls]);

  const startEditingVerifiedDocument = () => {
    setLicenseNumber(latest.licenseNumber);
    setExpiryDate(latest.expiryDate);
    setPhone(latest.phone || user?.phone || '');
    setAddress(latest.address || user?.address || '');
    setFront(null);
    setBack(null);
    setGovernmentId(null);
    setIsEditingVerified(true);
    setError('');
    setMessage('');
  };

  const deletePendingDocument = async () => {
    if (!window.confirm('Delete this pending document submission? It will be removed from admin review.')) return;
    setError('');
    setMessage('');
    setSaving(true);
    try {
      await deleteMyDocument(latest.id);
      setDocuments([]);
      setIsEditingVerified(false);
      setLicenseNumber('');
      setExpiryDate('');
      setFront(null);
      setBack(null);
      setGovernmentId(null);
      setMessage('Pending document submission deleted. You can submit new documents whenever you are ready.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not delete your documents.');
    } finally {
      setSaving(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!isEditingVerified && (!front || !back)) {
      setError('Upload both sides of your driving license.');
      return;
    }

    const formData = new FormData();
    formData.append('licenseNumber', licenseNumber);
    formData.append('expiryDate', expiryDate);
    formData.append('phone', phone);
    formData.append('address', address);
    if (front) formData.append('licenseFront', front);
    if (back) formData.append('licenseBack', back);
    if (governmentId) formData.append('governmentId', governmentId);

    setSaving(true);
    try {
      const saved = isEditingVerified
        ? await updateMyDocuments(latest.id, formData)
        : await submitDocuments(formData);
      login({ ...user, phone: phone.trim(), address: address.trim() || null });
      setDocuments([saved]);
      setFront(null);
      setBack(null);
      setGovernmentId(null);
      setIsEditingVerified(false);
      setMessage(isEditingVerified
        ? 'Documents updated. Your verified status remains unchanged.'
        : 'Documents submitted. We will email you after the review.');
    } catch (requestError) {
      setError(requestError.response?.data?.message
        || (isEditingVerified ? 'Could not update your documents.' : 'Could not submit your documents.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rental-page customer-account-page">
      <div className="page-heading">
        <div><span className="section-kicker">ACCOUNT VERIFICATION</span><h1>My documents</h1>
          <p>Verify your driving license before requesting a rental.</p></div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      {loading ? <div className="page-loading">Loading your documents…</div> : (
        <div className="account-grid">
          <section className="panel account-panel">
            <div className="section-heading"><div><h2>Verification status</h2><p>Each submission is reviewed by the Rentify team.</p></div></div>
            {latest ? (
              <div className="document-status-card">
                <span className={`status-badge ${latest.verificationStatus.toLowerCase()}`}>{latest.verificationStatus}</span>
                <p>License ending in <strong>{latest.licenseNumber.slice(-4)}</strong> · expires {latest.expiryDate}</p>
                <p>Submitted {new Date(latest.uploadedAt).toLocaleDateString()}</p>
                {latest.governmentIdSubmitted && <p>Optional government ID included</p>}
                {latest.rejectionReason && <div className="alert alert-error">{latest.rejectionReason}</div>}
                {hasCurrentVerification && <p className="form-hint">Your license is verified and ready for bookings.</p>}
              </div>
            ) : (
              <div className="empty-panel"><h3>No documents submitted</h3><p>Submit your driving license to enable booking requests.</p></div>
            )}
            {latest?.verificationStatus === 'PENDING' && (
              <>
                <p className="form-hint">Your documents are under review. You can delete this request to remove it from admin review.</p>
                <div className="document-management-actions">
                  <button className="btn btn-outline btn-danger" type="button" onClick={deletePendingDocument} disabled={saving}>Delete pending request</button>
                </div>
              </>
            )}
            {isVerified && (
              <div className="document-management-actions">
                <button className="btn btn-outline" type="button" onClick={startEditingVerifiedDocument} disabled={saving}>Update documents</button>
              </div>
            )}
            {hasCurrentVerification && <Link className="btn btn-outline account-inline-link" to="/fleet">Browse available cars</Link>}
          </section>

          {!isLocked && (
            <form className="panel account-panel" onSubmit={submit}>
              <div className="section-heading"><div><h2>{isEditingVerified ? 'Update verified documents' : latest ? 'Resubmit documents' : 'Submit documents'}</h2><p>{isEditingVerified ? 'Updates keep your verified status and do not require another admin review. Leave file inputs blank to keep the current files.' : 'Your documents are private and visible only to you and authorized administrators.'}</p></div></div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="document-phone">Phone number</label>
                  <input id="document-phone" className="form-input" value={phone} onChange={(event) => setPhone(event.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="document-license-number">Driving license number</label>
                  <input id="document-license-number" className="form-input" value={licenseNumber} onChange={(event) => setLicenseNumber(event.target.value)} maxLength="80" required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="document-expiry">License expiry date</label>
                  <input id="document-expiry" className="form-input" type="date" min={new Date().toISOString().slice(0, 10)} value={expiryDate} onChange={(event) => setExpiryDate(event.target.value)} required />
                </div>
                <div className="form-group account-full-width">
                  <label className="form-label" htmlFor="document-address">Address</label>
                  <textarea id="document-address" className="form-input form-textarea" rows="2" maxLength="500" value={address} onChange={(event) => setAddress(event.target.value)} required />
                </div>
                <DocumentUpload label="Driving license — front side" value={front} preview={previewUrls.front} onChange={setFront} optional={isEditingVerified} hint={isEditingVerified ? 'Optional. Leave blank to keep the current file.' : 'JPEG, PNG, WebP or PDF, up to 5 MB.'} />
                <DocumentUpload label="Driving license — back side" value={back} preview={previewUrls.back} onChange={setBack} optional={isEditingVerified} hint={isEditingVerified ? 'Optional. Leave blank to keep the current file.' : 'JPEG, PNG, WebP or PDF, up to 5 MB.'} />
                <DocumentUpload label="Government ID (optional)" value={governmentId} preview={previewUrls.governmentId} onChange={setGovernmentId} optional hint={isEditingVerified ? 'Optional. Leave blank to keep the current file.' : 'JPEG, PNG, WebP or PDF, up to 5 MB.'} />
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : isEditingVerified ? 'Save changes' : 'Submit for verification'}</button>
                {isEditingVerified && <button className="btn btn-outline" type="button" onClick={() => setIsEditingVerified(false)} disabled={saving}>Cancel</button>}
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

const DocumentUpload = ({ label, value, preview, onChange, optional = false, hint }) => (
  <div className="form-group">
    <label className="form-label">{label}</label>
    <input
      className="form-input file-input"
      type="file"
      accept="image/png,image/jpeg,image/webp,application/pdf"
      onChange={(event) => onChange(event.target.files?.[0] || null)}
      required={!optional}
    />
    <span className="form-hint">{hint || 'JPEG, PNG, WebP or PDF, up to 5 MB.'}</span>
    {value && preview && value.type.startsWith('image/') && <img className="document-upload-preview" src={preview} alt={`${label} preview`} />}
    {value && value.type === 'application/pdf' && <span className="document-file-name">{value.name}</span>}
  </div>
);

export default MyDocuments;
