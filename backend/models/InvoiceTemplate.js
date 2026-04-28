import mongoose from 'mongoose';

const invoiceTemplateSchema = new mongoose.Schema({
  org_id: { type: String, required: true },
  name: String,
  is_default: { type: Boolean, default: false },
  header_text: String,
  footer_text: String,
  logo_url: String,
  color_scheme: String,
  layout: String,
  custom_fields: [mongoose.Schema.Types.Mixed],
  created_by: { type: String, required: true },
}, { timestamps: { createdAt: 'created_date', updatedAt: 'updated_date' }, strict: false });

export default mongoose.model('InvoiceTemplate', invoiceTemplateSchema);
