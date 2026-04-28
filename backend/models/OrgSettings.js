import mongoose from 'mongoose';

const orgSettingsSchema = new mongoose.Schema({
  org_id: { type: String, required: true },
  enable_gmail_backend: { type: Boolean, default: false },
  intake_mode: { type: String, default: 'manual' },
  gmail_last_scan_at: String,
  gmail_status_banner: String,
  created_by: String,
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('OrgSettings', orgSettingsSchema);
