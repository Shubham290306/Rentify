import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  const location = useLocation();

  const handleContactClick = (event) => {
    if (location.pathname === '/') {
      event.preventDefault();
      document.getElementById('contact-footer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand Info */}
          <div className="footer-brand">
            <div className="brand-logo">
              <svg className="brand-icon" viewBox="0 0 24 24">
                <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.22.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z" />
              </svg>
              <span>Rentify</span>
            </div>
            <p className="footer-desc">
              Rentify is your premier car rental partner, providing exceptional vehicles, flexible booking schedules, and 24/7 transparent customer assistance for business trips and leisure adventures.
            </p>
          </div>

          {/* Quick Links */}
          <div className="footer-col">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/fleet">Fleet</Link></li>
              <li><Link to="/#contact-footer" onClick={handleContactClick}>Contact</Link></li>
            </ul>
          </div>

          {/* Contact Details */}
          <section className="footer-col footer-contact" id="contact-footer" aria-labelledby="footer-contact-title">
            <h4 className="footer-heading" id="footer-contact-title">Contact Us</h4>
            <ul className="footer-contact-list">
              <li className="footer-contact-item">
                <span className="contact-icon" aria-hidden="true">01</span>
                <span>BKC Commercial Hub, Bandra Kurla Complex, Mumbai, Maharashtra 400051</span>
              </li>
              <li className="footer-contact-item">
                <span className="contact-icon" aria-hidden="true">02</span>
                <span><a href="tel:+919876543210">+91 98765 43210</a> / <a href="tel:+912226543210">+91 22 2654 3210</a></span>
              </li>
              <li className="footer-contact-item">
                <span className="contact-icon" aria-hidden="true">03</span>
                <a href="mailto:support@rentify.com">support@rentify.com</a>
              </li>
              <li className="footer-contact-item">
                <span className="contact-icon" aria-hidden="true">04</span>
                <span>24/7 Emergency Roadside Assistance</span>
              </li>
            </ul>
            <div className="footer-socials" aria-label="Social media">
              <span aria-label="Instagram" title="Instagram">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle className="social-dot" cx="17.7" cy="6.8" r="0.8" /></svg>
              </span>
              <span aria-label="Facebook" title="Facebook">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 20v-7h2.5l.4-3H14V8.1c0-.9.3-1.5 1.5-1.5H17V4a17 17 0 0 0-2.2-.1c-2.2 0-3.8 1.3-3.8 3.9V10H8.5v3H11v7Z" /></svg>
              </span>
              <span aria-label="LinkedIn" title="LinkedIn">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9v10M5 5.2v.1M10 19v-6a3 3 0 0 1 6 0v6M10 10v9M4 5.2h2" /><circle cx="5" cy="5.2" r="1" /></svg>
              </span>
            </div>
          </section>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Rentify Technologies Pvt. Ltd. All rights reserved.</p>
          <p>Designed with precision for seamless car rentals.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
