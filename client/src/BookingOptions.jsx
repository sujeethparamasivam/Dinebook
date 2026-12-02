import React from 'react';
import { Clock, Users } from 'lucide-react';
import { bookingTimeSlots } from './bookingTimeSlots';
import './BookingOptions.css';

export default function BookingOptions({ restaurant, guests, time, onGuestsChange, onTimeChange }) {
  const maxGuests = Math.max(...restaurant.tables.map(table => table.seats));

  return (
    <>
      <div className="book-info">
        <label className="booking-option">
          <span><Users /> Guests</span>
          <select value={guests} onChange={event => onGuestsChange(Number(event.target.value))}>
            {Array.from({ length: maxGuests - 1 }, (_, index) => index + 2).map(count => (
              <option key={count} value={count}>{count} guests</option>
            ))}
          </select>
        </label>
        <label className="booking-option">
          <span><Clock /> Reservation time</span>
          <select value={time} onChange={event => onTimeChange(event.target.value)}>
            {bookingTimeSlots.map(slot => (
              <option key={slot} value={slot}>
                {new Date(`2000-01-01T${slot}`).toLocaleTimeString('en-IN', {
                  hour: 'numeric',
                  minute: '2-digit'
                })}
              </option>
            ))}
          </select>
          <small>{restaurant.openingHours}</small>
        </label>
      </div>
    </>
  );
}
