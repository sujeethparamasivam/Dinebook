import { Router } from 'express';
import Booking from '../models/Booking.js';
import Restaurant from '../models/Restaurant.js';
import auth from '../middleware/auth.js';
import restaurantAdmin from '../middleware/restaurantAdmin.js';
import { getRestaurantDateTime, isBookingSlotPast } from '../utils/bookingDateTime.js';

const router = Router();

router.get('/availability/:restaurantId', async (req, res) => {
  try {
    const { date, time } = req.query;
    if (!date || !time) return res.status(400).json({ message: 'Date and time required' });

    const bookings = await Booking.find({
      restaurant: req.params.restaurantId,
      date,
      time,
      bookingStatus: { $in: ['confirmed', 'pending'] }
    }).select('tableNumber');
    res.json({ bookedTables: bookings.map(booking => booking.tableNumber) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { restaurantId, date, time, tableNumber, guests } = req.body;
    if (!restaurantId || !date || !time || !tableNumber || !guests) {
      return res.status(400).json({ message: 'Please complete booking details' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(Date.parse(`${date}T00:00:00.000Z`)) ||
        new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date ||
        !/^\d{2}:\d{2}$/.test(time) ||
        Number(time.slice(0, 2)) > 23 ||
        Number(time.slice(3, 5)) > 59) {
      return res.status(400).json({ message: 'Choose a valid booking date and time' });
    }
    const now = new Date();
    const current = getRestaurantDateTime(now);
    if (date < current.date) {
      return res.status(400).json({ message: 'Choose a future date' });
    }
    if (isBookingSlotPast(date, time, now)) {
      return res.status(400).json({ message: 'This time slot has already passed. Choose another time.' });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) return res.status(404).json({ message: 'Restaurant not found' });
    const table = restaurant.tables.find(item => item.number === tableNumber);
    if (!table) return res.status(400).json({ message: 'Invalid table' });
    if (guests > table.seats) {
      return res.status(400).json({ message: `This table seats up to ${table.seats} guests` });
    }

    const existing = await Booking.findOne({
      restaurant: restaurantId,
      date,
      time,
      tableNumber,
      bookingStatus: { $in: ['confirmed', 'pending'] }
    });
    if (existing) {
      return res.status(409).json({ message: 'This table was just booked. Select another table.' });
    }

    const bookingCode = `DB-${Date.now().toString().slice(-8)}`;
    const booking = await Booking.create({
      user: req.user.id,
      restaurant: restaurantId,
      date,
      time,
      tableNumber,
      guests,
      bookingStatus: 'pending',
      bookingCode
    });
    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/:id/pay-demo', auth, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user.id });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({ message: 'Cancelled booking cannot be paid' });
    }
    if (booking.paymentStatus === 'paid') {
      return res.status(409).json({ message: 'This demo payment has already been completed' });
    }
    if (booking.bookingStatus === 'completed') {
      return res.status(400).json({ message: 'Completed bookings cannot be paid again' });
    }
    if (isBookingSlotPast(booking.date, booking.time)) {
      return res.status(400).json({ message: 'This booking time has passed and cannot be confirmed' });
    }

    booking.paymentStatus = 'paid';
    booking.bookingStatus = 'confirmed';
    await booking.save();
    res.json({
      message: 'Demo payment successful. No real money was charged.',
      booking,
      transactionId: `DEMO-${Date.now()}`
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/mine', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate('restaurant', 'name address image')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/manage', auth, restaurantAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find({ restaurant: req.restaurantAdmin.id })
      .populate('user', 'name email')
      .populate('restaurant', 'name address')
      .sort({ date: 1, time: 1, createdAt: -1 });
    res.json({ restaurant: req.restaurantAdmin, bookings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/manage/:id/complete', auth, restaurantAdmin, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      restaurant: req.restaurantAdmin.id
    });
    if (!booking) return res.status(404).json({ message: 'Booking not found for this restaurant' });
    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({ message: 'Cancelled bookings cannot be completed' });
    }
    if (booking.bookingStatus === 'completed') {
      return res.status(409).json({ message: 'This booking is already completed' });
    }
    if (booking.bookingStatus !== 'confirmed' || booking.paymentStatus !== 'paid') {
      return res.status(400).json({ message: 'The advance payment must be completed before this booking can be marked complete' });
    }

    booking.bookingStatus = 'completed';
    await booking.save();
    res.json({ booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/manage/:id', auth, restaurantAdmin, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      restaurant: req.restaurantAdmin.id
    });
    if (!booking) return res.status(404).json({ message: 'Booking not found for this restaurant' });
    if (booking.bookingStatus === 'completed') {
      return res.status(400).json({ message: 'Completed bookings cannot be cancelled' });
    }

    const advanceWasPaid = booking.paymentStatus === 'paid';
    await booking.deleteOne();
    res.json({
      message: advanceWasPaid
        ? `Booking cancelled and permanently removed. The ₹${booking.advanceAmount} advance is non-refundable; no refund was issued.`
        : 'Booking cancelled and permanently removed.'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user.id });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.bookingStatus === 'cancelled') {
      return res.status(409).json({ message: 'This booking has already been cancelled' });
    }
    if (booking.bookingStatus === 'completed') {
      return res.status(400).json({ message: 'Completed bookings cannot be cancelled' });
    }

    const advanceWasPaid = booking.paymentStatus === 'paid';
    await booking.deleteOne();
    res.json({
      message: advanceWasPaid
        ? `Booking cancelled and permanently removed. The ₹${booking.advanceAmount} advance is non-refundable; no refund was issued.`
        : 'Booking cancelled and permanently removed.'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
