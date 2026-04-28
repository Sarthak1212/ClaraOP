import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Badge } from '@/components/ui/badge';
import InvoicePDF from '../components/invoices/InvoicePDF';
import InvoiceActions from '../components/invoices/InvoiceActions';
import { Invoice, Campaign, Brand, Payment, OrgProfiles } from "@/api/api-client";

export default function InvoiceDetail() {
  const [invoice, setInvoice] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [brand, setBrand] = useState(null);
  const [payments, setPayments] = useState([]);
  const [orgProfile, setOrgProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const invoiceId = urlParams.get('id');
    if (invoiceId) {
      loadInvoiceData(invoiceId);
    }
  }, []);

  const loadInvoiceData = async (invoiceId) => {
    setIsLoading(true);
    try {
      const invoices = await Invoice.filter({ id: invoiceId });
      if (invoices.length === 0) {
        setIsLoading(false);
        return;
      }
      const currentInvoice = invoices[0];
      setInvoice(currentInvoice);

      const [
        campaignData,
        paymentsData,
        orgProfilesData
      ] = await Promise.all([
        Campaign.filter({ id: currentInvoice.campaign_id }),
        Payment.filter({ invoice_id: invoiceId }),
        OrgProfiles.list()
      ]);
      
      const currentCampaign = campaignData[0];
      setCampaign(currentCampaign);
      setPayments(paymentsData);
      setOrgProfile(orgProfilesData.find(p => p.id === currentInvoice.org_id));

      if (currentCampaign) {
        const brands = await Brand.filter({ id: currentCampaign.brand_id });
        setBrand(brands[0]);
      }
    } catch (error) {
      console.error("Error loading invoice data:", error);
    }
    setIsLoading(false);
  };

  const getStatusColor = (status) => {
    const colors = {
      Draft: 'bg-slate-500/10 text-slate-600',
      Sent: 'bg-blue-500/10 text-blue-600',
      Viewed: 'bg-cyan-500/10 text-cyan-600',
      'Partially Paid': 'bg-amber-500/10 text-amber-600',
      Paid: 'bg-emerald-500/10 text-emerald-600',
      Overdue: 'bg-blue-600/10 text-blue-600',
    };
    return colors[status] || colors.Draft;
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading invoice...</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Invoice not found.</p>
      </div>
    );
  }
  
  const amountPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const amountDue = invoice.amount_inc_gst - amountPaid;

  return (
    <div className="max-w-5xl mx-auto font-sans">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl("Invoices")} className="p-3 rounded-full bg-white shadow-sm">
            <ArrowLeft className="w-5 h-5 text-slate-700" />
          </Link>
          <div>
            <h1 className="text-2xl font-sans font-bold text-slate-800">Invoice #{invoice.invoice_number}</h1>
            <p className="text-slate-500">To {brand?.name}</p>
          </div>
        </div>
        <InvoiceActions invoice={invoice} onUpdate={loadInvoiceData} />
      </header>
      
      {/* Invoice Status & Summary */}
      <div className="bg-white rounded-3xl shadow-sm p-6 md:p-8 mb-8">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div className="flex-1">
            <Badge className={`px-4 py-2 text-base rounded-full ${getStatusColor(invoice.status)}`}>
              {invoice.status}
            </Badge>
            <p className="font-sans text-5xl font-bold text-slate-800 mt-4">${amountDue.toLocaleString()}</p>
            <p className="text-slate-500 font-medium">due {format(new Date(invoice.due_date), 'MMM d, yyyy')}</p>
          </div>
          <div className="flex-none w-full md:w-64 space-y-4 text-slate-700">
            <div className="flex justify-between"><span>Total Amount:</span> <span className="font-medium">${invoice.amount_inc_gst.toLocaleString()}</span></div>
            <div className="flex justify-between"><span>Amount Paid:</span> <span className="font-medium">${amountPaid.toLocaleString()}</span></div>
            <div className="flex justify-between"><span>Issue Date:</span> <span className="font-medium">{format(new Date(invoice.issue_date), 'MMM d, yyyy')}</span></div>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Invoice PDF Preview */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
            <div className="p-2 bg-slate-100">
                <div className="w-full aspect-[1/1.414] bg-white shadow-lg">
                    <InvoicePDF invoice={invoice} campaign={campaign} brand={brand} orgProfile={orgProfile} />
                </div>
            </div>
          </div>
        </div>
        
        {/* Payment History */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-3xl shadow-sm p-6">
            <h3 className="font-sans font-bold text-lg text-slate-800 mb-4">Payment History</h3>
            {payments.length > 0 ? (
              <ul className="space-y-3">
                {payments.map(p => (
                  <li key={p.id} className="flex justify-between items-center text-sm">
                    <div>
                      <p className="font-medium text-slate-700">Payment via {p.method}</p>
                      <p className="text-slate-500">{format(new Date(p.received_at), 'MMM d, yyyy')}</p>
                    </div>
                    <p className="font-bold text-emerald-600">+${p.amount.toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">No payments recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}