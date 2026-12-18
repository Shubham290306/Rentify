import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { deleteCar, getAdminCars, imageUrl } from '../services/api';

const AdminCollections = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [cars, setCars] = useState([]);
  const [filters, setFilters] = useState({ search: '', category: '', fuelType: '', transmission: '', availability: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage] = useState(() => location.state?.successMessage || '');

  const loadCars = () => getAdminCars().then(setCars).catch((requestError) => {
    setError(requestError.response?.data?.message || 'Could not load the car collection.');
  }).finally(() => setLoading(false));

  useEffect(() => { loadCars(); }, []);

  useEffect(() => {
    if (location.state?.successMessage) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [location.pathname, location.search, location.state, navigate]);

  const filteredCars = useMemo(() => cars.filter((car) => {
    const search = filters.search.trim().toLowerCase();
    return (!search || `${car.name} ${car.brand}`.toLowerCase().includes(search))
      && (!filters.category || car.category === filters.category)
      && (!filters.fuelType || car.fuelType === filters.fuelType)
      && (!filters.transmission || car.transmission === filters.transmission)
      && (!filters.availability || String(car.available) === filters.availability);
  }), [cars, filters]);

  const handleDelete = async (car) => {
    if (!window.confirm(`Delete ${car.name}? This action cannot be undone.`)) return;
    setError('');
    try {
      await deleteCar(car.id);
      setCars((current) => current.filter((item) => item.id !== car.id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not delete this car.');
    }
  };

  const setFilter = (event) => setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));

  return (
    <div className="rental-page">
      <div className="page-heading">
        <div><span className="section-kicker">FLEET MANAGEMENT</span><h1>All collections</h1>
          <p>{cars.length} {cars.length === 1 ? 'vehicle' : 'vehicles'} in your shared customer fleet.</p></div>
        <Link className="btn btn-primary" to="/admin/cars/new">＋ Add new car</Link>
      </div>
      <div className="filter-bar collection-filters">
        <input className="form-input search-input" name="search" value={filters.search} onChange={setFilter} placeholder="Search car or brand…" aria-label="Search cars" />
        {[
          ['category', 'All categories', ['SUV', 'Sedan', 'Sports', 'Luxury', 'Hatchback']],
          ['fuelType', 'All fuel types', ['Petrol', 'Diesel', 'Electric']],
          ['transmission', 'All transmissions', ['Automatic', 'Manual']],
        ].map(([name, label, options]) => <select className="form-input" name={name} value={filters[name]} onChange={setFilter} key={name} aria-label={label}>
          <option value="">{label}</option>{options.map((option) => <option key={option}>{option}</option>)}
        </select>)}
        <select className="form-input" name="availability" value={filters.availability} onChange={setFilter} aria-label="Availability">
          <option value="">All availability</option><option value="true">Available</option><option value="false">Unavailable</option>
        </select>
      </div>
      {successMessage && <div className="alert alert-success">{successMessage}</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? <div className="page-loading">Loading cars…</div> : filteredCars.length ? (
        <div className="table-scroll"><table className="data-table collection-table">
          <thead><tr><th>Vehicle</th><th>Category</th><th>Fuel</th><th>Transmission</th><th>Hourly</th><th>Daily</th><th>Weekly</th><th>Availability</th><th>Actions</th></tr></thead>
          <tbody>{filteredCars.map((car) => <tr key={car.id}>
            <td><div className="table-car"><img src={imageUrl(car.imageUrl) || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=140&q=70'} alt="" /><span><strong>{car.name}</strong><small>{car.brand}</small></span></div></td>
            <td>{car.category}</td><td>{car.fuelType}</td><td>{car.transmission}</td>
            <td>₹{car.hourlyRate}</td><td>₹{car.dailyRate}</td><td>₹{car.weeklyRate}</td>
            <td><span className={`availability ${car.available ? 'available' : 'unavailable'}`}>{car.available ? 'Available' : 'Unavailable'}</span></td>
            <td><div className="table-actions"><Link className="btn btn-outline btn-small" to={`/admin/cars/${car.id}/edit`}>Edit</Link>
              <button type="button" className="btn btn-outline btn-danger btn-small" onClick={() => handleDelete(car)}>Delete</button></div></td>
          </tr>)}</tbody>
        </table></div>
      ) : <div className="empty-panel"><h2>No cars found</h2><p>Try changing the filters or add a new vehicle.</p></div>}
    </div>
  );
};

export default AdminCollections;
