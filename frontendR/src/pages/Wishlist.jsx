import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getWishlist, imageUrl, removeFromWishlist } from '../services/api';
import './CustomerAccount.css';

const Wishlist = () => {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    getWishlist()
      .then(setCars)
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load your wishlist.'))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (carId) => {
    setRemovingId(carId);
    setError('');
    try {
      await removeFromWishlist(carId);
      setCars((current) => current.filter((car) => car.id !== carId));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove this car.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="rental-page customer-account-page">
      <div className="page-heading"><div><span className="section-kicker">SAVED FOR LATER</span><h1>My wishlist</h1><p>Your favorite cars, all in one place.</p></div></div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? <div className="page-loading">Loading your wishlist…</div> : cars.length ? (
        <div className="wishlist-grid">
          {cars.map((car) => (
            <article className="panel wishlist-card" key={car.id}>
              <img src={imageUrl(car.imageUrl) || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=700&q=80'} alt={`${car.brand} ${car.name}`} />
              <div className="wishlist-card-body">
                <span className="fleet-brand">{car.brand} · {car.category}</span>
                <h2>{car.name}</h2>
                <p>{car.fuelType} · {car.transmission}</p>
                <strong>From ₹{Number(car.dailyRate || 0).toLocaleString('en-IN')} / day</strong>
                <div className="wishlist-actions">
                  <Link className="btn btn-primary" to={`/fleet/${car.id}`}>View details</Link>
                  <button className="btn btn-outline" type="button" onClick={() => remove(car.id)} disabled={removingId === car.id}>
                    {removingId === car.id ? 'Removing…' : 'Remove'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="empty-panel"><h2>Your wishlist is empty</h2><p>Save cars from the fleet to find them quickly later.</p><Link className="btn btn-primary" to="/fleet">Explore the fleet</Link></div>}
    </div>
  );
};

export default Wishlist;
