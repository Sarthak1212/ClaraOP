import mongoose from 'mongoose';

const parsedCampaignDraftSchema = new mongoose.Schema({
  user_id: String,
  intake_id: String,
  brand_name: String,
  agency_name: String,
  contact_name: String,
  deliverables: [mongoose.Schema.Types.Mixed],
  budget_amount: Number,
  currency: String,
  usage_rights: String,
  paid_ads_rights: Boolean,
  exclusivity: String,
  territory: String,
  deadline: String,
  payment_terms: String,
  missing_fields: [String],
  confidence_score: Number,
  status: { type: String, default: 'Pending' },
  campaign_title: String,
  created_by: String,
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('ParsedCampaignDraft', parsedCampaignDraftSchema);
