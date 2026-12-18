import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createBooking, createRazorpayOrder, getCarPeriodAvailability, getCar, getMyDocuments, imageUrl
} from '../services/api';
import RazorpayCheckout from '../components/RazorpayCheckout';

const localDate = (date) => {
  const adjusted = new Date(date);
  adjusted.setMinutes(adjusted.getMinutes() - adjusted.getTimezoneOffset());
  return adjusted.toISOString().slice(0, 10);
};

const getToday = () => localDate(new Date());
const getTomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return localDate(date);
};
const getDefaultPickup = () => {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return { date: localDate(date), time: date.toTimeString().slice(0, 5) };
};

const BookingForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [car, setCar] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [duration, setDuration] = useState('DAILY');
  const [pickup, setPickup] = useState(getDefaultPickup);
  const pickupDate = pickup.date;
  const pickupTime = pickup.time;
  const [returnDate, setReturnDate] = useState(getTomorrow());
  const [returnTime, setReturnTime] = useState('10:00');
  const [rentalDetails, setRentalDetails] = useState('');
  const [available, setAvailable] = useState(null);
  const [unavailablePeriods, setUnavailablePeriods] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilityError, setAvailabilityError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState(null);
  const [checkout, setCheckout] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getCar(id), getMyDocuments()])
      .then(([loadedCar, loadedDocuments]) => {
        if (!active) return;
        setCar(loadedCar);
        setDocuments(loadedDocuments);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load booking details.');
      });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    setAvailable(null);
    setUnavailablePeriods([]);
    setAvailabilityLoading(true);
    setAvailabilityError('');
    getCarPeriodAvailability(id, pickupDate, pickupTime, returnDate, returnTime)
      .then((result) => {
        if (!active) return;
        setAvailable(result.available);
        setUnavailablePeriods(result.unavailablePeriods);
      })
      .catch((requestError) => {
        if (!active) return;
        setAvailabilityError(requestError.response?.data?.message || 'Could not verify availability for these dates.');
      })
      .finally(() => { if (active) setAvailabilityLoading(false); });
    return () => { active = false; };
  }, [id, pickupDate, pickupTime, returnDate, returnTime]);

  const latestDocument = documents[0];
  const validDocumentForPeriod = latestDocument?.verificationStatus === 'VERIFIED'
    && latestDocument.expiryDate >= returnDate;
  const returnAfterPickup = new Date(`${returnDate}T${returnTime}:00`) > new Date(`${pickupDate}T${pickupTime}:00`);
  const formatAvailabilityDateTime = (value) => new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
  const total = useMemo(() => {
    if (!car || !returnAfterPickup) return 0;
    const minutes = (new Date(`${returnDate}T${returnTime}:00`) - new Date(`${pickupDate}T${pickupTime}:00`)) / 60000;
    const unitMinutes = { HOURLY: 60, DAILY: 1440, WEEKLY: 10080 }[duration];
    const count = Math.ceil(minutes / unitMinutes);
    const rate = { HOURLY: car.hourlyRate, DAILY: car.dailyRate, WEEKLY: car.weeklyRate }[duration];
    return Number(rate || 0) * count;
  }, [car, duration, pickupDate, pickupTime, returnDate, returnTime, returnAfterPickup]);

  const openCheckout = async (bookingId) => {
    setCheckoutLoading(true);
    setError('');
    try {
      const order = await createRazorpayOrder(bookingId);
      setCheckout(order);
    } catch (requestError) {
      setError(requestError.response?.data?.message
        || 'Your booking was submitted, but Razorpay Checkout could not be opened. Please retry.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!validDocumentForPeriod) {
      setError('A verified driving license valid through the return date is required.');
      return;
    }
    if (!returnAfterPickup) {
      setError('Return time must be after pickup time.');
      return;
    }
    if (!car?.available || available !== true) {
      setError('This car is not available for the selected rental period.');
      return;
    }
    setSaving(true);
    try {
      const booking = await createBooking({
        carId: Number(id),
        rentalDuration: duration,
        pickupDate,
        pickupTime,
        returnDate,
        returnTime,
        rentalDetails
      });
      setCreatedBookingId(booking.id);
      await openCheckout(booking.id);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not submit your booking request.');
    } finally {
      setSaving(false);
    }
  };

  if (error && !car) return <div className="rental-page"><div className="alert alert-error">{error}</div></div>;
  if (!car) return <div className="page-loading">Loading booking details…</div>;

  return (
    <div className="rental-page booking-page">
      <Link to={`/cars/${car.id}`} className="back-link">← Back to vehicle</Link>
      <div className="page-heading"><div><span className="section-kicker">BOOK YOUR RENTAL</span><h1>Request a booking</h1><p>Your reservation will be confirmed by our team.</p></div></div>
      {!car.available && <div className="alert alert-error">This car is currently unavailable.</div>}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="booking-layout">
        <form className="panel booking-form" onSubmit={submit}>
          <h2>Rental details</h2>
          <div className="form-group"><label className="form-label" htmlFor="booking-car">Selected car</label>
            <input id="booking-car" className="form-input" value={`${car.brand} ${car.name}`} readOnly /></div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label" htmlFor="rental-duration">Rental rate</label>
              <select id="rental-duration" className="form-input" value={duration} onChange={(event) => setDuration(event.target.value)}>
                <option value="HOURLY">Hourly</option><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option>
              </select></div>
            <div className="form-group"><label className="form-label" htmlFor="pickup-date">Pickup date</label>
              <input id="pickup-date" className="form-input" type="date" min={getToday()} value={pickupDate} onChange={(event) => setPickup((current) => ({ ...current, date: event.target.value }))} required /></div>
            <div className="form-group"><label className="form-label" htmlFor="pickup-time">Pickup time</label>
              <input id="pickup-time" className="form-input" type="time" value={pickupTime} onChange={(event) => setPickup((current) => ({ ...current, time: event.target.value }))} required /></div>
            <div className="form-group"><label className="form-label" htmlFor="return-date">Return date</label>
              <input id="return-date" className="form-input" type="date" min={pickupDate || getToday()} value={returnDate} onChange={(event) => setReturnDate(event.target.value)} required /></div>
            <div className="form-group"><label className="form-label" htmlFor="return-time">Return time</label>
              <input id="return-time" className="form-input" type="time" value={returnTime} onChange={(event) => setReturnTime(event.target.value)} required /></div>
          </div>
          <div className="form-group"><label className="form-label" htmlFor="rental-details">Additional rental details</label>
            <textarea id="rental-details" className="form-input form-textarea" rows="3" maxLength="2000" value={rentalDetails} onChange={(event) => setRentalDetails(event.target.value)} placeholder="Anything we should know about your trip?" /></div>

          <h2 className="form-section-title">Driving license verification</h2>
          {validDocumentForPeriod ? (
            <div className="alert alert-success">Your driving license is verified and valid through your return date.</div>
          ) : (
            <div className="alert alert-error">
              {latestDocument?.verificationStatus === 'PENDING'
                ? 'Your driving license is still under review.'
                : latestDocument?.verificationStatus === 'REJECTED'
                  ? `Your last submission was rejected: ${latestDocument.rejectionReason || 'Please resubmit your documents.'}`
                  : latestDocument?.verificationStatus === 'VERIFIED'
                    ? 'Your verified license expires before the selected return date.'
                    : 'Submit your driving license and wait for verification before booking.'}
              {' '}<Link to="/documents">Manage documents</Link>
            </div>
          )}
          <div className="booking-availability" aria-live="polite">
            {availabilityLoading ? <span>Checking availability for your dates…</span>
              : availabilityError ? <span className="text-danger">{availabilityError}</span>
                : available ? <span className="text-success">Available for this period</span>
                  : <div className="text-danger">
                    <span>This car is unavailable for your selected period.</span>
                    {unavailablePeriods.length > 0 && (
                      <ul className="unavailable-period-list">
                        {unavailablePeriods.map((period) => (
                          <li key={`${period.start}-${period.end}`}>
                            Booked from {formatAvailabilityDateTime(period.start)} to {formatAvailabilityDateTime(period.end)}
                          </li>
                        ))}
                      </ul>
                    )}
                    {unavailablePeriods.length > 0 && <span>Try choosing a pickup after the listed return time.</span>}
                  </div>}
          </div>
          {createdBookingId ? (
            <button type="button" className="btn btn-primary booking-submit"
              onClick={() => openCheckout(createdBookingId)} disabled={checkoutLoading}>
              {checkoutLoading ? 'Opening Razorpay…' : 'Continue to payment'}
            </button>
          ) : (
            <button type="submit" className="btn btn-primary booking-submit" disabled={saving || !validDocumentForPeriod || !returnAfterPickup || !car.available || available !== true || availabilityLoading}>
              {saving ? 'Submitting request…' : 'Submit booking request'}
            </button>
          )}
        </form>
        <aside className="panel booking-summary">
          <img src={imageUrl(car.imageUrl) || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=700&q=80'} alt={`${car.brand} ${car.name}`} />
          <span className="fleet-brand">{car.brand} · {car.category}</span><h2>{car.name}</h2>
          <div className="summary-price"><span>Estimated total</span><strong>₹{total.toLocaleString('en-IN')}</strong></div>
          <p>Estimated from the selected rental rate and rental period. The server validates availability and calculates the final total.</p>
        </aside>
      </div>
      {checkout && <RazorpayCheckout
        order={checkout}
        onClose={() => setCheckout(null)}
        onPaymentComplete={() => {
          setCheckout(null);
          navigate('/user-dashboard');
        }}
      />}
    </div>
  );
};

export default BookingForm;
