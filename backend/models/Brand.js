import mongoose from 'mongoose';

const brandSchema = new mongoose.Schema({
  name: String,
  contact_name: String,
  contact_email: String,
  website: String,
  industry: String,
  notes: String,
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('Brand', brandSchema);
