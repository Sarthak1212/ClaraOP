import mongoose from 'mongoose';

const campaignNoteSchema = new mongoose.Schema({
  campaign_id: { type: String, required: true, index: true },
  user_id: { type: String, required: true },
  user_name: { type: String, default: '' },
  user_role: { type: String, default: '' },
  type: { type: String, enum: ['message', 'revision', 'status_change', 'term_update'], default: 'message' },
  content: { type: String, required: true },
  metadata_json: { type: String, default: '{}' },
  created_by: { type: String, default: '' },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' } });

export default mongoose.model('CampaignNote', campaignNoteSchema);
