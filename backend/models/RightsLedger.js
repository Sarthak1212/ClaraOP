import mongoose from 'mongoose';

const rightsLedgerSchema = new mongoose.Schema({
  campaign_id: String,
  deliverable_id: String,
  brand_id: String,
  creator_id: String,
  scope: String,
  geography: String,
  duration: String,
  start_date: String,
  end_date: String,
  status: { type: String, default: 'Active' },
  paid_ads: { type: Boolean, default: false },
  exclusivity: String,
  renewal_terms: String,
  notes: String,
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('RightsLedger', rightsLedgerSchema);
