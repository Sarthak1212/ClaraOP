import mongoose from 'mongoose';

const orgProfileSchema = new mongoose.Schema({
  org_type: { type: String, default: 'Creator' },
  display_name: String,
  legal_name: String,
  trading_name: String,
  abn: String,
  gst_registered: { type: Boolean, default: false },
  email: String,
  phone: String,
  logo_url: String,
  address: String,
  city: String,
  state: String,
  postcode: String,
  country: String,
  bank_name: String,
  bank_bsb: String,
  bank_account_number: String,
  bank_account_name: String,
  payment_instructions: String,
  default_payment_terms: { type: Number, default: 30 },
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('OrgProfile', orgProfileSchema);
