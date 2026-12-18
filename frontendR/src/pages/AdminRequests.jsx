import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  getAdminBookings, getAdminDocuments, getLicenseImage, getPrivateDocument,
  imageUrl, reviewDocuments, updateBookingStatus
} from '../services/api';

const bookingFilters = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];
const documentFilters = ['PENDING', 'VERIFIED', 'REJECTED', 'ALL'];

const AdminRequests = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view') === 'documents' ? 'DOCUMENTS' : 'BOOKINGS';
  const [status, setStatus] = useState('ALL');
  const [bookings, setBookings] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [documentStatus, setDocumentStatus] = useState('PENDING');
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [bookingReasons, setBookingReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (view !== 'BOOKINGS') return;
    setLoading(true);
    setError('');
    getAdminBookings(status).then(setBookings).catch((requestError) => {
      setError(requestError.response?.data?.message || 'Could not load rental requests.');
    }).finally(() => setLoading(false));
  }, [status, view]);

  useEffect(() => {
    if (view !== 'DOCUMENTS') return;
    setLoading(true);
    setError('');
    getAdminDocuments(documentStatus).then(setDocuments).catch((requestError) => {
      setError(requestError.response?.data?.message || 'Could not load customer documents.');
    }).finally(() => setLoading(false));
  }, [documentStatus, view]);

  useEffect(() => () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
  }, [preview]);

  const changeBookingStatus = async (booking, nextStatus) => {
    const reason = bookingReasons[booking.id] || '';
    if (nextStatus === 'REJECTED' && !reason.trim()) {
      setError('Enter a review reason before rejecting a booking.');
      return;
    }
    setUpdating(booking.id);
    setError('');
    try {
      const updated = await updateBookingStatus(booking.id, nextStatus, reason);
      setBookings((current) => status === 'PENDING'
        ? current.filter((item) => item.id !== booking.id)
        : current.map((item) => item.id === booking.id ? updated : item));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this booking status.');
    } finally {
      setUpdating(null);
    }
  };

  const changeDocumentStatus = async (document, nextStatus) => {
    const reason = rejectionReasons[document.id] || '';
    if (nextStatus === 'REJECTED' && !reason.trim()) {
      setError('Enter a review reason before rejecting a document.');
      return;
    }
    setUpdating(document.id);
    setError('');
    try {
      const updated = await reviewDocuments(document.id, nextStatus, reason);
      setDocuments((current) => documentStatus === 'PENDING'
        ? current.filter((item) => item.id !== document.id)
        : current.map((item) => item.id === document.id ? updated : item));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update document verification.');
    } finally {
      setUpdating(null);
    }
  };

  const showFile = async (document, type) => {
    setPreviewLoading(true);
    setError('');
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview(null);
    try {
      const blob = await getPrivateDocument(document.id, type, true);
      setPreview({ url: URL.createObjectURL(blob), type: blob.type, title: `${document.customerName} — ${type.replace('_', ' ')}` });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load this private document.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const showLegacyLicense = async (bookingId) => {
    setPreviewLoading(true);
    setError('');
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview(null);
    try {
      const blob = await getLicenseImage(bookingId);
      setPreview({ url: URL.createObjectURL(blob), type: blob.type, title: 'Booking driving license' });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load the driving license image.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  return (
    <div className="rental-page">
      <div className="page-heading"><div><span className="section-kicker">BOOKING MANAGEMENT</span><h1>Rental requests</h1>
        <p>Review customer documents separately from booking approvals.</p></div></div>
      <div className="status-tabs admin-review-tabs" role="tablist" aria-label="Admin review type">
        <button type="button" className={view === 'BOOKINGS' ? 'active' : ''} onClick={() => setSearchParams({})} role="tab" aria-selected={view === 'BOOKINGS'}>Bookings</button>
        <button type="button" className={view === 'DOCUMENTS' ? 'active' : ''} onClick={() => setSearchParams({ view: 'documents' })} role="tab" aria-selected={view === 'DOCUMENTS'}>Customer documents</button>
      </div>

      {view === 'BOOKINGS' ? (
        <>
          <div className="status-tabs" role="tablist" aria-label="Filter rental requests">
            {bookingFilters.map((filter) => <button key={filter} type="button" className={status === filter ? 'active' : ''} onClick={() => setStatus(filter)} role="tab" aria-selected={status === filter}>{filter}</button>)}
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          {loading ? <div className="page-loading">Loading rental requests…</div> : bookings.length ? (
            <div className="table-scroll"><table className="data-table request-table">
              <thead><tr><th>Customer</th><th>License record</th><th>Vehicle</th><th>Rental</th><th>Pickup</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{bookings.map((booking) => <tr key={booking.id}>
                <td><strong>{booking.customerName}</strong><small>{booking.email}</small><small>{booking.phone || 'Phone not provided'}</small></td>
                <td>{booking.licenseNumber ? <><strong>{booking.licenseNumber}</strong>{booking.licenseImageUrl && <button className="text-button" type="button" onClick={() => showLegacyLicense(booking.id)}>View legacy license</button>}</> : <span className="muted-copy">See customer documents</span>}</td>
                <td><div className="table-car"><img src={imageUrl(booking.car.imageUrl) || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=140&q=70'} alt="" /><span><strong>{booking.car.name}</strong><small>{booking.car.brand}</small></span></div></td>
                <td>{booking.rentalDuration.toLowerCase()} × {booking.durationCount}</td>
                <td>{booking.pickupDate}<small>{booking.timeslot}</small>{booking.returnDate && <small>Return: {booking.returnDate} {booking.returnTime}</small>}</td>
                <td>₹{Number(booking.totalPrice).toLocaleString('en-IN')}</td>
                <td><span className={`status-badge ${booking.status.toLowerCase()}`}>{booking.status}</span>
                  <small>Payment: {booking.paymentStatus || 'UNPAID'}</small>
                  {booking.rejectionReason && <small>{booking.rejectionReason}</small>}</td>
                <td>{booking.status === 'PENDING' ? <div className="document-review-actions">
                  {booking.documentId && <span className="muted-copy">License: {booking.documentVerificationStatus || 'PENDING'}</span>}
                  <textarea className="form-input form-textarea" rows="2" maxLength="1000" placeholder="Reason required to reject" value={bookingReasons[booking.id] || ''} onChange={(event) => setBookingReasons((current) => ({ ...current, [booking.id]: event.target.value }))} />
                  <button type="button" className="btn btn-primary btn-small" disabled={updating === booking.id} onClick={() => changeBookingStatus(booking, 'APPROVED')}>Approve</button>
                  <button type="button" className="btn btn-outline btn-danger btn-small" disabled={updating === booking.id} onClick={() => changeBookingStatus(booking, 'REJECTED')}>Reject</button>
                </div> : <span className="muted-copy">Reviewed</span>}</td>
              </tr>)}</tbody>
            </table></div>
          ) : <div className="empty-panel"><h2>No {status === 'ALL' ? '' : status.toLowerCase()} requests</h2><p>Rental requests will appear here when a customer submits a booking.</p></div>}
        </>
      ) : (
        <>
          <div className="status-tabs" role="tablist" aria-label="Filter customer documents">
            {documentFilters.map((filter) => <button key={filter} type="button" className={documentStatus === filter ? 'active' : ''} onClick={() => setDocumentStatus(filter)} role="tab" aria-selected={documentStatus === filter}>{filter}</button>)}
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          {loading ? <div className="page-loading">Loading customer documents…</div> : documents.length ? (
            <div className="table-scroll"><table className="data-table request-table">
              <thead><tr><th>Customer</th><th>License</th><th>Private files</th><th>Submitted</th><th>Status</th><th>Review</th></tr></thead>
              <tbody>{documents.map((document) => <tr key={document.id}>
                <td><strong>{document.customerName}</strong><small>{document.email}</small><small>{document.phone || 'Phone not provided'}</small><small>{document.address || 'Address not provided'}</small></td>
                <td><strong>{document.licenseNumber}</strong><small>Expires {document.expiryDate}</small></td>
                <td><div className="document-file-actions">
                  <button className="text-button" type="button" onClick={() => showFile(document, 'FRONT')}>Front</button>
                  <button className="text-button" type="button" onClick={() => showFile(document, 'BACK')}>Back</button>
                  {document.governmentIdSubmitted && <button className="text-button" type="button" onClick={() => showFile(document, 'GOVERNMENT_ID')}>Government ID</button>}
                </div></td>
                <td>{new Date(document.uploadedAt).toLocaleDateString()}</td>
                <td><span className={`status-badge ${document.verificationStatus.toLowerCase()}`}>{document.verificationStatus}</span>{document.rejectionReason && <small>{document.rejectionReason}</small>}</td>
                <td>{document.verificationStatus === 'PENDING' ? <div className="document-review-actions">
                  <textarea className="form-input form-textarea" rows="2" maxLength="1000" placeholder="Reason required to reject" value={rejectionReasons[document.id] || ''} onChange={(event) => setRejectionReasons((current) => ({ ...current, [document.id]: event.target.value }))} />
                  <button type="button" className="btn btn-primary btn-small" disabled={updating === document.id} onClick={() => changeDocumentStatus(document, 'VERIFIED')}>Verify</button>
                  <button type="button" className="btn btn-outline btn-danger btn-small" disabled={updating === document.id} onClick={() => changeDocumentStatus(document, 'REJECTED')}>Reject</button>
                </div> : <span className="muted-copy">Reviewed</span>}</td>
              </tr>)}</tbody>
            </table></div>
          ) : <div className="empty-panel"><h2>No {documentStatus.toLowerCase()} documents</h2><p>Customer license submissions will appear here for private review.</p></div>}
        </>
      )}

      {(preview || previewLoading) && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closePreview(); }}>
        <section className="license-modal panel" role="dialog" aria-modal="true" aria-labelledby="private-file-title">
          <div className="panel-heading"><div><h2 id="private-file-title">{preview?.title || 'Private document'}</h2><p>Private customer document</p></div>
            <button type="button" className="modal-close" onClick={closePreview} aria-label="Close preview">×</button></div>
          {previewLoading && <div className="page-loading">Loading document…</div>}
          {preview?.type === 'application/pdf' && <iframe className="document-pdf-preview" src={preview.url} title={preview.title} sandbox="" />}
          {preview?.type?.startsWith('image/') && <img className="license-preview" src={preview.url} alt={preview.title} />}
        </section>
      </div>}
    </div>
  );
};

export default AdminRequests;
