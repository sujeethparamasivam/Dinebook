import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Building2, Check, CreditCard, ShieldCheck, Smartphone } from 'lucide-react';
import api from './api';
import './Payment.css';

const paymentMethods = [
  { id: 'upi', label: 'UPI', description: 'Google Pay, PhonePe, BHIM', Icon: Smartphone },
  { id: 'card', label: 'Credit or debit card', description: 'Visa, Mastercard, RuPay', Icon: CreditCard },
  { id: 'bank', label: 'Net banking', description: 'All major banks', Icon: Building2 }
];

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [restaurant, setRestaurant] = useState(null);
  const [method, setMethod] = useState('upi');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/bookings/mine')
      .then(response => {
        const currentBooking = response.data.find(item => item._id === id);
        if (!currentBooking) {
          setError('Booking not found.');
          return;
        }
        if (currentBooking.paymentStatus === 'paid') {
          navigate(`/confirmation/${id}`, { replace: true });
          return;
        }
        setBooking(currentBooking);
        setRestaurant(currentBooking.restaurant);
      })
      .catch(() => navigate('/login'));
  }, [id, navigate]);

  async function pay() {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(`/bookings/${id}/pay-demo`);
      navigate(`/confirmation/${id}`, {
        state: { transactionId: data.transactionId }
      });
    } catch (paymentError) {
      setError(paymentError.response?.data?.message || 'Payment could not be completed. Please try again.');
      setBusy(false);
    }
  }

  if (!booking) {
    return <main className="wrap page">{error || 'Loading payment...'}</main>;
  }

  return (
    <main className="wrap page payment-page">
      <div className="booking-head">
        <div>
          <span className="eyebrow">SECURE CHECKOUT</span>
          <h1>Complete your <em>booking.</em></h1>
          <p>Choose a payment method to confirm your reservation.</p>
          <span className="payment-mode"><ShieldCheck size={15} /> TEST MODE <span>· No money will be charged</span></span>
        </div>
        <div className="step-chip">STEP 2 OF 2</div>
      </div>

      <div className="checkout-layout">
        <section className="payment-card">
          <div className="checkout-section-title">
            <div>
              <h2>Payment method</h2>
              <p>Select how you would like to pay</p>
            </div>
            <ShieldCheck size={19} />
          </div>
          <div className="payment-methods" role="group" aria-label="Payment method">
            {paymentMethods.map(({ id: methodId, label, description, Icon }) => (
              <button
                className={`payment-method${method === methodId ? ' selected' : ''}`}
                key={methodId}
                type="button"
                aria-pressed={method === methodId}
                onClick={() => setMethod(methodId)}
              >
                <Icon className="payment-method-icon" size={20} />
                <span className="payment-method-copy">
                  <strong>{label}</strong>
                  <small>{description}</small>
                </span>
                <span className="payment-method-check">{method === methodId && <Check size={15} />}</span>
              </button>
            ))}
          </div>
          <p className="payment-disclosure">
            This test checkout simulates a successful payment. No card, bank, or UPI details are collected.
          </p>
          {error && <div className="error">{error}</div>}
          <button className="primary full payment-submit" onClick={pay} disabled={busy}>
            {busy ? 'Authorising payment…' : `Pay ₹${booking.advanceAmount}`}
            {!busy && <ArrowRight size={18} />}
          </button>
          <p className="payment-secure"><ShieldCheck size={14} /> Secure checkout · Test transaction only</p>
        </section>

        <aside className="checkout-summary">
          <span className="eyebrow">BOOKING SUMMARY</span>
          <h2>{restaurant?.name}</h2>
          <p>{new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-IN')} · {booking.time}</p>
          <p>{booking.tableNumber} · {booking.guests} guests</p>
          <div className="checkout-total">
            <span>Reservation advance</span>
            <strong>₹{booking.advanceAmount}</strong>
          </div>
          <div className="checkout-payable">
            <span>Pay now</span>
            <strong>₹{booking.advanceAmount}</strong>
          </div>
          <p className="checkout-summary-note">The remaining restaurant bill is payable at the venue.</p>
        </aside>
      </div>
    </main>
  );
}
