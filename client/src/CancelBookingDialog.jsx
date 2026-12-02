import React from 'react';
import { AlertTriangle } from 'lucide-react';
import './Cancellation.css';

export default function CancelBookingDialog({ booking, error, busy, onKeep, onConfirm, isRestaurantAdmin = false }) {
  const paid = booking.paymentStatus === 'paid';
  const amount = booking.advanceAmount ?? 200;

  return (
    <div className="cancel-dialog-backdrop">
      <section
        className="cancel-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cancel-dialog-title"
        aria-describedby="cancel-dialog-description"
      >
        <div className="cancel-dialog-icon"><AlertTriangle size={22} /></div>
        <span className="eyebrow">BOOKING CANCELLATION</span>
        <h2 id="cancel-dialog-title">Cancel this booking?</h2>
        <p id="cancel-dialog-description">
          {isRestaurantAdmin
            ? `The reservation at ${booking.restaurant?.name} will be permanently removed from the restaurant and customer booking lists and the database. Table ${booking.tableNumber} will be released.`
            : `Your reservation at ${booking.restaurant?.name} will be cancelled and permanently removed from My Bookings and the database. Table ${booking.tableNumber} will be released.`}
        </p>
        <div className={`cancel-payment-warning${paid ? ' non-refundable' : ''}`}>
          <strong>{paid ? 'Advance payment is non-refundable' : 'No payment has been made'}</strong>
          <p>
            {paid
              ? `Your ₹${amount} advance payment is non-refundable. No refund will be issued.`
              : 'No payment has been made, so there is no refund. The reservation record will be permanently deleted.'}
          </p>
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <div className="cancel-dialog-actions">
          <button className="outline" type="button" onClick={onKeep} disabled={busy}>Keep booking</button>
          <button className="cancel-confirm" type="button" onClick={onConfirm} disabled={busy}>
            {busy ? 'Cancelling…' : 'Confirm cancellation'}
          </button>
        </div>
      </section>
    </div>
  );
}
