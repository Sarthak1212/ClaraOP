import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user_id: { type: String, required: true },
  type: { type: String, enum: ['campaign_assigned', 'deliverable_submitted', 'deliverable_approved', 'revision_requested', 'deadline_reminder', 'payment_received', 'general'], required: true },
  title: { type: String, required: true },
  message: { type: String, default: '' },
  link: { type: String, default: '' },
  read: { type: Boolean, default: false },
  email_sent: { type: Boolean, default: false },
  created_by: { type: String, default: '' },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' } });

export default mongoose.model('Notification', notificationSchema);
