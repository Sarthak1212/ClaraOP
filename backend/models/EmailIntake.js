import mongoose from 'mongoose';

const emailIntakeSchema = new mongoose.Schema({
  user_id: String,
  source: { type: String, default: 'gmail' },
  external_id: { type: String, unique: true },
  gmail_message_id: String,
  gmail_thread_id: String,
  subject: String,
  from_email: String,
  to_email: String,
  snippet: String,
  raw_payload_json: String,
  received_at: String,
  status: { type: String, default: 'Queued' },
  created_by: String,
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' } });

export default mongoose.model('EmailIntake', emailIntakeSchema);
