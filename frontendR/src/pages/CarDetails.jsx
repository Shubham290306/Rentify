import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { addToWishlist, getCar, getWishlist, imageUrl, removeFromWishlist } from '../services/api';

const CarDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [car, setCar] = useState(null);
  const [error, setError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    getCar(id).then(setCar).catch((requestError) => setError(requestError.response?.data?.message || 'Could not load car details.'));
  }, [id]);

  useEffect(() => {
    let active = true;
    if (user?.role !== 'USER') return () => { active = false; };
    getWishlist().then((items) => {
      if (active) setIsSaved(items.some((item) => Number(item.id) === Number(id)));
    }).catch((requestError) => {
      if (active) setBookingError(requestError.response?.data?.message || 'Could not load your wishlist.');
    });
    return () => { active = false; };
  }, [id, user?.id, user?.role]);

  if (error) return <div className="rental-page"><div className="alert alert-error">{error}</div></div>;
  if (!car) return <div className="page-loading">Loading car details…</div>;
  const isAdmin = user?.role === 'ADMIN';

  const startBooking = () => {
    if (user) {
      navigate(`/cars/${car.id}/book`);
      return;
    }
    try {
      window.sessionStorage.setItem('rentify_pending_car_id', String(car.id));
      navigate('/login');
    } catch {
      setBookingError('Your browser could not save this car for sign-in. Please enable session storage and try again.');
    }
  };

  const toggleWishlist = async () => {
    if (user?.role !== 'USER') {
      navigate('/login');
      return;
    }
    try {
      if (isSaved) {
        await removeFromWishlist(car.id);
        setIsSaved(false);
      } else {
        await addToWishlist(car.id);
        setIsSaved(true);
      }
    } catch (requestError) {
      setBookingError(requestError.response?.data?.message || 'Could not update your wishlist.');
    }
  };

  return (
    <div className="rental-page car-details-page">
      <Link to="/fleet" className="back-link">← Back to fleet</Link>
      <div className="details-layout">
        <div className="details-image"><img src={imageUrl(car.imageUrl) || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=85'} alt={`${car.brand} ${car.name}`} /></div>
        <section className="details-panel">
          <span className="section-kicker">{car.brand} · {car.category}</span>
          <h1>{car.name}</h1>
          <div className="detail-status"><span className={`availability ${car.available ? 'available' : 'unavailable'}`}>{car.available ? 'Available for rental' : 'Currently unavailable'}</span></div>
          <div className="car-specs detail-specs"><span>{car.fuelType}</span><span>{car.transmission}</span></div>
          <p className="car-description">{car.description || 'A well-maintained Rentify vehicle, ready for your next journey.'}</p>
          <div className="detail-rates">
            <div><span>Hourly</span><strong>₹{car.hourlyRate}</strong></div><div><span>Daily</span><strong>₹{car.dailyRate}</strong></div><div><span>Weekly</span><strong>₹{car.weeklyRate}</strong></div>
          </div>
          {bookingError && <div className="alert alert-error" role="alert">{bookingError}</div>}
          {user?.role === 'USER' && <button className="btn btn-outline details-book" onClick={toggleWishlist}>{isSaved ? '♥ Saved to wishlist' : '♡ Save to wishlist'}</button>}
          {!isAdmin && car.available && <button className="btn btn-primary details-book" onClick={startBooking}>Book this car</button>}
          {isAdmin && <Link className="btn btn-primary details-book" to={`/admin/cars/${car.id}/edit`}>Edit vehicle</Link>}
          {!car.available && !isAdmin && <button className="btn btn-primary details-book" disabled>Currently unavailable</button>}
        </section>
      </div>
    </div>
  );
};

export default CarDetails;
