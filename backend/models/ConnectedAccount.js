import mongoose from 'mongoose';

const connectedAccountSchema = new mongoose.Schema({
  user_id: { type: String, required: true },
  provider: { type: String, default: 'google' },
  email_address: String,
  access_token: String,
  refresh_token: String,
  token_expiry: String,
  status: { type: String, default: 'Connected' },
  created_by: String,
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' } });

export default mongoose.model('ConnectedAccount', connectedAccountSchema);
