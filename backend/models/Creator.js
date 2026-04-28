import mongoose from 'mongoose';

const creatorSchema = new mongoose.Schema({
  name: String,
  email: { type: String },
  phone: String,
  platform: String,
  handle: String,
  followers: Number,
  category: { type: String, enum: ['Nano', 'Micro', 'Mid-Tier', 'Macro', 'Mega', ''], default: '' },
  niche: String,
  rate_card: mongoose.Schema.Types.Mixed,
  notes: String,
  status: { type: String, default: 'Active' },
  invite_status: { type: String, default: 'Not Invited' },
  org_id: String,
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('Creator', creatorSchema);
