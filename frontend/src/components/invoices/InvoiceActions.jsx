import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Send, AlertTriangle, Check, Clock, DollarSign, Mail } from "lucide-react";
import { format } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "@/components/ui/use-toast";
import InvoicePDF from './InvoicePDF';
import { OrgProfiles, InvoiceTemplates, Invoice } from "@/api/api-client";

// Fixed imports - use entities instead of api

export default function InvoiceActions({ invoice, campaign, brand, creator, proofPacket, onRefresh }) {
  const [isSending, setIsSending] = useState(false);
  const [showSendConfirm, setShowSendConfirm] = useState(false);
  const [showPDFPreview, setShowPDFPreview] = useState(false);
  const [error, setError] = useState(null);

  // New states for PDF data
  const [orgProfile, setOrgProfile] = useState(null);
  const [template, setTemplate] = useState(null);

  // Load org profile and template when component mounts or invoice changes
  useEffect(() => {
    const loadInvoiceData = async () => {
      try {
        if (invoice?.org_id) {
          const orgProfilesData = await OrgProfiles.list();
          const profile = orgProfilesData.find(p => p.id === invoice.org_id);
          setOrgProfile(profile);
        }
        
        if (invoice?.template_id) {
          const templatesData = await InvoiceTemplates.list();
          const invoiceTemplate = templatesData.find(t => t.id === invoice.template_id);
          setTemplate(invoiceTemplate);
        }
      } catch (error) {
        console.error('Error loading invoice data:', error);
        setError('Failed to load organizational data for invoice. PDF preview may be incomplete.');
      }
    };

    if (invoice) {
        loadInvoiceData();
    }
  }, [invoice?.org_id, invoice?.template_id, invoice]);

  const handleSendInvoice = async () => {
    setIsSending(true);
    setError(null);
    
    try {
      await Invoice.update(invoice.id, {
        status: 'Sent',
        sent_at: new Date().toISOString(),
        automation_notes: `${invoice.automation_notes || ''}\nSent manually on ${format(new Date(), 'dd MMM yyyy HH:mm')} AEST`
      });
      
      toast({
        title: "Invoice Sent",
        description: `Invoice #${invoice.invoice_number} has been sent successfully`,
        className: "bg-green-50 border-green-200"
      });
      
      onRefresh?.();
    } catch (err) {
      console.error("Failed to send invoice:", err);
      setError(err.message || 'An unexpected error occurred while sending the invoice.');
      toast({
        title: "Send Failed",
        description: err.message || "Failed to send invoice.",
        variant: "destructive"
      });
    }
    setIsSending(false);
    setShowSendConfirm(false);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Draft': return <Clock className="w-4 h-4" />;
      case 'Sent': return <Send className="w-4 h-4" />;
      case 'Paid': return <Check className="w-4 h-4" />;
      case 'Overdue': return <AlertTriangle className="w-4 h-4" />;
      default: return <DollarSign className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Draft': return 'text-gray-600 bg-gray-100';
      case 'Sent': return 'text-blue-600 bg-blue-100';
      case 'Paid': return 'text-green-600 bg-green-100';
      case 'Overdue': return 'text-blue-600 bg-blue-100';
      case 'Disputed': return 'text-orange-600 bg-orange-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const canSendInvoice = () => {
    if (!campaign || !invoice) return false;
    
    // Check automation blocks
    if (campaign.auto_block_invoicing_until_proof && campaign.proof_status !== 'Complete') {
      return false;
    }
    
    if (campaign.auto_block_invoicing_until_rights) {
      return false;
    }
    
    return invoice.can_send && ['Draft', 'Viewed'].includes(invoice.status);
  };

  const getBlockReason = () => {
    if (!campaign) return null;
    
    if (campaign.auto_block_invoicing_until_proof && campaign.proof_status !== 'Complete') {
      return "Proof of delivery is not complete. Invoice cannot be sent until proof is marked 'Complete'.";
    }
    
    if (campaign.auto_block_invoicing_until_rights) {
      return "Usage rights not logged. Invoice cannot be sent until usage rights are confirmed.";
    }
    
    return null;
  };

  const handleSendViaGmail = () => {
    const recipientEmail = brand?.billing_email || brand?.primary_contact_email || '';
    const subject = `Invoice #${invoice.invoice_number} - ${campaign?.title || 'Campaign'}`;
    const body = `Hi${brand?.primary_contact_name ? ` ${brand.primary_contact_name}` : ''},

Please find attached Invoice #${invoice.invoice_number} for ${campaign?.title || 'our campaign'}.

Invoice Details:
- Amount: $${invoice.amount_inc_gst?.toLocaleString()} (inc. GST)
- Due Date: ${format(new Date(invoice.due_date), 'dd MMM yyyy')}

Please let me know if you have any questions.

Best regards,
${orgProfile?.display_name || ''}`;

    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    window.open(gmailUrl, '_blank');
  };

  if (!invoice) {
    return <div>No invoice data available</div>;
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="bg-gradient-to-br from-white/80 to-purple-50/40 rounded-3xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl shadow-sm flex items-center justify-center ${getStatusColor(invoice.status)}`}>
              {getStatusIcon(invoice.status)}
            </div>
            <div>
              <h3 className="font-bold text-gray-800">Invoice #{invoice.invoice_number}</h3>
              <p className="text-sm text-gray-600">{invoice.status}</p>
            </div>
          </div>
          
          <div className="text-right">
            <p className="text-2xl font-bold text-purple-700">${invoice.amount_inc_gst?.toLocaleString()}</p>
            <p className="text-sm text-gray-500">Due {format(new Date(invoice.due_date), 'MMM d')}</p>
          </div>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Amount (ex-GST)</span>
            <span>${invoice.amount_ex_gst?.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">GST ({campaign?.gst_percent || 10}%)</span>
            <span>${invoice.gst_amount?.toLocaleString()}</span>
          </div>
          <div className="border-t pt-2 flex justify-between font-semibold">
            <span>Total (inc-GST)</span>
            <span>${invoice.amount_inc_gst?.toLocaleString()}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {/* Preview PDF */}
          <Button
            onClick={() => setShowPDFPreview(true)}
            variant="outline"
            className="rounded-2xl shadow-sm border-gray-200"
          >
            Preview PDF
          </Button>

          {/* Send via Gmail */}
          <Button
            onClick={handleSendViaGmail}
            variant="outline"
            className="rounded-2xl shadow-sm border-blue-200 text-blue-600 hover:bg-blue-50"
          >
            <Mail className="w-4 h-4 mr-2" />
            Send via Gmail
          </Button>

          {/* Send Invoice */}
          {canSendInvoice() ? (
            <Button
              onClick={() => setShowSendConfirm(true)}
              disabled={isSending}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-2xl shadow-sm"
            >
              {isSending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send Invoice
                </>
              )}
            </Button>
          ) : (
            <div>
              <Button
                disabled
                variant="outline"
                className="rounded-2xl shadow-sm opacity-50 cursor-not-allowed"
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                Cannot Send
              </Button>
              {getBlockReason() && (
                <Alert className="mt-2 max-w-xs p-2">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription className="text-xs text-gray-600">
                    {getBlockReason()}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Status Indicator */}
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-2xl text-sm font-medium">
            {invoice.status === 'Draft' && <Clock className="w-4 h-4 text-gray-500" />}
            {invoice.status === 'Sent' && <Check className="w-4 h-4 text-green-500" />}
            {invoice.status === 'Paid' && <DollarSign className="w-4 h-4 text-green-600" />}
            {invoice.status === 'Overdue' && <AlertTriangle className="w-4 h-4 text-blue-600" />}
            {invoice.status === 'Disputed' && <AlertTriangle className="w-4 h-4 text-orange-500" />}
            <span>{invoice.status}</span>
          </div>
        </div>

        {invoice.automation_notes && (
          <div className="mt-4 p-3 bg-gray-50 rounded-xl">
            <h4 className="text-xs font-medium text-gray-500 mb-1">Automation Log</h4>
            <p className="text-xs text-gray-600 whitespace-pre-line">{invoice.automation_notes}</p>
          </div>
        )}
      </div>

      {/* Send Confirmation Dialog */}
      <AlertDialog open={showSendConfirm} onOpenChange={setShowSendConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send Invoice</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to send Invoice #{invoice.invoice_number} to {brand?.name || 'the brand'}?
              This action cannot be undone.
              
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>Amount:</span>
                    <span className="font-medium">${invoice.amount_inc_gst?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Due:</span>
                    <span>{format(new Date(invoice.due_date), 'dd MMM yyyy')}</span>
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSendInvoice} disabled={isSending}>
              {isSending ? 'Sending...' : 'Send Invoice'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* PDF Preview Modal */}
      {showPDFPreview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-bold">Invoice PDF Preview</h2>
              <Button 
                onClick={() => setShowPDFPreview(false)}
                variant="ghost"
                size="sm"
                className="rounded-full"
              >
                ✕
              </Button>
            </div>
            <div className="overflow-y-auto max-h-[80vh]">
              <InvoicePDF 
                invoice={invoice} 
                campaign={campaign} 
                brand={brand} 
                creator={creator}
                proofPacket={proofPacket}
                orgProfile={orgProfile}
                template={template}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}