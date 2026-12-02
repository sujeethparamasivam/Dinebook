import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' }
}, { timestamps: true });

UserSchema.index(
  { restaurant: 1 },
  { unique: true, partialFilterExpression: { role: 'admin', restaurant: { $type: 'objectId' } } }
);

export default mongoose.model('User', UserSchema);
