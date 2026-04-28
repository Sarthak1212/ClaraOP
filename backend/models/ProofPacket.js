import mongoose from 'mongoose';

const proofPacketSchema = new mongoose.Schema({
  campaign_id: String,
  deliverable_id: String,
  files: [String],
  metrics: mongoose.Schema.Types.Mixed,
  notes: String,
  status: { type: String, default: 'Pending' },
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('ProofPacket', proofPacketSchema);
