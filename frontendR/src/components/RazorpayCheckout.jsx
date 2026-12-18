import React, { useEffect, useRef, useState } from 'react';
import { markRazorpayPaymentFailed, verifyRazorpayPayment } from '../services/api';
import './RazorpayCheckout.css';

let checkoutScriptPromise;

const loadCheckoutScript = () => {
  if (window.Razorpay) return Promise.resolve();
  if (!checkoutScriptPromise) {
    checkoutScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        checkoutScriptPromise = null;
        reject(new Error('Could not load Razorpay Checkout. Check your internet connection and try again.'));
      };
      document.body.appendChild(script);
    });
  }
  return checkoutScriptPromise;
};

const RazorpayCheckout = ({ order, onClose, onPaymentComplete }) => {
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const callbacks = useRef({ onClose, onPaymentComplete });

  useEffect(() => {
    callbacks.current = { onClose, onPaymentComplete };
  }, [onClose, onPaymentComplete]);

  useEffect(() => {
    let active = true;
    let handlingFailure = false;
    let handlingSuccess = false;
    let checkout;

    const openCheckout = async () => {
      try {
        await loadCheckoutScript();
        if (!active) return;

        checkout = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'Rentify',
          description: `Car rental booking #${order.bookingId}`,
          order_id: order.orderId,
          theme: { color: '#2563eb' },
          handler: async (paymentDetails) => {
            handlingSuccess = true;
            setProcessing(true);
            setError('');
            try {
              const verifiedPayment = await verifyRazorpayPayment(order.bookingId, {
                razorpayOrderId: paymentDetails.razorpay_order_id,
                razorpayPaymentId: paymentDetails.razorpay_payment_id,
                razorpaySignature: paymentDetails.razorpay_signature
              });
              if (active) callbacks.current.onPaymentComplete(verifiedPayment);
            } catch (requestError) {
              if (active) {
                setError(requestError.response?.data?.message
                  || 'Payment was submitted, but server verification failed. Please contact support.');
              }
            } finally {
              handlingSuccess = false;
              if (active) setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => {
              if (active && !handlingFailure && !handlingSuccess) callbacks.current.onClose();
            }
          }
        });

        checkout.on('payment.failed', async (failure) => {
          handlingFailure = true;
          setProcessing(true);
          try {
            const failedPayment = await markRazorpayPaymentFailed(
              order.bookingId,
              order.orderId,
              failure.error?.metadata?.payment_id || null
            );
            if (active) callbacks.current.onPaymentComplete(failedPayment);
          } catch (requestError) {
            if (active) {
              setError(requestError.response?.data?.message
                || 'The payment failed and its status could not be saved. Check your booking history.');
            }
          } finally {
            if (active) setProcessing(false);
          }
        });

        checkout.open();
      } catch (loadError) {
        if (active) setError(loadError.message || 'Could not open Razorpay Checkout.');
      }
    };

    openCheckout();
    return () => {
      active = false;
      if (checkout) checkout.close();
    };
  }, [order.bookingId, order.amount, order.currency, order.keyId, order.orderId]);

  return (
    <div className="razorpay-launch-backdrop" role="presentation">
      <section className="razorpay-launch panel" role="dialog" aria-modal="true" aria-labelledby="razorpay-launch-title">
        <h2 id="razorpay-launch-title">Razorpay Test Checkout</h2>
        <p>Booking #{order.bookingId} · {order.currency} {(order.amount / 100).toFixed(2)}</p>
        <p>Use Razorpay Test Mode payment details. No real money is charged.</p>
        {processing ? (
          <div className="page-loading" role="status">Verifying payment securely…</div>
        ) : error ? (
          <>
            <div className="alert alert-error" role="alert">{error}</div>
            <button type="button" className="btn btn-outline" onClick={onClose}>Close</button>
          </>
        ) : (
          <p role="status">Opening Razorpay’s secure test checkout…</p>
        )}
      </section>
    </div>
  );
};

export default RazorpayCheckout;
