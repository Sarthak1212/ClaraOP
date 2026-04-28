import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema({
  invoice_number: String,
  campaign_id: String,
  brand_id: String,
  org_id: String,
  template_id: String,
  status: { type: String, default: 'Draft' },
  issue_date: String,
  due_date: String,
  fee_ex_gst: { type: Number, default: 0 },
  gst_amount: { type: Number, default: 0 },
  total_inc_gst: { type: Number, default: 0 },
  currency: { type: String, default: 'AUD' },
  line_items: [mongoose.Schema.Types.Mixed],
  notes: String,
  payment_terms: String,
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('Invoice', invoiceSchema);
