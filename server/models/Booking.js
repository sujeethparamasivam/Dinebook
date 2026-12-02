import mongoose from 'mongoose';

const BookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  tableNumber: { type: String, required: true },
  guests: { type: Number, required: true },
  advanceAmount: { type: Number, default: 200 },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  bookingStatus: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], default: 'pending' },
  bookingCode: { type: String, unique: true }
}, { timestamps: true });

BookingSchema.pre('validate', function () {
  if (['confirmed', 'completed'].includes(this.bookingStatus) && this.paymentStatus !== 'paid') {
    this.invalidate('bookingStatus', 'The advance payment must be paid before confirming this booking');
  }
});

export default mongoose.model('Booking', BookingSchema);
