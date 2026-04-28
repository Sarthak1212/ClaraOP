import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  invoice_id: String,
  campaign_id: String,
  amount: { type: Number, default: 0 },
  currency: { type: String, default: 'AUD' },
  status: { type: String, default: 'Pending' },
  payment_date: String,
  payment_method: String,
  reference: String,
  notes: String,
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('Payment', paymentSchema);
