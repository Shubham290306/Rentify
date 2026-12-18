import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { cancelBooking, createRazorpayOrder, getMyBookings, imageUrl } from '../services/api';
import RazorpayCheckout from '../components/RazorpayCheckout';
import './CustomerAccount.css';

const bookingFilters = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];

const UserDashboard = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);
  const [paymentStarting, setPaymentStarting] = useState(null);
  const [checkout, setCheckout] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    getMyBookings().then(setBookings).catch((requestError) => {
      setError(requestError.response?.data?.message || 'Could not load your bookings.');
    }).finally(() => setLoading(false));
  }, []);

  const visibleBookings = useMemo(() => filter === 'ALL'
    ? bookings
    : bookings.filter((booking) => booking.status === filter), [bookings, filter]);

  const cancel = async (bookingId) => {
    setCancelling(bookingId);
    setError('');
    setMessage('');
    try {
      const updated = await cancelBooking(bookingId);
      setBookings((current) => current.map((booking) => booking.id === bookingId ? updated : booking));
      setMessage('Your pending booking request has been cancelled.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not cancel this booking.');
    } finally {
      setCancelling(null);
    }
  };

  const openCheckout = async (bookingId) => {
    setPaymentStarting(bookingId);
    setError('');
    try {
      const order = await createRazorpayOrder(bookingId);
      setCheckout(order);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not open Razorpay Checkout.');
    } finally {
      setPaymentStarting(null);
    }
  };

  const paymentCompleted = (payment) => {
    setBookings((current) => current.map((booking) => booking.id === payment.bookingId
      ? { ...booking, paymentStatus: payment.paymentStatus }
      : booking));
    setCheckout(null);
  };

  return (
    <div className="rental-page user-dashboard">
      <div className="page-heading"><div><span className="section-kicker">YOUR RENTIFY ACCOUNT</span><h1>My bookings</h1>
        <p>Welcome back, {user?.name || 'driver'}. Keep track of your rentals here.</p></div></div>
      <div className="profile-card panel">
        <div className="profile-avatar">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</div>
        <div><span className="section-kicker">PROFILE</span><h2>{user?.name || 'Rentify customer'}</h2><p>{user?.email}</p></div>
        <span className="badge badge-user">CUSTOMER</span>
        <div className="account-shortcuts">
          <Link to="/profile">Edit profile</Link><Link to="/documents">Driving license</Link><Link to="/wishlist">Wishlist</Link>
        </div>
      </div>
      <div className="section-heading"><div><h2>Booking history</h2><p>Check approval status and rental details.</p></div></div>
      <div className="status-tabs" role="tablist" aria-label="Filter your bookings">
        {bookingFilters.map((status) => <button key={status} type="button" className={filter === status ? 'active' : ''} onClick={() => setFilter(status)} role="tab" aria-selected={filter === status}>{status}</button>)}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      {loading ? <div className="page-loading">Loading your bookings…</div> : visibleBookings.length ? (
        <div className="my-bookings-list">
          {visibleBookings.map((booking) => <article className="my-booking-card panel" key={booking.id}>
            <img src={imageUrl(booking.car.imageUrl) || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=420&q=75'} alt={`${booking.car.brand} ${booking.car.name}`} />
            <div className="my-booking-main"><span className="fleet-brand">{booking.car.brand} · {booking.car.category}</span><h3>{booking.car.name}</h3>
              <p>{booking.rentalDuration.toLowerCase()} × {booking.durationCount} · Pickup {booking.pickupDate} at {booking.timeslot}</p>
              {booking.returnDate && <p>Return {booking.returnDate} at {booking.returnTime}</p>}
              {booking.rentalDetails && <p>{booking.rentalDetails}</p>}
              {booking.rejectionReason && <p className="booking-review-reason">Review reason: {booking.rejectionReason}</p>}
            </div>
            <div className="my-booking-meta">
              <span className={`status-badge ${booking.status.toLowerCase()}`}>{booking.status}</span>
              <span className={`status-badge ${(booking.paymentStatus || 'UNPAID').toLowerCase()}`}>Payment: {booking.paymentStatus || 'UNPAID'}</span>
              <strong>₹{Number(booking.totalPrice).toLocaleString('en-IN')}</strong>
              {booking.paymentStatus !== 'PAID' && !['CANCELLED', 'REJECTED'].includes(booking.status) && (
                <button className="btn btn-primary btn-small" type="button" onClick={() => openCheckout(booking.id)}
                  disabled={paymentStarting === booking.id}>
                  {paymentStarting === booking.id ? 'Opening checkout…' : booking.paymentStatus === 'FAILED' ? 'Retry payment' : 'Pay with Razorpay'}
                </button>
              )}
              {booking.status === 'PENDING' && <button className="btn btn-outline btn-danger btn-small" type="button" onClick={() => cancel(booking.id)} disabled={cancelling === booking.id}>{cancelling === booking.id ? 'Cancelling…' : 'Cancel request'}</button>}
            </div>
          </article>)}
        </div>
      ) : <div className="empty-panel"><h2>{filter === 'ALL' ? 'No bookings yet' : `No ${filter.toLowerCase()} bookings`}</h2><p>When you request a rental, it will appear here with its current status.</p><Link className="btn btn-primary" to="/fleet">Browse the fleet</Link></div>}
      {checkout && <RazorpayCheckout
        order={checkout}
        onClose={() => setCheckout(null)}
        onPaymentComplete={paymentCompleted}
      />}
    </div>
  );
};

export default UserDashboard;
