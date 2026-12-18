import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  addToWishlist, deleteCar, getAvailableCarIds, getCars, getWishlist, imageUrl, removeFromWishlist
} from '../services/api';

const CATEGORIES = ['SUV', 'Sedan', 'Sports', 'Luxury', 'Hatchback'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'Electric', 'Hybrid'];
const TRANSMISSIONS = ['Automatic', 'Manual'];
const SUGGESTED_BRANDS = [
  'Audi', 'BMW', 'Hyundai', 'Mahindra', 'Mercedes-Benz', 'Porsche', 'Tata', 'Toyota', 'Volkswagen'
];
const RENTAL_OPTIONS = {
  HOURLY: { field: 'hourlyRate', label: 'HOURLY', unit: '/hour' },
  DAILY: { field: 'dailyRate', label: 'DAILY', unit: '/day' },
  WEEKLY: { field: 'weeklyRate', label: 'WEEKLY', unit: '/week' }
};
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=80';
const PENDING_CAR_KEY = 'rentify_pending_car_id';

const priceText = (value) => Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const getLocalToday = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const rentalCountForDates = (pickupDate, returnDate, rentalType) => {
  if (!isValidDate(pickupDate) || !isValidDate(returnDate) || returnDate < pickupDate) return 1;
  const pickup = Date.parse(`${pickupDate}T00:00:00.000Z`);
  const returning = Date.parse(`${returnDate}T00:00:00.000Z`);
  const days = Math.round((returning - pickup) / 86400000);
  if (rentalType === 'HOURLY') return Math.max(1, days * 24);
  if (rentalType === 'WEEKLY') return Math.max(1, Math.ceil(days / 7));
  return Math.max(1, days);
};

const parseFleetSearch = (query) => {
  const params = new URLSearchParams(query);
  const requestedType = (params.get('rentalType') || params.get('rentalDuration') || 'DAILY').toUpperCase();
  const rentalType = Object.prototype.hasOwnProperty.call(RENTAL_OPTIONS, requestedType) ? requestedType : 'DAILY';
  const pickupDate = isValidDate(params.get('pickupDate') || '') ? params.get('pickupDate') : '';
  const returnDate = isValidDate(params.get('returnDate') || '') ? params.get('returnDate') : '';
  const requestedCategory = params.get('category') || '';
  const category = CATEGORIES.find((value) => value.toLowerCase() === requestedCategory.toLowerCase()) || '';
  return {
    rentalType,
    pickupDate,
    returnDate,
    category,
    search: params.get('search') || ''
  };
};

const FilterOptions = ({ title, options, selected, onToggle }) => (
  <fieldset className="market-filter-group">
    <legend>{title}</legend>
    <div className="market-check-list">
      {options.map((option) => (
        <label className="market-check" key={option}>
          <input type="checkbox" checked={selected.includes(option)} onChange={() => onToggle(option)} />
          <span>{option}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

const Fleet = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.toString();
  const initialSearch = useMemo(() => parseFleetSearch(searchQuery), [searchQuery]);
  const isAdmin = user?.role === 'ADMIN';
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rentalType, setRentalType] = useState(initialSearch.rentalType);
  const [search, setSearch] = useState(initialSearch.search);
  const [selectedCategories, setSelectedCategories] = useState(initialSearch.category ? [initialSearch.category] : []);
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [selectedFuelTypes, setSelectedFuelTypes] = useState([]);
  const [selectedTransmissions, setSelectedTransmissions] = useState([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('recommended');
  const [pickupDate, setPickupDate] = useState(initialSearch.pickupDate);
  const [returnDate, setReturnDate] = useState(initialSearch.returnDate);
  const [availableCarIds, setAvailableCarIds] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loginPromptCar, setLoginPromptCar] = useState(null);
  const [wishlistIds, setWishlistIds] = useState([]);

  const durationCount = rentalCountForDates(pickupDate, returnDate, rentalType);

  useEffect(() => {
    const nextSearch = parseFleetSearch(searchQuery);
    setRentalType(nextSearch.rentalType);
    setSearch(nextSearch.search);
    setSelectedCategories(nextSearch.category ? [nextSearch.category] : []);
    setSelectedBrands([]);
    setSelectedFuelTypes([]);
    setSelectedTransmissions([]);
    setMinPrice('');
    setMaxPrice('');
    setSortBy('recommended');
    setPickupDate(nextSearch.pickupDate);
    setReturnDate(nextSearch.returnDate);
    setAvailableOnly(false);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    getCars()
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('The fleet response was not a car list.');
        if (active) setCars(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message || 'Could not load the fleet. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (user?.role !== 'USER') {
      setWishlistIds([]);
      return () => { active = false; };
    }
    getWishlist().then((items) => {
      if (active) setWishlistIds(items.map((car) => Number(car.id)));
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || 'Could not load your saved cars.');
    });
    return () => { active = false; };
  }, [user?.id, user?.role]);

  useEffect(() => {
    let active = true;
    const count = durationCount;
    if (pickupDate && returnDate && returnDate < pickupDate) {
      setAvailableCarIds([]);
      setAvailabilityError('Return date must be on or after pickup date.');
      setAvailabilityLoading(false);
      return () => { active = false; };
    }
    if (!pickupDate) {
      setAvailableCarIds(null);
      setAvailabilityError('');
      setAvailabilityLoading(false);
      return () => { active = false; };
    }
    if (!Number.isInteger(count) || count < 1 || count > 90) {
      setAvailableCarIds([]);
      setAvailabilityError('Choose a rental duration between 1 and 90 periods to check availability.');
      setAvailabilityLoading(false);
      return () => { active = false; };
    }

    setAvailableCarIds(null);
    setAvailabilityError('');
    setAvailabilityLoading(true);
    getAvailableCarIds(pickupDate, rentalType, count)
      .then((ids) => {
        if (!Array.isArray(ids)) throw new Error('The availability response was not a car list.');
        if (active) setAvailableCarIds(ids.map(Number));
      })
      .catch((requestError) => {
        if (active) {
          setAvailableCarIds([]);
          setAvailabilityError(requestError.response?.data?.message || requestError.message || 'Could not check availability for these dates.');
        }
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });
    return () => { active = false; };
  }, [pickupDate, returnDate, rentalType, durationCount]);

  const rentalOption = RENTAL_OPTIONS[rentalType];
  const brands = useMemo(() => [...new Set([
    ...SUGGESTED_BRANDS,
    ...cars.map((car) => car.brand).filter(Boolean)
  ])].sort((a, b) => a.localeCompare(b)), [cars]);

  const getAvailability = (car) => {
    if (!car.available) return false;
    if (!pickupDate) return true;
    return availableCarIds?.includes(Number(car.id)) === true;
  };

  const availableCount = useMemo(
    () => cars.filter(getAvailability).length,
    [cars, pickupDate, availableCarIds]
  );

  const visibleCars = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = cars.filter((car) => {
      const carPrice = Number(car[rentalOption.field] || 0);
      const matchesSearch = !query || `${car.name || ''} ${car.brand || ''}`.toLowerCase().includes(query);
      return matchesSearch
        && (!selectedCategories.length || selectedCategories.includes(car.category))
        && (!selectedBrands.length || selectedBrands.includes(car.brand))
        && (!selectedFuelTypes.length || selectedFuelTypes.includes(car.fuelType))
        && (!selectedTransmissions.length || selectedTransmissions.includes(car.transmission))
        && (!availableOnly || getAvailability(car))
        && (minPrice === '' || carPrice >= Number(minPrice))
        && (maxPrice === '' || carPrice <= Number(maxPrice));
    });

    return filtered.sort((first, second) => {
      const firstPrice = Number(first[rentalOption.field] || 0);
      const secondPrice = Number(second[rentalOption.field] || 0);
      if (sortBy === 'price-low') return firstPrice - secondPrice;
      if (sortBy === 'price-high') return secondPrice - firstPrice;
      if (sortBy === 'recent') return new Date(second.createdAt || 0) - new Date(first.createdAt || 0);
      return Number(getAvailability(second)) - Number(getAvailability(first))
        || new Date(second.createdAt || 0) - new Date(first.createdAt || 0);
    });
  }, [
    cars, search, rentalOption, selectedCategories, selectedBrands, selectedFuelTypes,
    selectedTransmissions, availableOnly, pickupDate, availableCarIds, minPrice, maxPrice, sortBy
  ]);

  const toggleOption = (setter, option) => {
    setter((current) => current.includes(option)
      ? current.filter((value) => value !== option)
      : [...current, option]);
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategories([]);
    setSelectedBrands([]);
    setSelectedFuelTypes([]);
    setSelectedTransmissions([]);
    setMinPrice('');
    setMaxPrice('');
    setSortBy('recommended');
    setPickupDate('');
    setReturnDate('');
    setAvailableOnly(false);
    setRentalType('DAILY');
    if (searchQuery) setSearchParams({}, { replace: true });
  };

  const startBooking = (car) => {
    if (!user) {
      try {
        window.sessionStorage.setItem(PENDING_CAR_KEY, String(car.id));
      } catch {
        setError('Your browser could not save this car for sign-in. Please enable session storage and try again.');
        return;
      }
      setLoginPromptCar(car);
      return;
    }
    navigate(`/cars/${car.id}/book`);
  };

  const toggleWishlist = async (car) => {
    if (user?.role !== 'USER') {
      navigate('/login');
      return;
    }
    const saved = wishlistIds.includes(Number(car.id));
    try {
      if (saved) {
        await removeFromWishlist(car.id);
        setWishlistIds((current) => current.filter((id) => id !== Number(car.id)));
      } else {
        await addToWishlist(car.id);
        setWishlistIds((current) => [...current, Number(car.id)]);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update your wishlist.');
    }
  };

  const removeCar = async (car) => {
    if (!window.confirm(`Delete ${car.name}? This action cannot be undone.`)) return;
    try {
      await deleteCar(car.id);
      setCars((current) => current.filter((item) => item.id !== car.id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not delete this car.');
    }
  };

  return (
    <div className="rental-page fleet-marketplace">
      <header className={`market-hero ${isAdmin ? 'market-hero-admin' : ''}`}>
        <div className="market-hero-copy">
          <span className="section-kicker">RENTIFY · CURATED FOR THE ROAD</span>
          <h1>Explore Our Fleet</h1>
          <p>Find the perfect car for every journey.</p>
        </div>
        <div className="market-hero-count" aria-live="polite">
          <strong>{pickupDate && availabilityLoading ? '…' : availableCount}</strong>
          <span>{pickupDate ? 'available for your dates' : 'cars available'}</span>
        </div>
        {isAdmin && <Link className="btn btn-primary market-add-car" to="/admin/cars/new">＋ Add new car</Link>}
      </header>

      <section className="market-controls" aria-label="Fleet search and rental options">
        <div className="market-search-wrap">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            className="form-input market-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by car name or brand"
            aria-label="Search by car name or brand"
          />
        </div>
        <div className="market-rental-types" role="group" aria-label="Rental pricing period">
          {Object.entries(RENTAL_OPTIONS).map(([value, option]) => (
            <button
              type="button"
              key={value}
              className={rentalType === value ? 'active' : ''}
              aria-pressed={rentalType === value}
              onClick={() => {
                setRentalType(value);
                setMinPrice('');
                setMaxPrice('');
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {availabilityError && <div className="alert alert-error" role="alert">{availabilityError}</div>}

      <div className="market-toolbar">
        <p>{loading ? 'Loading cars…' : `Showing ${visibleCars.length} of ${cars.length} cars`}</p>
        <div className="market-toolbar-actions">
          <button type="button" className="market-mobile-filter-toggle" onClick={() => setFiltersOpen((open) => !open)}>
            {filtersOpen ? 'Hide filters' : 'Filters'}
          </button>
          <label className="market-sort">
            <span>Sort by</span>
            <select className="form-input" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="recommended">Recommended</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="recent">Recently Added</option>
            </select>
          </label>
        </div>
      </div>

      <div className={`market-layout ${filtersOpen ? 'filters-open' : ''}`}>
        <aside className="market-filter-panel" aria-label="Filter cars">
          <div className="market-filter-heading">
            <h2>Filters</h2>
            <button type="button" onClick={clearFilters}>Clear all</button>
          </div>
          <div className="market-date-fields">
            <label className="market-field">
              <span>Pickup date</span>
              <input
                type="date"
                className="form-input"
                min={getLocalToday()}
                value={pickupDate}
                onChange={(event) => setPickupDate(event.target.value)}
              />
            </label>
            <label className="market-field">
              <span>Return date</span>
              <input
                type="date"
                className="form-input"
                min={pickupDate || getLocalToday()}
                value={returnDate}
                onChange={(event) => setReturnDate(event.target.value)}
              />
            </label>
          </div>
          <label className="market-check market-availability-toggle">
            <input type="checkbox" checked={availableOnly} onChange={(event) => setAvailableOnly(event.target.checked)} />
            <span>Show only available</span>
          </label>
          <FilterOptions title="Category" options={CATEGORIES} selected={selectedCategories}
            onToggle={(value) => toggleOption(setSelectedCategories, value)} />
          <FilterOptions title="Brand" options={brands} selected={selectedBrands}
            onToggle={(value) => toggleOption(setSelectedBrands, value)} />
          <FilterOptions title="Fuel type" options={FUEL_TYPES} selected={selectedFuelTypes}
            onToggle={(value) => toggleOption(setSelectedFuelTypes, value)} />
          <FilterOptions title="Transmission" options={TRANSMISSIONS} selected={selectedTransmissions}
            onToggle={(value) => toggleOption(setSelectedTransmissions, value)} />
          <fieldset className="market-filter-group">
            <legend>Price per {rentalOption.unit.slice(1)}</legend>
            <div className="market-price-fields">
              <label>
                <span>Min ₹</span>
                <input type="number" className="form-input" min="0" value={minPrice}
                  onChange={(event) => setMinPrice(event.target.value)} placeholder="Any" />
              </label>
              <label>
                <span>Max ₹</span>
                <input type="number" className="form-input" min="0" value={maxPrice}
                  onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any" />
              </label>
            </div>
          </fieldset>
        </aside>

        <section className="market-results" aria-label="Available cars">
          {loading || availabilityLoading ? (
            <div className="market-grid" aria-label="Loading cars">
              {Array.from({ length: 6 }, (_, index) => <div className="market-skeleton" key={index}>
                <div className="market-skeleton-image" />
                <div className="market-skeleton-lines"><span /><span /><span /></div>
              </div>)}
            </div>
          ) : visibleCars.length ? (
            <div className="market-grid">
              {visibleCars.map((car) => {
                const isAvailable = getAvailability(car);
                return (
                  <article className="market-car-card" key={car.id}>
                    <Link className="market-car-image" to={`/fleet/${car.id}`} aria-label={`View ${car.brand} ${car.name}`}>
                      <img
                        src={imageUrl(car.imageUrl) || FALLBACK_IMAGE}
                        alt={`${car.brand} ${car.name}`}
                        onError={(event) => {
                          if (event.currentTarget.dataset.fallback !== 'true') {
                            event.currentTarget.dataset.fallback = 'true';
                            event.currentTarget.src = FALLBACK_IMAGE;
                          }
                        }}
                      />
                      <span className={`availability ${isAvailable ? 'available' : 'unavailable'}`}>
                        {isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                      <span className="market-category-tag">{car.category}</span>
                    </Link>
                    <div className="market-car-content">
                      <div className="market-car-title">
                        <div><span className="fleet-brand">{car.brand}</span><h2>{car.name}</h2></div>
                        <span className="market-fuel">{car.fuelType}</span>
                      </div>
                      <div className="market-car-specs">
                        <span>{car.transmission}</span>
                        <span>{car.category}</span>
                      </div>
                      <div className="market-price">
                        <div><strong>₹{priceText(car[rentalOption.field])}</strong><span>{rentalOption.unit}</span></div>
                        <small>{rentalOption.label.toLowerCase()} rental</small>
                      </div>
                      <div className={`market-card-actions ${isAdmin ? 'admin-actions' : ''}`}>
                        <Link to={`/fleet/${car.id}`} className="btn btn-outline">View details</Link>
                        {isAdmin ? <>
                          <Link to={`/admin/cars/${car.id}/edit`} className="btn btn-primary">Edit</Link>
                          <button type="button" className="btn btn-outline btn-danger" onClick={() => removeCar(car)}>Delete</button>
                        </> : (
                          <>
                            {user?.role === 'USER' && <button type="button" className="btn btn-outline wishlist-toggle" onClick={() => toggleWishlist(car)}>
                              {wishlistIds.includes(Number(car.id)) ? '♥ Saved' : '♡ Save'}
                            </button>}
                            <button type="button" className="btn btn-primary" onClick={() => startBooking(car)} disabled={!isAvailable}>
                              {isAvailable ? 'Book It' : 'Unavailable'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-panel market-empty">
              <span aria-hidden="true">⌕</span>
              <h2>No cars match those filters</h2>
              <p>Try changing your search or clearing a few filters to see more of the fleet.</p>
              <button type="button" className="btn btn-primary" onClick={clearFilters}>Clear all filters</button>
            </div>
          )}
        </section>
      </div>

      {loginPromptCar && (
        <div className="market-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setLoginPromptCar(null);
        }}>
          <section className="market-login-modal" role="dialog" aria-modal="true" aria-labelledby="market-login-title">
            <button type="button" className="market-modal-close" onClick={() => setLoginPromptCar(null)} aria-label="Close">×</button>
            <span className="section-kicker">ONE MORE STEP</span>
            <h2 id="market-login-title">Sign in to book this car</h2>
            <p>Your selection, <strong>{loginPromptCar.brand} {loginPromptCar.name}</strong>, will be ready when you return.</p>
            <div className="market-modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => navigate('/login')}>Login</button>
              <button type="button" className="btn btn-outline" onClick={() => navigate('/register')}>Create account</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Fleet;
