import mongoose from 'mongoose';

const campaignSchema = new mongoose.Schema({
  title: String,
  brand_name: String,
  brand_id: String,
  agency_name: String,
  contact_name: String,
  contact_email: String,
  status: { type: String, enum: ['Draft', 'Pending Confirmation', 'Confirmed', 'Active', 'Submitted', 'Revision Requested', 'Completed', 'Invoiced', 'Archived'], default: 'Draft' },
  platform: String,
  content_type: String,
  total_fee_agreed: { type: Number, default: 0 },
  currency: { type: String, default: 'AUD' },
  gst_percent: { type: Number, default: 10 },
  start_date: String,
  end_date: String,
  deadline: String,
  payment_terms: String,
  usage_rights: String,
  paid_ads_rights: { type: Boolean, default: false },
  exclusivity: String,
  territory: String,
  notes: String,
  auto_block_invoicing_until_rights: { type: Boolean, default: false },
  creator_id: String,
  is_archived: { type: Boolean, default: false },
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('Campaign', campaignSchema);
