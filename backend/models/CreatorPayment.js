import mongoose from 'mongoose';

const creatorPaymentSchema = new mongoose.Schema({
  creator_id: { type: String, required: true },
  campaign_id: { type: String },
  amount: { type: Number, required: true },
  commission_percent: { type: Number, default: 0 },
  commission_amount: { type: Number, default: 0 },
  net_amount: { type: Number },
  currency: { type: String, default: 'AUD' },
  status: { type: String, enum: ['Pending', 'Paid', 'Failed'], default: 'Pending' },
  payment_method: { type: String, default: '' },
  reference: { type: String, default: '' },
  notes: { type: String, default: '' },
  paid_at: { type: Date },
  created_by: { type: String, default: '' },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' } });

export default mongoose.model('CreatorPayment', creatorPaymentSchema);
