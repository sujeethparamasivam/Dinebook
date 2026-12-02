import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from './api';
import CancelBookingDialog from './CancelBookingDialog';
import './RestaurantAdmin.css';

const formatDate = date => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

export default function RestaurantAdmin() {
  const [restaurant, setRestaurant] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState('');
  const [workingId, setWorkingId] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    api.get('/bookings/manage')
      .then(({ data }) => {
        setRestaurant(data.restaurant);
        setBookings(data.bookings);
      })
      .catch(requestError => {
        setError(requestError.response?.data?.message || 'Could not load restaurant bookings.');
      })
      .finally(() => setLoading(false));
  }, []);

  async function completeBooking(booking) {
    setWorkingId(booking._id);
    setNotice('');
    setError('');
    try {
      const { data } = await api.patch(`/bookings/manage/${booking._id}/complete`);
      setBookings(current => current.map(item =>
        item._id === booking._id ? { ...item, ...data.booking } : item
      ));
      setNotice('Booking marked as completed.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this booking.');
    } finally {
      setWorkingId('');
    }
  }

  async function cancelBooking() {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError('');
    try {
      const { data } = await api.delete(`/bookings/manage/${cancelTarget._id}`);
      setBookings(current => current.filter(item => item._id !== cancelTarget._id));
      setNotice(data.message || 'Booking cancelled and removed.');
      setCancelTarget(null);
    } catch (requestError) {
      setCancelError(requestError.response?.data?.message || 'Could not cancel this booking.');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <main className="wrap page restaurant-admin-page">
      <div className="page-title">
        <span className="eyebrow">RESTAURANT ADMIN</span>
        <h1>Manage <em>bookings.</em></h1>
        <p>{restaurant?.name || 'Bookings assigned to your restaurant'}</p>
      </div>
      {notice && <div className="cancel-notice" role="status">{notice}</div>}
      {error && (
        <div className="error" role="alert">
          {error}
          {error === 'Login required' && <> <Link to="/login">Sign in</Link></>}
        </div>
      )}
      {loading && <p className="admin-loading">Loading restaurant bookings…</p>}
      {!loading && !error && bookings.length === 0 && (
        <div className="empty">
          <CalendarDays />
          <h3>No bookings yet</h3>
          <p>New reservations for {restaurant?.name || 'your restaurant'} will appear here.</p>
        </div>
      )}
      {!loading && !error && bookings.length > 0 && (
        <section className="admin-booking-list" aria-label="Restaurant bookings">
          <div className="admin-booking-count">{bookings.length} booking{bookings.length === 1 ? '' : 's'}</div>
          {bookings.map(booking => {
            const canManage = !['cancelled', 'completed'].includes(booking.bookingStatus);
            const canComplete = booking.bookingStatus === 'confirmed' && booking.paymentStatus === 'paid';
            const visibleStatus = booking.paymentStatus === 'paid' ? booking.bookingStatus : 'pending';
            return (
              <article className="admin-booking-card" key={booking._id}>
                <div className="admin-booking-details">
                  <div className="admin-booking-heading">
                    <div>
                      <span className={`status ${visibleStatus}`}>{visibleStatus === 'pending' ? 'Payment pending' : visibleStatus}</span>
                      <h2>{booking.user?.name || 'Customer'}</h2>
                      {booking.user?.email && <p className="admin-customer-email">{booking.user.email}</p>}
                    </div>
                    <div className="admin-advance">
                      <strong>₹{booking.advanceAmount ?? 200}</strong>
                      <span>{booking.paymentStatus === 'paid' ? 'Advance paid' : 'Payment pending'}</span>
                    </div>
                  </div>
                  <div className="admin-booking-meta">
                    <span><CalendarDays />{formatDate(booking.date)}</span>
                    <span><Clock3 />{booking.time}</span>
                    <span><Users />{booking.guests} guests · Table {booking.tableNumber}</span>
                    {booking.restaurant?.address && <span><MapPin />{booking.restaurant.address}</span>}
                  </div>
                </div>
                {canManage && (
                  <div className="admin-booking-actions">
                    {canComplete && (
                      <button
                        className="outline"
                        onClick={() => completeBooking(booking)}
                        disabled={workingId === booking._id || Boolean(workingId) || cancelling}
                      >
                        <CheckCircle2 size={15} />
                        {workingId === booking._id ? 'Updating…' : 'Mark completed'}
                      </button>
                    )}
                    <button
                      className="outline cancel-booking-button"
                      onClick={() => {
                        setCancelTarget(booking);
                        setCancelError('');
                      }}
                      disabled={Boolean(workingId) || cancelling}
                    >
                      Cancel booking
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
      {cancelTarget && (
        <CancelBookingDialog
          booking={cancelTarget}
          error={cancelError}
          busy={cancelling}
          isRestaurantAdmin
          onKeep={() => setCancelTarget(null)}
          onConfirm={cancelBooking}
        />
      )}
    </main>
  );
}
