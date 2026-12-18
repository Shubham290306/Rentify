import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCars, imageUrl } from '../services/api';
import './Home.css';

const FALLBACK_HERO_IMAGE = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2200&q=90';
const RENTAL_TYPES = [
  { value: 'HOURLY', label: 'Hourly' },
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' }
];

const benefits = [
  {
    icon: 'verified',
    title: 'Verified Vehicle Collection',
    description: 'Explore a thoughtfully managed fleet with clear vehicle details and availability.',
  },
  {
    icon: 'clock',
    title: 'Flexible Rental Options',
    description: 'Choose hourly, daily or weekly plans that fit the pace of your journey.',
  },
  {
    icon: 'price',
    title: 'Transparent Pricing',
    description: 'Compare the rates provided for each car before you send a booking request.',
  },
  {
    icon: 'booking',
    title: 'Simple Booking Process',
    description: 'Choose your car, share your rental details and follow your request status online.',
  },
];

const steps = [
  { icon: 'search', title: 'Choose Your Car', description: 'Explore the fleet and find a car that fits your plans.' },
  { icon: 'calendar', title: 'Select Your Rental Plan', description: 'Pick hourly, daily or weekly pricing for your trip.' },
  { icon: 'booking', title: 'Submit Your Booking', description: 'Add your pickup details and send a rental request.' },
  { icon: 'verified', title: 'Get Approval and Enjoy Your Ride', description: 'Track your request and get ready for the road.' },
];

const categories = [
  { name: 'SUV', detail: 'Room for the road ahead', icon: 'suv' },
  { name: 'Sedan', detail: 'A refined everyday drive', icon: 'sedan' },
  { name: 'Sports', detail: 'Make every mile memorable', icon: 'sports' },
  { name: 'Luxury', detail: 'Arrive your way', icon: 'luxury' },
  { name: 'Hatchback', detail: 'Move easily around town', icon: 'hatchback' },
];

const iconPaths = {
  verified: <><path d="m12 3 7 3v5c0 4.5-2.8 7.7-7 10-4.2-2.3-7-5.5-7-10V6l7-3Z" /><path d="m9 11.5 2 2 4-4" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.2 2" /></>,
  price: <><path d="M4 6.5h16M4 12h16M4 17.5h10" /><path d="M17 15.5v4m-2-2h4" /></>,
  booking: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3.5v3M16 3.5v3M4 9.5h16M8 13h3m-3 3h6" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.2 4.2" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17M8 13h2m4 0h2m-8 4h2" /></>,
  suv: <><path d="M3 14.5h18l-1.6-5a2 2 0 0 0-1.9-1.4H6.5a2 2 0 0 0-1.9 1.4L3 14.5Z" /><path d="M4 14.5v3h2v-1.2h12v1.2h2v-3M7 11h10" /><circle cx="7.5" cy="14.5" r="1" /><circle cx="16.5" cy="14.5" r="1" /></>,
  sedan: <><path d="M3 14.5h18l-1.5-4.3a2 2 0 0 0-1.9-1.4H7a2 2 0 0 0-1.9 1.4L3 14.5Z" /><path d="M5 14.5v3h2v-1.2h10v1.2h2v-3M8 9l1.2-2h5.6L16 9" /><circle cx="7.5" cy="14.5" r="1" /><circle cx="16.5" cy="14.5" r="1" /></>,
  sports: <><path d="M2.5 14.5h19l-2.2-3.8a3 3 0 0 0-2.6-1.5h-5.2l-3.3-2H5.5l-1 3.6-2 1.3v2.4Z" /><path d="M4 14.5v2.5h2v-1h12v1h2v-2.5" /><circle cx="7" cy="14.5" r="1" /><circle cx="17" cy="14.5" r="1" /></>,
  luxury: <><path d="M12 3.5 14.4 9l6 .5-4.5 3.9 1.4 5.8-5.3-3.1-5.3 3.1 1.4-5.8-4.5-3.9 6-.5L12 3.5Z" /></>,
  hatchback: <><path d="M3 14.5h18l-1.5-4.7a2 2 0 0 0-1.9-1.4H7.3a2 2 0 0 0-1.9 1.4L3 14.5Z" /><path d="M4 14.5v3h2v-1.2h12v1.2h2v-3M14 8.5v4h5" /><circle cx="7.5" cy="14.5" r="1" /><circle cx="16.5" cy="14.5" r="1" /></>,
};

const HomeIcon = ({ type }) => (
  <svg className="home-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {iconPaths[type]}
  </svg>
);

const localDate = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

const getStartingRate = (car) => [
  { amount: Number(car.hourlyRate), unit: 'hour' },
  { amount: Number(car.dailyRate), unit: 'day' },
  { amount: Number(car.weeklyRate), unit: 'week' },
].filter((rate) => Number.isFinite(rate.amount) && rate.amount > 0)
  .sort((first, second) => first.amount - second.amount)[0];

const formatPrice = (amount) => Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 0 });

const Home = () => {
  const navigate = useNavigate();
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [pickupDate, setPickupDate] = useState(() => localDate());
  const [returnDate, setReturnDate] = useState(() => localDate(1));
  const [rentalType, setRentalType] = useState('DAILY');
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    let active = true;
    getCars()
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('The fleet response was not a car list.');
        if (active) setCars(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message || 'The fleet could not be loaded right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const availableCars = useMemo(() => cars.filter((car) => car.available), [cars]);
  const featuredCars = useMemo(() => availableCars.slice(0, 6), [availableCars]);
  const currentCar = availableCars[activeSlide] || null;

  useEffect(() => {
    setActiveSlide((current) => (current < availableCars.length ? current : 0));
  }, [availableCars.length]);

  useEffect(() => {
    if (availableCars.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % availableCars.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [availableCars.length]);

  const changeSlide = (direction) => {
    setActiveSlide((current) => (current + direction + availableCars.length) % availableCars.length);
  };

  const searchFleet = (event) => {
    event.preventDefault();
    if (!pickupDate || !returnDate) {
      setSearchError('Choose both a pickup date and a return date.');
      return;
    }
    if (returnDate < pickupDate) {
      setSearchError('The return date must be on or after the pickup date.');
      return;
    }
    setSearchError('');
    const params = new URLSearchParams({ pickupDate, returnDate, rentalType });
    navigate(`/fleet?${params.toString()}`);
  };

  return (
    <div className="home-page">
      <section className="home-hero" aria-label="Featured Rentify cars">
        <img
          key={currentCar?.id || 'fallback'}
          className="home-hero-image"
          src={currentCar ? imageUrl(currentCar.imageUrl) || FALLBACK_HERO_IMAGE : FALLBACK_HERO_IMAGE}
          alt={currentCar ? `${currentCar.brand} ${currentCar.name}` : 'Premium car ready for your next journey'}
          onError={(event) => {
            if (event.currentTarget.dataset.fallback !== 'true') {
              event.currentTarget.dataset.fallback = 'true';
              event.currentTarget.src = FALLBACK_HERO_IMAGE;
            }
          }}
        />
        <div className="home-hero-shade" />
        <div className="home-hero-content">
          <span className="home-eyebrow"><span /> {currentCar ? 'A CAR FOR EVERY KIND OF JOURNEY' : 'RENTIFY · YOUR NEXT JOURNEY STARTS HERE'}</span>
          {currentCar ? (
            <>
              <span className="home-hero-brand">{currentCar.brand}</span>
              <h1>{currentCar.name}</h1>
              <p>A {currentCar.category?.toLowerCase() || 'Rentify'} ride, ready to make your next journey yours.</p>
            </>
          ) : (
            <>
              <h1>{loading ? 'Find a car for every road.' : 'Your next journey starts here.'}</h1>
              <p>{loading
                ? 'We are bringing the latest Rentify vehicles together for you.'
                : 'Explore a more flexible way to travel, with rental options for the plans you have in mind.'}</p>
            </>
          )}
          <div className="home-hero-actions">
            <Link className="home-primary-link" to="/fleet">See Collection <span aria-hidden="true">↗</span></Link>
            {currentCar && <Link className="home-secondary-link" to={`/fleet/${currentCar.id}`}>View this car</Link>}
          </div>
        </div>
        <div className="home-hero-caption">
          <span>{currentCar ? `${currentCar.category || 'RENTIFY'} · AVAILABLE NOW` : 'FIND YOUR WAY WITH RENTIFY'}</span>
          {availableCars.length > 1 && <span>{String(activeSlide + 1).padStart(2, '0')} / {String(availableCars.length).padStart(2, '0')}</span>}
        </div>
        {availableCars.length > 1 && (
          <div className="home-carousel-controls" aria-label="Featured car carousel controls">
            <div className="home-carousel-dots">
              {availableCars.map((car, index) => (
                <button
                  type="button"
                  key={car.id}
                  className={index === activeSlide ? 'active' : ''}
                  aria-label={`Show ${car.brand} ${car.name}`}
                  aria-current={index === activeSlide ? 'true' : undefined}
                  onClick={() => setActiveSlide(index)}
                />
              ))}
            </div>
            <button type="button" className="home-carousel-arrow" onClick={() => changeSlide(-1)} aria-label="Previous car">←</button>
            <button type="button" className="home-carousel-arrow" onClick={() => changeSlide(1)} aria-label="Next car">→</button>
          </div>
        )}
      </section>

      {error && <div className="home-load-error" role="status">{error} You can still browse the fleet.</div>}

      <section className="home-search-section" aria-labelledby="home-search-title">
        <div className="home-search-intro">
          <span className="home-section-kicker">PLAN YOUR DRIVE</span>
          <h2 id="home-search-title">Where would you like to go?</h2>
          <p>Choose your dates and rental plan to find a car that fits.</p>
        </div>
        <form className="home-search-form" onSubmit={searchFleet}>
          <label className="home-search-field">
            <span>Pickup date</span>
            <input type="date" className="form-input" min={localDate()} value={pickupDate}
              onChange={(event) => {
                const nextPickup = event.target.value;
                setPickupDate(nextPickup);
                if (returnDate < nextPickup) setReturnDate(nextPickup);
                setSearchError('');
              }} required />
          </label>
          <label className="home-search-field">
            <span>Return date</span>
            <input type="date" className="form-input" min={pickupDate || localDate()} value={returnDate}
              onChange={(event) => { setReturnDate(event.target.value); setSearchError(''); }} required />
          </label>
          <label className="home-search-field">
            <span>Rental type</span>
            <select className="form-input" value={rentalType} onChange={(event) => setRentalType(event.target.value)}>
              {RENTAL_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
          </label>
          <button type="submit" className="btn btn-primary home-search-button">
            <HomeIcon type="search" /> Search Cars
          </button>
        </form>
        {searchError && <p className="home-search-error" role="alert">{searchError}</p>}
      </section>

      <section className="home-section home-featured-section" aria-labelledby="featured-title">
        <div className="home-section-heading">
          <div><span className="home-section-kicker">A DRIVE FOR EVERY PLAN</span><h2 id="featured-title">Featured cars</h2></div>
          <p>Explore available cars from the Rentify fleet and find the one that feels right.</p>
        </div>
        {loading ? (
          <div className="home-featured-grid" aria-label="Loading featured cars">
            {Array.from({ length: 3 }, (_, index) => <div className="home-car-skeleton" key={index}><span /><div><i /><i /></div></div>)}
          </div>
        ) : featuredCars.length ? (
          <div className="home-featured-grid">
            {featuredCars.map((car) => {
              const startingRate = getStartingRate(car);
              return (
                <article className="home-car-card" key={car.id}>
                  <Link className="home-car-image" to={`/fleet/${car.id}`} aria-label={`View ${car.brand} ${car.name}`}>
                    <img
                      src={imageUrl(car.imageUrl) || FALLBACK_HERO_IMAGE}
                      alt={`${car.brand} ${car.name}`}
                      loading="lazy"
                      onError={(event) => {
                        if (event.currentTarget.dataset.fallback !== 'true') {
                          event.currentTarget.dataset.fallback = 'true';
                          event.currentTarget.src = FALLBACK_HERO_IMAGE;
                        }
                      }}
                    />
                    <span>{car.category}</span>
                  </Link>
                  <div className="home-car-card-body">
                    <span className="home-car-brand">{car.brand}</span>
                    <h3>{car.name}</h3>
                    <div className="home-car-card-footer">
                      <p>{startingRate
                        ? <>From <strong>₹{formatPrice(startingRate.amount)}</strong> / {startingRate.unit}</>
                        : 'Rate unavailable'}</p>
                      <Link to={`/fleet/${car.id}`} aria-label={`View details for ${car.brand} ${car.name}`}>View details <span aria-hidden="true">→</span></Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="home-empty-featured">
            <p>{error ? 'Featured cars are unavailable while we reconnect to the fleet.' : 'New cars are being added to the fleet. Check back soon or explore the collection.'}</p>
            <Link className="home-text-link" to="/fleet">View all cars <span aria-hidden="true">→</span></Link>
          </div>
        )}
        <div className="home-featured-footer"><Link className="home-outline-link" to="/fleet">View All Cars <span aria-hidden="true">→</span></Link></div>
      </section>

      <section className="home-benefits-section" aria-labelledby="home-benefits-title">
        <div className="home-section home-benefits-inner">
          <div className="home-section-heading">
            <div><span className="home-section-kicker">THE RENTIFY DIFFERENCE</span><h2 id="home-benefits-title">A better way to get there</h2></div>
            <p>Everything you need to choose confidently and keep your journey moving.</p>
          </div>
          <div className="home-benefits-grid">
            {benefits.map((benefit, index) => (
              <article className="home-benefit-card" key={benefit.title}>
                <span className="home-icon-wrap"><HomeIcon type={benefit.icon} /></span>
                <span className="home-card-number">0{index + 1}</span>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-steps-section" aria-labelledby="home-steps-title">
        <div className="home-section-heading">
          <div><span className="home-section-kicker">FOUR SIMPLE STEPS</span><h2 id="home-steps-title">How it works</h2></div>
          <p>From finding a car to receiving your approval, it is easy to know what comes next.</p>
        </div>
        <div className="home-steps-grid">
          {steps.map((step, index) => (
            <article className="home-step-card" key={step.title}>
              <span className="home-step-number">0{index + 1}</span>
              <span className="home-icon-wrap"><HomeIcon type={step.icon} /></span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section home-categories-section" aria-labelledby="home-categories-title">
        <div className="home-section-heading">
          <div><span className="home-section-kicker">FIND YOUR KIND OF DRIVE</span><h2 id="home-categories-title">Explore by category</h2></div>
          <p>Choose the kind of car you have in mind and explore matching vehicles.</p>
        </div>
        <div className="home-category-grid">
          {categories.map((category, index) => (
            <Link className={`home-category-card home-category-${category.name.toLowerCase()}`} to={`/fleet?category=${encodeURIComponent(category.name)}`} key={category.name}>
              <span className="home-category-number">0{index + 1}</span>
              <HomeIcon type={category.icon} />
              <strong>{category.name}</strong>
              <small>{category.detail}</small>
              <span className="home-category-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-cta-section">
        <div>
          <span className="home-section-kicker">MAKE IT A RENTIFY JOURNEY</span>
          <h2>Your Next Journey Starts Here.</h2>
          <p>Find your car, choose your plan and get ready to take the road your way.</p>
        </div>
        <Link className="home-primary-link" to="/fleet">Explore Cars <span aria-hidden="true">↗</span></Link>
      </section>
    </div>
  );
};

export default Home;
