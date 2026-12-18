import React from 'react';
import './Placeholder.css';

const Contact = () => {
  return (
    <div className="page-container">
      <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
        <section className="placeholder-card">
          <span className="section-kicker">GET IN TOUCH</span>
          <h1 className="placeholder-title">Contact Us</h1>
          <div className="placeholder-text">This is Contact Page</div>
          <p className="placeholder-subtext">
            Have questions about car rentals, enterprise fleet leases, or account settings? Reach out to our 24/7 Mumbai support team.
          </p>
        </section>
      </div>
    </div>
  );
};

export default Contact;
