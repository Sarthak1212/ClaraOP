import mongoose from 'mongoose';

const contractSchema = new mongoose.Schema({
  campaign_id: String,
  brand_id: String,
  title: String,
  status: { type: String, default: 'Draft' },
  file_url: String,
  content: String,
  signed_date: String,
  expiry_date: String,
  notes: String,
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('Contract', contractSchema);
