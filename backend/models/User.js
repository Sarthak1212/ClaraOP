import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  full_name: { type: String, default: '' },
  role: { type: String, enum: ['admin', 'creator', 'agency'], default: 'creator' },
  is_active: { type: Boolean, default: true },
  avatar_url: { type: String, default: '' },
  created_by: { type: String, default: '' },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' } });

export default mongoose.model('User', userSchema);
