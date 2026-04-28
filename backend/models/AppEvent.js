import mongoose from 'mongoose';

const appEventSchema = new mongoose.Schema({
  user_id: String,
  level: { type: String, default: 'info' },
  source: String,
  message: String,
  context_json: String,
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' } });

export default mongoose.model('AppEvent', appEventSchema);
