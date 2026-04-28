import mongoose from 'mongoose';

const marketplaceInterestSchema = new mongoose.Schema({
  name: String,
  email: String,
  company: String,
  message: String,
  type: String,
  created_by: String,
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('MarketplaceInterest', marketplaceInterestSchema);
