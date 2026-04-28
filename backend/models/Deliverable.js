import mongoose from 'mongoose';

const deliverableSchema = new mongoose.Schema({
  campaign_id: { type: String, required: true },
  type: String,
  platform: String,
  description: String,
  status: { type: String, default: 'Pending' },
  due_date: String,
  completed_date: String,
  proof_files: [String],
  proof_url: String,
  metrics: mongoose.Schema.Types.Mixed,
  notes: String,
  creator_id: String,
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('Deliverable', deliverableSchema);
