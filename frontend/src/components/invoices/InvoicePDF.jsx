import React from 'react';
import { format } from 'date-fns';
import { FileCheck2, Link as LinkIcon, Image } from 'lucide-react';

export default function InvoicePDF({ invoice, campaign, brand, orgProfile, template, proofPacket }) {
  const parsedProofEvidence = proofPacket?.evidence_json ? JSON.parse(proofPacket.evidence_json) : null;
  
  // Parse template layouts with defaults
  const headerLayout = template?.header_layout ? JSON.parse(template.header_layout) : {
    show_logo: true,
    show_seller_block: true,
    show_buyer_block: true,
    show_invoice_meta: true,
    alignment: 'left'
  };
  
  const footerLayout = template?.footer_layout ? JSON.parse(template.footer_layout) : {
    show_bank: true,
    show_notes: true,
    show_pay_link: true
  };

  const generatePDF = () => {
    window.print();
  };

  // Get effective labels (invoice overrides, fallback to org profile)
  const sellerLabel = invoice.header_label_seller || orgProfile?.invoice_label_seller || 'Creator';
  const sellerSubLabel = invoice.header_label_seller_sub || orgProfile?.invoice_label_seller_sub || 'Content Creator';
  const buyerLabel = invoice.header_label_buyer || orgProfile?.invoice_label_buyer || 'Client';

  // Parse buyer contact override if provided
  const buyerContact = invoice.buyer_contact_override_json 
    ? JSON.parse(invoice.buyer_contact_override_json)
    : null;

  return (
    <div className="bg-white">
      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .printable-invoice, .printable-invoice * {
            visibility: visible;
          }
          .printable-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
        }
        @page {
          margin: 0.5in;
          size: A4;
        }
      `}</style>

      {/* Print Button */}
      <div className="no-print mb-6 text-center">
        <button
          onClick={generatePDF}
          className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
        >
          Generate PDF
        </button>
      </div>

      <div className="printable-invoice max-w-4xl mx-auto p-8 text-gray-800">
        {/* Invoice Header - Uses Organization Profile */}
        {headerLayout.show_seller_block && (
          <div className="border-b-2 border-gray-200 pb-6 mb-8">
            <div className="flex justify-between items-start">
              <div>
                {/* Logo */}
                {headerLayout.show_logo && orgProfile?.logo_url && (
                  <img 
                    src={orgProfile.logo_url} 
                    alt="Logo" 
                    className="h-16 w-auto mb-4" 
                  />
                )}
                
                {/* Seller Info */}
                <h1 className="text-3xl font-bold text-purple-600 mb-2">
                  {orgProfile?.trading_name || orgProfile?.legal_name || orgProfile?.display_name}
                </h1>
                <p className="text-gray-600">{sellerLabel}</p>
                <p className="text-sm text-gray-500">{sellerSubLabel}</p>
                
                <div className="mt-4 text-sm space-y-1">
                  <p>Email: {orgProfile?.email}</p>
                  {orgProfile?.phone && <p>Phone: {orgProfile.phone}</p>}
                  {orgProfile?.website && <p>Web: {orgProfile.website}</p>}
                  {orgProfile?.abn && orgProfile?.gst_registered && <p>ABN: {orgProfile.abn}</p>}
                  
                  {/* Address */}
                  {orgProfile?.address_line1 && (
                    <div className="mt-2">
                      <p>{orgProfile.address_line1}</p>
                      {orgProfile.address_line2 && <p>{orgProfile.address_line2}</p>}
                      {(orgProfile.city || orgProfile.state || orgProfile.postcode) && (
                        <p>
                          {[orgProfile.city, orgProfile.state, orgProfile.postcode].filter(Boolean).join(' ')}
                        </p>
                      )}
                      {orgProfile.country && <p>{orgProfile.country}</p>}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Invoice Meta */}
              {headerLayout.show_invoice_meta && (
                <div className="text-right">
                  <h2 className="text-2xl font-bold mb-2">INVOICE</h2>
                  <div className="text-sm space-y-1">
                    <p><strong>Invoice #:</strong> {invoice.invoice_number}</p>
                    <p><strong>Issue Date:</strong> {format(new Date(invoice.issue_date), 'dd MMM yyyy')}</p>
                    <p><strong>Due Date:</strong> {format(new Date(invoice.due_date), 'dd MMM yyyy')}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bill To / Campaign Details */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          {headerLayout.show_buyer_block && (
            <div>
              <h3 className="text-lg font-bold mb-3 text-purple-600">Bill To ({buyerLabel}):</h3>
              <div className="space-y-1">
                {buyerContact ? (
                  // Use override contact
                  <>
                    <p className="font-semibold">{buyerContact.name || brand?.name}</p>
                    <p>{buyerContact.contact_name}</p>
                    <p>{buyerContact.email}</p>
                    {buyerContact.billing_email && buyerContact.billing_email !== buyerContact.email && (
                      <p>Billing: {buyerContact.billing_email}</p>
                    )}
                  </>
                ) : (
                  // Use brand info
                  <>
                    <p className="font-semibold">{brand?.name}</p>
                    <p>{brand?.primary_contact_name}</p>
                    <p>{brand?.primary_contact_email}</p>
                    {brand?.billing_email && brand.billing_email !== brand.primary_contact_email && (
                      <p>Billing: {brand.billing_email}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          
          <div>
            <h3 className="text-lg font-bold mb-3 text-purple-600">Campaign Details:</h3>
            <div className="space-y-1">
              <p><strong>Campaign:</strong> {campaign?.title}</p>
              <p><strong>Status:</strong> {campaign?.status}</p>
              {campaign?.po_number && <p><strong>PO #:</strong> {campaign.po_number}</p>}
            </div>
          </div>
        </div>

        {/* Invoice Items */}
        <div className="mb-8">
          <table className="w-full border-collapse border border-gray-300">
            <thead className="bg-purple-50">
              <tr>
                <th className="border border-gray-300 px-4 py-3 text-left">Description</th>
                <th className="border border-gray-300 px-4 py-3 text-right">Amount ({orgProfile?.default_currency || 'AUD'})</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 px-4 py-3">
                  <strong>{campaign?.title}</strong>
                  <br />
                  <span className="text-sm text-gray-600">
                    Brand partnership and content creation services
                  </span>
                </td>
                <td className="border border-gray-300 px-4 py-3 text-right">
                  ${invoice.amount_ex_gst?.toLocaleString() || '0.00'}
                </td>
              </tr>
            </tbody>
            <tfoot className="bg-gray-50">
              <tr>
                <td className="border border-gray-300 px-4 py-3 text-right font-semibold">
                  Subtotal (ex-GST):
                </td>
                <td className="border border-gray-300 px-4 py-3 text-right">
                  ${invoice.amount_ex_gst?.toLocaleString() || '0.00'}
                </td>
              </tr>
              
              {/* Show GST line only if org is GST registered */}
              {orgProfile?.gst_registered && (
                <tr>
                  <td className="border border-gray-300 px-4 py-3 text-right font-semibold">
                    GST ({campaign?.gst_percent || 10}%):
                  </td>
                  <td className="border border-gray-300 px-4 py-3 text-right">
                    ${invoice.gst_amount?.toLocaleString() || '0.00'}
                  </td>
                </tr>
              )}
              
              <tr className="font-bold">
                <td className="border border-gray-300 px-4 py-3 text-right">
                  Total {orgProfile?.gst_registered ? '(inc-GST)' : ''}:
                </td>
                <td className="border border-gray-300 px-4 py-3 text-right text-lg">
                  ${invoice.amount_inc_gst?.toLocaleString() || '0.00'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Proof of Delivery Section */}
        {parsedProofEvidence && parsedProofEvidence.deliverables && (
          <div className="mb-8 p-6 bg-purple-50 rounded-lg">
            <div className="flex items-center gap-2 mb-4">
              <FileCheck2 className="w-5 h-5 text-purple-600" />
              <h3 className="text-lg font-bold text-purple-800">Proof of Delivery</h3>
            </div>
            
            <div className="mb-4">
              <h4 className="font-bold text-purple-700 mb-2">Campaign Summary</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p><strong>Campaign:</strong> {parsedProofEvidence.metadata?.campaign_title}</p>
                  <p><strong>Brand:</strong> {parsedProofEvidence.metadata?.brand_name}</p>
                </div>
                <div>
                  <p><strong>Total Deliverables:</strong> {parsedProofEvidence.metadata?.total_deliverables}</p>
                  <p><strong>Completed:</strong> {parsedProofEvidence.metadata?.deliverables_with_proof}</p>
                </div>
              </div>
            </div>

            <h4 className="font-bold text-gray-800 mb-3">Delivered Content:</h4>
            <div className="space-y-4">
              {parsedProofEvidence.deliverables.map((deliverable, index) => (
                <div key={index} className="bg-white p-4 rounded-lg">
                  <h5 className="font-semibold text-purple-700 mb-2">{deliverable.type}</h5>
                  
                  {deliverable.post_url && (
                    <div className="mb-2">
                      <div className="flex items-center gap-2 text-sm">
                        <LinkIcon className="w-4 h-4 text-blue-500" />
                        <span className="font-medium text-green-700">Live Post URL:</span>
                      </div>
                      <a 
                        href={deliverable.post_url} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-blue-600 hover:underline text-sm ml-6"
                      >
                        {deliverable.post_url}
                      </a>
                    </div>
                  )}
                  
                  {deliverable.proof_files && deliverable.proof_files.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 text-sm mb-2">
                        <Image className="w-4 h-4 text-green-500" />
                        <span className="font-medium text-green-700">Attached Screenshots/Files:</span>
                      </div>
                      <div className="ml-6 space-y-1">
                        {deliverable.proof_files.map((fileUrl, fileIndex) => (
                          <div key={fileIndex} className="flex items-center gap-2">
                            <FileCheck2 className="w-3 h-3 text-blue-500" />
                            <a 
                              href={fileUrl} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-blue-600 hover:underline text-sm"
                            >
                              Proof File {fileIndex + 1}
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {deliverable.metrics && Object.keys(deliverable.metrics).length > 0 && (
                    <div className="mt-2 text-sm">
                      <span className="font-medium text-gray-600">Performance: </span>
                      <span className="text-gray-500">
                        {Object.entries(deliverable.metrics).map(([key, value]) => `${key}: ${value}`).join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            <div className="text-center text-xs text-gray-500 mt-6">
              <p>Proof packet compiled on {parsedProofEvidence.metadata?.compiled_at ? format(new Date(parsedProofEvidence.metadata.compiled_at), 'dd MMM yyyy \'at\' HH:mm \'AEST\'') : 'N/A'}</p>
              <p className="italic">This document serves as verification that the above campaign deliverables.</p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-gray-200 pt-6 space-y-4">
          {/* Payment Terms */}
          <div className="text-sm">
            <p><strong>Payment Terms:</strong> {orgProfile?.payment_terms_days || 14} days</p>
            <p><strong>Due Date:</strong> {format(new Date(invoice.due_date), 'dd MMM yyyy')}</p>
          </div>

          {/* Bank Details */}
          {footerLayout.show_bank && orgProfile?.bank_account_name && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">Bank Details:</h4>
              <div className="text-sm space-y-1 bg-gray-50 p-3 rounded">
                <p><strong>Account Name:</strong> {orgProfile.bank_account_name}</p>
                {orgProfile.bank_bsb && <p><strong>BSB:</strong> {orgProfile.bank_bsb}</p>}
                {orgProfile.bank_account_number && <p><strong>Account Number:</strong> {orgProfile.bank_account_number}</p>}
              </div>
            </div>
          )}

          {/* Footer Notes */}
          {footerLayout.show_notes && orgProfile?.invoice_footer_notes && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">Additional Notes:</h4>
              <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                {orgProfile.invoice_footer_notes}
              </div>
            </div>
          )}

          {/* Payment Link */}
          {footerLayout.show_pay_link && invoice.stripe_payment_link_url && (
            <div className="text-center">
              <a 
                href={invoice.stripe_payment_link_url}
                target="_blank"
                rel="noopener noreferrer" 
                className="inline-block bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
              >
                Pay Online Securely
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}