import React from 'react';
import { Link } from 'react-router-dom';
import './About.css';

const reasons = [
  {
    icon: 'cars',
    title: 'Wide Range of Vehicles',
    description: 'Find a comfortable ride for your everyday plans, business travel or a special occasion.',
  },
  {
    icon: 'clock',
    title: 'Flexible Rental Plans',
    description: 'Choose hourly, daily or weekly rentals to fit the pace of your journey.',
  },
  {
    icon: 'price',
    title: 'Transparent Pricing',
    description: 'See clear rental rates up front, so you can plan your trip with confidence.',
  },
  {
    icon: 'booking',
    title: 'Easy Booking Process',
    description: 'Explore the fleet and send a rental request through a straightforward booking experience.',
  },
  {
    icon: 'verified',
    title: 'Verified Vehicle Collection',
    description: 'Browse a thoughtfully managed collection of vehicles, with useful details at a glance.',
  },
  {
    icon: 'support',
    title: 'Customer Support',
    description: 'Get assistance from our team when you need help planning or managing a rental.',
  },
];

const categories = [
  {
    title: 'Luxury Travel',
    description: 'Make every arrival feel exceptional.',
    image: 'photo-1503376780353-7e6692767b70',
  },
  {
    title: 'Wedding Rentals',
    description: 'Add a memorable ride to your celebration.',
    image: 'photo-1511919884226-fd3cad34687c',
  },
  {
    title: 'Corporate Travel',
    description: 'Travel comfortably between meetings.',
    image: 'photo-1492144534655-ae79c964c9d7',
  },
  {
    title: 'Weekend Getaways',
    description: 'Take the scenic route out of town.',
    image: 'photo-1504215680853-026ed2a45def',
  },
];

const FeatureIcon = ({ type }) => {
  const paths = {
    cars: <><path d="M3 13.5h18l-1.6-5a2 2 0 0 0-1.9-1.4H6.5a2 2 0 0 0-1.9 1.4L3 13.5Z" /><path d="M4 13.5v4h2v-1.4h12V17.5h2v-4" /><circle cx="7.5" cy="13.5" r="1" /><circle cx="16.5" cy="13.5" r="1" /></>,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.2 2" /></>,
    price: <><path d="M4 6.5h16M4 12h16M4 17.5h10" /><path d="M17 15.5v4m-2-2h4" /></>,
    booking: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3.5v3M16 3.5v3M4 9.5h16M8 13h3m-3 3h6" /></>,
    verified: <><path d="m12 3 7 3v5c0 4.5-2.8 7.7-7 10-4.2-2.3-7-5.5-7-10V6l7-3Z" /><path d="m9 11.5 2 2 4-4" /></>,
    support: <><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><path d="M4 12h3v6H6a2 2 0 0 1-2-2v-4Zm16 0h-3v6h1a2 2 0 0 0 2-2v-4ZM9 20h6" /></>,
  };

  return (
    <span className="about-feature-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {paths[type]}
      </svg>
    </span>
  );
};

const About = () => (
  <div className="about-page">
    <section className="about-hero">
      <div className="about-hero-shade" />
      <div className="about-hero-content">
        <span className="about-eyebrow"><span /> THE RENTIFY DIFFERENCE</span>
        <h1>Driving Your<br /><em>Journey, Your Way.</em></h1>
        <p>Every journey is personal. Rentify makes it easier to find the right car, the right rental plan and the freedom to go where life takes you.</p>
        <Link className="about-hero-link" to="/fleet">Discover the fleet <span aria-hidden="true">↗</span></Link>
      </div>
      <div className="about-hero-caption"><span>MADE FOR THE WAY YOU MOVE</span><span>RENTIFY · EST. FOR EVERY JOURNEY</span></div>
    </section>

    <section className="about-intro about-section" aria-labelledby="about-who-title">
      <div className="about-intro-copy">
        <span className="about-kicker">A BETTER WAY TO GET THERE</span>
        <h2 id="about-who-title">Who we are</h2>
        <p>Rentify is a modern car rental platform designed to make travelling easier, more comfortable and more flexible. We provide customers with access to a diverse collection of vehicles for personal, professional and special occasions.</p>
        <p>From a quick city trip to a longer escape, we bring vehicle choice, clear pricing and a simple booking experience together in one place.</p>
        <Link className="about-text-link" to="/fleet">Find your next ride <span aria-hidden="true">→</span></Link>
      </div>
      <div className="about-intro-visual">
        <img src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=85" alt="Premium car ready for a journey" loading="lazy" />
        <div className="about-image-note"><span className="about-note-mark">R</span><span>More than a ride.<br /><strong>Your journey, your way.</strong></span></div>
      </div>
    </section>

    <section className="about-purpose about-section" aria-label="Our mission and vision">
      <article className="about-purpose-card about-mission">
        <span className="about-purpose-number">01 / OUR MISSION</span>
        <h2>Make every rental feel effortless.</h2>
        <p>To make car rentals simple, affordable and accessible through a smooth booking experience.</p>
        <span className="about-purpose-line" />
      </article>
      <article className="about-purpose-card about-vision">
        <span className="about-purpose-number">02 / OUR VISION</span>
        <h2>A trusted companion for every road.</h2>
        <p>To become a trusted car rental platform offering convenience, flexibility and quality vehicles.</p>
        <span className="about-purpose-line" />
      </article>
    </section>

    <section className="about-reasons about-section" aria-labelledby="about-reasons-title">
      <div className="about-section-heading">
        <div><span className="about-kicker">BUILT AROUND YOU</span><h2 id="about-reasons-title">Why choose Rentify?</h2></div>
        <p>Thoughtful choices, straightforward rates and a rental experience designed to keep you moving.</p>
      </div>
      <div className="about-reasons-grid">
        {reasons.map((reason, index) => (
          <article className="about-reason-card" key={reason.title} style={{ '--about-delay': `${index * 65}ms` }}>
            <FeatureIcon type={reason.icon} />
            <h3>{reason.title}</h3>
            <p>{reason.description}</p>
            <span className="about-card-index">0{index + 1}</span>
          </article>
        ))}
      </div>
    </section>

    <section className="about-categories about-section" aria-labelledby="about-categories-title">
      <div className="about-section-heading">
        <div><span className="about-kicker">ONE FLEET, MANY REASONS</span><h2 id="about-categories-title">Where will you go?</h2></div>
        <p>Whatever brings you to the road, there’s a Rentify journey for it.</p>
      </div>
      <div className="about-category-grid">
        {categories.map((category, index) => (
          <Link className="about-category-card" to="/fleet" key={category.title} style={{ '--about-delay': `${index * 75}ms` }}>
            <img src={`https://images.unsplash.com/${category.image}?auto=format&fit=crop&w=900&q=80`} alt="" loading="lazy" />
            <span className="about-category-overlay" />
            <span className="about-category-content"><span>0{index + 1} / RENTIFY</span><strong>{category.title}</strong><small>{category.description}</small></span>
            <span className="about-category-arrow" aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
    </section>

    <section className="about-cta">
      <div className="about-cta-content">
        <span className="about-kicker">THE ROAD IS YOURS</span>
        <h2>Ready to Hit the Road?</h2>
        <p>Find a car that fits your plans and make your next journey a little more yours.</p>
        <Link className="about-cta-button" to="/fleet">Explore Our Fleet <span aria-hidden="true">→</span></Link>
      </div>
      <div className="about-cta-decoration" aria-hidden="true">R</div>
    </section>
  </div>
);

export default About;
