import React, { useState, useEffect } from "react";
import { Plus, DollarSign, Calendar, Search, Filter } from "lucide-react";
import NewInvoiceModal from "../components/invoices/NewInvoiceModal";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Invoice, Campaign, Brand, Payment, User } from "@/api/api-client";

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [brands, setBrands] = useState([]);
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      if (!currentUser) throw new Error("User not found");

      const [invoicesData, campaignsData, brandsData, paymentsData] = await Promise.all([
        Invoice.filter({ created_by: currentUser.email }, '-created_date'),
        Campaign.filter({ created_by: currentUser.email }),
        Brand.filter({ created_by: currentUser.email }),
        Payment.filter({ created_by: currentUser.email })
      ]);
      setInvoices(invoicesData);
      setCampaigns(campaignsData);
      setBrands(brandsData);
      setPayments(paymentsData);
    } catch (error) {
      console.error('Error loading invoices:', error);
    }
    setIsLoading(false);
  };

  const handleStatusUpdate = async (invoiceId, newStatus) => {
    try {
      const updateData = { status: newStatus };
      
      // Set sent_at timestamp when marking as Sent
      if (newStatus === 'Sent') {
        updateData.sent_at = new Date().toISOString();
      }
      
      await Invoice.update(invoiceId, updateData);
      loadData(); // Refresh the data
    } catch (error) {
      console.error('Error updating invoice status:', error);
    }
  };

  const getDaysPending = (invoice) => {
    if (!invoice.sent_at) return null;
    const sentDate = new Date(invoice.sent_at);
    const today = new Date();
    // Calculate difference in milliseconds, then convert to days
    const diffTime = Math.abs(today.getTime() - sentDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    return diffDays;
  };

  const filteredInvoices = invoices.filter(invoice => {
    const campaign = campaigns.find(c => c.id === invoice.campaign_id);
    const brand = brands.find(b => b.id === campaign?.brand_id);
    const matchesSearch = brand?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         invoice.invoice_number?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status) => {
    const colors = {
      Draft: 'bg-slate-500/10 text-slate-600 font-medium',
      Sent: 'bg-blue-500/10 text-blue-600 font-medium',
      Viewed: 'bg-cyan-500/10 text-cyan-600 font-medium',
      'Partially Paid': 'bg-amber-500/10 text-amber-600 font-medium',
      Paid: 'bg-emerald-500/10 text-emerald-600 font-medium',
      Overdue: 'bg-blue-600/10 text-blue-600 font-medium',
      Disputed: 'bg-orange-500/10 text-orange-600 font-medium',
      Cancelled: 'bg-blue-600/20 text-red-700 font-medium'
    };
    return colors[status] || colors.Draft;
  };

  const paidAmount = payments.reduce((sum, p) => sum + p.amount, 0);
  const pendingAmount = invoices
    .filter(inv => ['Sent', 'Viewed', 'Overdue', 'Partially Paid'].includes(inv.status))
    .reduce((sum, inv) => {
      const paymentsForInvoice = payments.filter(p => p.invoice_id === inv.id);
      const amountPaid = paymentsForInvoice.reduce((s, p) => s + p.amount, 0);
      return sum + (inv.amount_inc_gst - amountPaid);
    }, 0);
  const totalAmount = invoices.reduce((sum, inv) => sum + (inv.amount_inc_gst || 0), 0);
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 sm:w-24 sm:h-24 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4 sm:mb-8"></div>
          <p className="font-sans text-slate-700 text-base sm:text-xl font-semibold">Loading your invoices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 sm:mb-12 gap-4 sm:gap-8">
        <div className="w-full lg:w-auto">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-sans font-black text-blue-600 uppercase mb-1 sm:mb-2">
            Invoices
          </h1>
          <p className="font-sans text-slate-600 text-xs sm:text-sm font-semibold">
            Track payments and manage your billing
          </p>
        </div>
        
        <Button
          onClick={() => setShowNewInvoiceModal(true)}
          className="w-full lg:w-auto bg-blue-600 hover:scale-[1.02] text-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 px-3 sm:px-5 py-2 sm:py-2.5 font-sans font-black text-xs sm:text-sm shadow-lg transition-all duration-300">
          <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
          NEW INVOICE
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl shadow-sm border border-slate-200 bg-emerald-400/20 flex items-center justify-center">
              <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
            </div>
          </div>
          <p className="text-xs font-medium text-slate-600 mb-0.5">Total Paid</p>
          <p className="text-lg sm:text-xl font-sans font-bold text-slate-800">${paidAmount.toLocaleString()}</p>
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl shadow-sm border border-slate-200 bg-amber-400/20 flex items-center justify-center">
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
            </div>
          </div>
          <p className="text-xs font-medium text-slate-600 mb-0.5">Pending</p>
          <p className="text-lg sm:text-xl font-sans font-bold text-slate-800">${pendingAmount.toLocaleString()}</p>
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl shadow-sm border border-slate-200 bg-slate-400/20 flex items-center justify-center">
              <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" />
            </div>
          </div>
          <p className="text-xs font-medium text-slate-600 mb-0.5">Total Invoiced</p>
          <p className="text-lg sm:text-xl font-sans font-bold text-slate-800">${totalAmount.toLocaleString()}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 mb-8 sm:mb-12 p-4 sm:p-6 md:p-8 bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200">
        <div className="flex-1 relative">
          <Search className="absolute left-4 sm:left-6 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5 sm:w-6 sm:h-6" />
          <Input
            placeholder="Search by brand or invoice #"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 sm:pl-16 rounded-xl sm:rounded-2xl border-0 bg-white/80 shadow-sm border border-slate-200 font-sans text-sm sm:text-lg h-12 sm:h-16"
          />
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
          <Filter className="text-slate-400 w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 hidden sm:block" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full lg:w-64 rounded-xl sm:rounded-2xl border-0 bg-white/80 shadow-sm border border-slate-200 font-sans text-sm sm:text-lg h-12 sm:h-16">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Draft">Draft</SelectItem>
              <SelectItem value="Sent">Sent</SelectItem>
              <SelectItem value="Partially Paid">Partially Paid</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
              <SelectItem value="Overdue">Overdue</SelectItem>
              <SelectItem value="Viewed">Viewed</SelectItem>
              <SelectItem value="Disputed">Disputed</SelectItem>
              <SelectItem value="Cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Invoices List */}
      {filteredInvoices.length > 0 ? (
        <div className="space-y-4 sm:space-y-6">
          {filteredInvoices.map((invoice) => {
            const campaign = campaigns.find(c => c.id === invoice.campaign_id);
            const brand = brands.find(b => b.id === campaign?.brand_id);
            const paymentsForInvoice = payments.filter(p => p.invoice_id === invoice.id);
            const amountPaid = paymentsForInvoice.reduce((s, p) => s + p.amount, 0);
            const daysPending = getDaysPending(invoice);

            return (
              <div key={invoice.id} className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 p-4 sm:p-6 md:p-8 transition-all duration-300">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 sm:gap-6">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
                      <Link to={createPageUrl(`Invoice-Detail?id=${invoice.id}`)} className="text-lg sm:text-xl font-sans font-bold text-slate-800 hover:text-blue-600 transition-colors duration-300">
                        Invoice #{invoice.invoice_number || 'Draft'}
                      </Link>
                      <span className={`px-4 py-1.5 rounded-full text-sm ${getStatusColor(invoice.status)}`}>
                        {invoice.status}
                      </span>
                      {daysPending && ['Sent', 'Viewed', 'Overdue'].includes(invoice.status) && (
                        <span className="px-3 py-1 rounded-full text-xs bg-amber-100 text-amber-700 font-medium">
                          {daysPending} days pending
                        </span>
                      )}
                    </div>
                    
                    <p className="font-sans text-slate-600 font-semibold text-base mb-3">{brand?.name || 'Unknown Brand'}</p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 text-sm sm:text-base text-slate-700">
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500" />
                        <span className="font-semibold">${invoice.amount_inc_gst?.toLocaleString() || 0}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
                        <span>Due {format(new Date(invoice.due_date), 'MMM d, yyyy')}</span>
                      </div>
                      
                      {amountPaid > 0 && (
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500" />
                          <span>${amountPaid.toLocaleString()} paid</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto pt-4 lg:pt-0">
                    {/* Status Action Buttons */}
                    {invoice.status === 'Draft' && (
                      <Button 
                        onClick={(e) => { e.stopPropagation(); handleStatusUpdate(invoice.id, 'Sent'); }}
                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl sm:rounded-full font-sans font-bold px-4 py-2 text-xs sm:text-sm w-full"
                      >
                        Mark as Sent
                      </Button>
                    )}
                    
                    {['Sent', 'Viewed', 'Overdue', 'Partially Paid'].includes(invoice.status) && (
                      <Button 
                        onClick={(e) => { e.stopPropagation(); handleStatusUpdate(invoice.id, 'Paid'); }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl sm:rounded-full font-sans font-bold px-4 py-2 text-xs sm:text-sm w-full"
                      >
                        Mark as Paid
                      </Button>
                    )}
                    
                    <Link 
                      to={createPageUrl(`Invoice-Detail?id=${invoice.id}`)}
                      className="inline-flex items-center justify-center border-2 border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl sm:rounded-full font-sans font-bold px-4 py-2 text-xs sm:text-sm transition-colors w-full"
                      onClick={(e) => e.stopPropagation()} // Prevent parent div's click behavior if it were still a Link
                    >
                      VIEW
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8 sm:py-20">
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-16 max-w-3xl mx-auto">
            <DollarSign className="w-12 h-12 sm:w-24 sm:h-24 text-blue-600/50 mx-auto mb-4 sm:mb-8" />
            <h3 className="text-xl sm:text-4xl font-sans font-black text-slate-800 mb-3 sm:mb-6">NO INVOICES YET</h3>
            <p className="font-sans text-slate-600 mb-6 sm:mb-12 leading-relaxed text-sm sm:text-xl font-medium max-w-lg mx-auto">
              Create your first invoice to start tracking payments and managing your billing.
            </p>
            <Button
              onClick={() => setShowNewInvoiceModal(true)}
              className="bg-blue-600 hover:scale-[1.02] text-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 px-6 sm:px-10 py-3 sm:py-5 font-sans font-black text-sm sm:text-xl shadow-lg transition-all duration-300">
              <Plus className="w-5 h-5 sm:w-7 sm:h-7 mr-2 sm:mr-3" />
              CREATE FIRST INVOICE
            </Button>
          </div>
        </div>
      )}
      <NewInvoiceModal
        isOpen={showNewInvoiceModal}
        onClose={() => setShowNewInvoiceModal(false)}
        onSuccess={() => { setShowNewInvoiceModal(false); loadData(); }}
        campaigns={campaigns}
        brands={brands}
      />
    </div>
  );
}