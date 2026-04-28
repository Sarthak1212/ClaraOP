import React, { useState, useEffect } from 'react';
import { ArrowLeft, DollarSign, FileText, Shield, Plus, AlertTriangle, Calendar, User as UserIcon, Building2, CheckCircle2, Clock, Hash } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import DeliverableCreateModal from '../components/deliverables/DeliverableCreateModal';
import ProofUpload from '../components/deliverables/ProofUpload';
import RightsCreateModal from '../components/rights/RightsCreateModal';
import { Campaign, Brand, Creator, Deliverable, Invoice, RightsLedger, Payment, User, CreatorPayment, CampaignNote, Notifications } from "@/api/api-client";
import { toast } from "@/components/ui/use-toast";

export default function CampaignDetail() {
  const [data, setData] = useState({
    campaign: null,
    brand: null,
    creator: null,
    deliverables: [],
    invoices: [],
    rightsLedger: [],
    payments: [],
  });
  const [currentUser, setCurrentUser] = useState(null);
  const [creatorPayments, setCreatorPayments] = useState([]);
  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payReference, setPayReference] = useState('');
  const [payCommission, setPayCommission] = useState('0');
  const [isPayingCreator, setIsPayingCreator] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [showDeliverableModal, setShowDeliverableModal] = useState(false);
  const [showRightsModal, setShowRightsModal] = useState(false);
  
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [campaignNotes, setCampaignNotes] = useState([]);
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [noteType, setNoteType] = useState('message');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let isMounted = true;
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');

    const loadCampaign = async (campaignId) => {
      setIsLoading(true);
      setError(null);
      try {
        const currentUser = await User.me();
        if (!currentUser?.email) throw new Error("Authentication required");

        const campaignData = await Campaign.get(campaignId);
        if (!campaignData || campaignData.created_by !== currentUser.email) {
          throw new Error("Campaign not found or access denied");
        }

        const [deliverablesData, brandData, creatorData, invoicesData, rightsData, paymentsData] = await Promise.all([
          Deliverable.filter({ campaign_id: campaignId, created_by: currentUser.email }),
          campaignData.brand_id ? Brand.filter({ id: campaignData.brand_id }).then(brands => brands[0] || null).catch(() => null) : null,
          campaignData.creator_id ? Creator.filter({ id: campaignData.creator_id }).then(creators => creators[0] || null).catch(() => null) : null,
          Invoice.filter({ campaign_id: campaignId, created_by: currentUser.email }),
          RightsLedger.filter({ campaign_id: campaignId, created_by: currentUser.email }),
          Payment.filter({ campaign_id: campaignId, created_by: currentUser.email })
        ]);

        if (isMounted) {
          setData({
            campaign: campaignData,
            brand: brandData,
            creator: creatorData,
            deliverables: deliverablesData,
            invoices: invoicesData,
            rightsLedger: rightsData,
            payments: paymentsData
          });
        }
      } catch (err) {
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    
    if (id) {
      loadCampaign(id);
    } else {
      setError("No campaign ID provided.");
      setIsLoading(false);
    }

    return () => { isMounted = false; };
  }, []);

  const refreshData = () => {
    if (data.campaign?.id) {
      // Re-trigger useEffect logic by re-calling load function
      // A more direct re-fetch would be ideal if the hook was refactored
      const reloader = async () => {
        setIsLoading(true);
        const currentUser = await User.me();
        const campaignData = await Campaign.get(data.campaign.id);
        const [deliverablesData, brandData, creatorData, invoicesData, rightsData, paymentsData] = await Promise.all([
          Deliverable.filter({ campaign_id: data.campaign.id, created_by: currentUser.email }),
          campaignData.brand_id ? Brand.get(campaignData.brand_id).catch(() => null) : null,
          campaignData.creator_id ? Creator.get(campaignData.creator_id).catch(() => null) : null,
          Invoice.filter({ campaign_id: data.campaign.id, created_by: currentUser.email }),
          RightsLedger.filter({ campaign_id: data.campaign.id, created_by: currentUser.email }),
          Payment.filter({ campaign_id: data.campaign.id, created_by: currentUser.email })
        ]);
        setData({ campaign: campaignData, brand: brandData, creator: creatorData, deliverables: deliverablesData, invoices: invoicesData, rightsLedger: rightsData, payments: paymentsData });
        setCurrentUser(currentUser);
        if (campaignData.creator_id) {
          CreatorPayment.filter({ campaign_id: data.campaign.id, creator_id: campaignData.creator_id }).then(setCreatorPayments).catch(() => {});
        }
        setIsLoading(false);
      };
      reloader();
    }
  };

  const handleDeliverableCreated = () => {
    setShowDeliverableModal(false);
    refreshData();
  };

  const handleRightsCreated = () => {
    setShowRightsModal(false);
    refreshData();
  };

  // Smart blocking logic
  const getProofStatus = () => {
    if (!data.deliverables || data.deliverables.length === 0) return 'none';
    
    const deliverablesWithProof = data.deliverables.filter(d => {
      const hasPostUrl = d.post_url && d.post_url.trim() !== '';
      const hasProofFiles = d.proof_files && Array.isArray(d.proof_files) && d.proof_files.length > 0;
      return hasPostUrl || hasProofFiles;
    });
    
    if (deliverablesWithProof.length === 0) return 'none';
    if (deliverablesWithProof.length === data.deliverables.length) return 'complete';
    return 'partial';
  };

  const getRightsStatus = () => {
    if (!data.rightsLedger || data.rightsLedger.length === 0) return 'none';
    return 'complete'; // If any rights are logged, consider it complete
  };

  const shouldBlockInvoiceCreation = () => {
    if (!data.campaign) return false;
    
    const proofStatus = getProofStatus();
    const rightsStatus = getRightsStatus();
    
    // If proof blocking is enabled and proof is not complete
    if (data.campaign.auto_block_invoicing_until_proof && proofStatus !== 'complete') {
      return true;
    }
    
    // If rights blocking is enabled and rights are not complete
    if (data.campaign.auto_block_invoicing_until_rights && rightsStatus !== 'complete') {
      return true;
    }
    
    return false;
  };

  const getBlockingTooltip = () => {
    if (!data.campaign) return '';
    
    const proofStatus = getProofStatus();
    const rightsStatus = getRightsStatus();
    const reasons = [];
    
    if (data.campaign.auto_block_invoicing_until_proof && proofStatus !== 'complete') {
      reasons.push('proof submission');
    }
    
    if (data.campaign.auto_block_invoicing_until_rights && rightsStatus !== 'complete') {
      reasons.push('rights logging');
    }
    
    if (reasons.length > 0) {
      return `Invoice creation is blocked until ${reasons.join(' and ')} ${reasons.length > 1 ? 'are' : 'is'} complete.`;
    }
    
    return '';
  };

  const handleCreateInvoice = async () => {
    if (isCreatingInvoice || shouldBlockInvoiceCreation()) return;
    
    setIsCreatingInvoice(true);
    setSuccessMessage('');
    
    try {
      const invoiceData = {
        campaign_id: data.campaign.id,
        issue_date: format(new Date(), 'yyyy-MM-dd'),
        due_date: format(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
        amount_ex_gst: data.campaign.total_fee_agreed || 0,
        gst_amount: Math.round((data.campaign.total_fee_agreed || 0) * (data.campaign.gst_percent || 10) / 100 * 100) / 100,
        amount_inc_gst: Math.round((data.campaign.total_fee_agreed || 0) * (1 + (data.campaign.gst_percent || 10) / 100) * 100) / 100,
        status: 'Draft',
        can_send: true,
        reminder_count: 0
      };
      
      const existingInvoices = await Invoice.list();
      invoiceData.invoice_number = `INV-${String(existingInvoices.length + 1).padStart(4, '0')}`;
      
      const newInvoice = await Invoice.create(invoiceData);
      setSuccessMessage(`Invoice #${newInvoice.invoice_number} created successfully`);
      setTimeout(() => setSuccessMessage(''), 5000);
      refreshData();
      
    } catch (error) {
      setSuccessMessage(`Error: ${error.message}`);
      setTimeout(() => setSuccessMessage(''), 5000);
    }
    
    setIsCreatingInvoice(false);
  };

  const getStatusColor = (status) => {
    const colors = {
      Draft: 'bg-gray-100 text-gray-700',
      Active: 'bg-blue-100 text-blue-700',
      Delivered: 'bg-indigo-100 text-indigo-700',
      Invoiced: 'bg-purple-100 text-purple-700',
      Paid: 'bg-green-100 text-green-700',
      Overdue: 'bg-blue-100 text-red-700',
      Closed: 'bg-gray-100 text-gray-700'
    };
    return colors[status] || colors.Draft;
  };
  
  const handleStatusTransition = async (newStatus, message) => {
    try {
      await Campaign.update(campaign.id, { status: newStatus });
      await CampaignNote.create({
        campaign_id: campaign.id,
        user_id: currentUser.id,
        user_name: currentUser.full_name || currentUser.email,
        user_role: currentUser.role,
        type: 'status_change',
        content: message,
      });
      // Notify relevant party
      if (creator && ['Pending Confirmation', 'Revision Requested'].includes(newStatus)) {
        const creatorUser = await User.list().then(users => users.find(u => u.email === creator.email));
        if (creatorUser) {
          await Notifications.send({ recipient_user_id: creatorUser.id, type: newStatus === 'Revision Requested' ? 'revision_requested' : 'campaign_assigned', title: `Campaign "${campaign.title}" — ${newStatus}`, message, link: `/Campaign-Detail?id=${campaign.id}`, send_email: true });
        }
      }
      if (['Submitted', 'Confirmed'].includes(newStatus)) {
        // Notify agency/owner
        const ownerUser = await User.list().then(users => users.find(u => u.email === campaign.created_by));
        if (ownerUser && ownerUser.id !== currentUser.id) {
          await Notifications.send({ recipient_user_id: ownerUser.id, type: newStatus === 'Submitted' ? 'deliverable_submitted' : 'general', title: `Campaign "${campaign.title}" — ${newStatus}`, message, link: `/Campaign-Detail?id=${campaign.id}`, send_email: true });
        }
      }
      toast({ title: "Status updated", description: `Campaign is now "${newStatus}"` });
      refreshData();
      loadNotes();
    } catch (err) {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    }
  };

  const handleAddNote = async () => {
    try {
      await CampaignNote.create({
        campaign_id: campaign.id,
        user_id: currentUser.id,
        user_name: currentUser.full_name || currentUser.email,
        user_role: currentUser.role,
        type: noteType,
        content: noteContent,
      });
      if (noteType === 'revision') {
        await Campaign.update(campaign.id, { status: 'Revision Requested' });
        // Notify creator
        if (creator) {
          const creatorUser = await User.list().then(users => users.find(u => u.email === creator.email));
          if (creatorUser) {
            await Notifications.send({ recipient_user_id: creatorUser.id, type: 'revision_requested', title: `Revision requested: "${campaign.title}"`, message: noteContent, link: `/Campaign-Detail?id=${campaign.id}`, send_email: true });
          }
        }
      }
      setNoteContent('');
      setShowNoteInput(false);
      loadNotes();
      if (noteType === 'revision') refreshData();
    } catch (err) {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    }
  };

  const loadNotes = async () => {
    if (!data.campaign?.id) return;
    try {
      const notes = await CampaignNote.filter({ campaign_id: data.campaign.id });
      setCampaignNotes(notes);
    } catch (e) { console.error('Failed to load notes:', e); }
  };

  useEffect(() => { if (data.campaign?.id) loadNotes(); }, [data.campaign?.id]);

  const handlePayCreator = async () => {
    setIsPayingCreator(true);
    try {
      const gross = parseFloat(payAmount);
      const commPct = parseFloat(payCommission) || 0;
      const commAmt = Math.round(gross * commPct) / 100;
      const net = gross - commAmt;
      await CreatorPayment.create({
        creator_id: creator.id,
        campaign_id: campaign.id,
        amount: gross,
        commission_percent: commPct,
        commission_amount: commAmt,
        net_amount: net,
        currency: campaign.currency || 'AUD',
        status: 'Paid',
        reference: payReference,
        paid_at: new Date().toISOString(),
      });
      toast({ title: "Payment recorded", description: `$${net.toLocaleString()} paid to ${creator.display_name} (${commPct}% commission deducted)` });
      setShowPayForm(false);
      setPayAmount('');
      setPayReference('');
      setPayCommission('0');
      CreatorPayment.filter({ campaign_id: campaign.id, creator_id: creator.id }).then(setCreatorPayments).catch(() => {});
    } catch (err) {
      toast({ title: "Payment failed", description: err.message, variant: "destructive" });
    }
    setIsPayingCreator(false);
  };

  const { campaign, brand, creator, deliverables, invoices, rightsLedger } = data;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading campaign details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto text-center py-16">
        <AlertTriangle className="w-16 h-16 text-blue-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Error</h2>
        <p className="text-gray-600">{error}</p>
        <Link to={createPageUrl("Campaigns")} className="text-purple-600 hover:underline mt-4 block">
          Return to Campaigns
        </Link>
      </div>
    );
  }

  if (!campaign) return null; // Or a more specific "not found" component

  return (
    <div className="max-w-7xl mx-auto">
      {successMessage && (
        <div className={`mb-6 p-4 rounded-2xl ${successMessage.includes('Error') ? 'bg-blue-100 border-blue-300' : 'bg-green-100 border-green-300'}`}>
          <p className={successMessage.includes('Error') ? 'text-red-800' : 'text-green-800'}>{successMessage}</p>
        </div>
      )}

      <div className="flex items-center gap-4 mb-8">
        <Link to={createPageUrl("Campaigns")} className="w-12 h-12 rounded-2xl shadow-sm bg-white/80 flex items-center justify-center text-purple-600 hover:scale-[1.05] transition-all">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-x-3 gap-y-1 mb-2">
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">{campaign.title}</h1>
            <Badge className={`${getStatusColor(campaign.status)} px-3 py-1 rounded-full`}>{campaign.status}</Badge>
          </div>
          <p className="text-purple-600 font-medium">
            {brand?.name || 'Unknown Brand'} • {creator?.display_name || 'Unknown Creator'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-green-100 to-emerald-200 rounded-3xl shadow-sm p-6">
          <p className="text-sm font-medium text-gray-600 mb-1">Total Fee</p>
          <p className="text-2xl font-bold text-green-700">${campaign.total_fee_agreed?.toLocaleString()}</p>
        </div>
        <div className="bg-gradient-to-br from-blue-100 to-cyan-200 rounded-3xl shadow-sm p-6">
          <p className="text-sm font-medium text-gray-600 mb-1">Due Date</p>
          <p className="text-2xl font-bold text-blue-700">{campaign.due_date ? format(new Date(campaign.due_date), 'MMM d') : 'Not set'}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-100 to-pink-200 rounded-3xl shadow-sm p-6">
          <p className="text-sm font-medium text-gray-600 mb-1">Deliverables</p>
          <p className="text-2xl font-bold text-purple-700">{deliverables.length}</p>
        </div>
      </div>

      <Tabs defaultValue="deliverables" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 bg-white/60 shadow-sm rounded-2xl p-1">
          <TabsTrigger value="overview" className="rounded-xl">Overview</TabsTrigger>
          <TabsTrigger value="negotiation" className="rounded-xl">Negotiation</TabsTrigger>
          <TabsTrigger value="deliverables" className="rounded-xl">Deliverables</TabsTrigger>
          <TabsTrigger value="invoices" className="rounded-xl">Invoices</TabsTrigger>
          <TabsTrigger value="rights" className="rounded-xl">Rights</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Campaign Details */}
            <div className="bg-white/80 rounded-3xl shadow-sm p-6 space-y-4">
              <h3 className="text-lg font-bold text-gray-800 font-sans">Campaign Details</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-sans">Brand</p>
                    <p className="font-semibold text-gray-800">{brand?.name || '—'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-pink-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <UserIcon className="w-4 h-4 text-pink-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-sans">Creator</p>
                    <p className="font-semibold text-gray-800">{creator?.display_name || '—'}</p>
                  </div>
                </div>
                {campaign.po_number && (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Hash className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-sans">PO Number</p>
                      <p className="font-semibold text-gray-800">{campaign.po_number}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-sans">Kickoff → Due</p>
                    <p className="font-semibold text-gray-800">
                      {campaign.kickoff_date ? format(new Date(campaign.kickoff_date), 'MMM d, yyyy') : '—'} → {campaign.due_date ? format(new Date(campaign.due_date), 'MMM d, yyyy') : '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <DollarSign className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-sans">Fee ({campaign.currency || 'AUD'})</p>
                    <p className="font-semibold text-gray-800">
                      ${campaign.total_fee_agreed?.toLocaleString() || '0'} ex GST
                      {campaign.gst_percent ? ` + ${campaign.gst_percent}% GST` : ''}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Readiness Checklist */}
            <div className="bg-white/80 rounded-3xl shadow-sm p-6 space-y-4">
              <h3 className="text-lg font-bold text-gray-800 font-sans">Readiness Checklist</h3>
              <div className="space-y-3">
                {[
                  { label: 'Deliverables added', done: deliverables.length > 0, count: deliverables.length },
                  { label: 'Proof submitted', done: getProofStatus() === 'complete', partial: getProofStatus() === 'partial' },
                  { label: 'Rights logged', done: getRightsStatus() === 'complete' },
                  { label: 'Invoice raised', done: invoices.length > 0, count: invoices.length },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${item.done ? 'bg-green-100' : item.partial ? 'bg-amber-100' : 'bg-gray-100'}`}>
                      {item.done ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      ) : item.partial ? (
                        <Clock className="w-4 h-4 text-amber-500" />
                      ) : (
                        <div className="w-2 h-2 rounded-full bg-gray-400" />
                      )}
                    </div>
                    <span className={`text-sm font-sans ${item.done ? 'text-gray-800 font-semibold' : 'text-gray-500'}`}>
                      {item.label}{item.count != null && item.count > 0 ? ` (${item.count})` : ''}
                    </span>
                  </div>
                ))}
              </div>

              {/* Invoice block status */}
              {shouldBlockInvoiceCreation() && (
                <div className="mt-4 bg-amber-50 border border-amber-200 rounded-2xl p-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <p className="text-amber-800 text-sm font-medium">{getBlockingTooltip()}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Pay Creator (Agency) */}
            {creator && currentUser?.role === 'agency' && (
              <div className="bg-white/80 rounded-3xl shadow-sm p-6 space-y-4">
                <h3 className="text-lg font-bold text-gray-800 font-sans">Pay Creator</h3>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-pink-100 rounded-xl flex items-center justify-center">
                    <UserIcon className="w-4 h-4 text-pink-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{creator.display_name}</p>
                    <p className="text-xs text-gray-500">{creator.email}</p>
                  </div>
                </div>
                {creatorPayments.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {creatorPayments.map(p => (
                      <div key={p.id} className="flex items-center justify-between bg-green-50 rounded-lg px-3 py-2 text-sm">
                        <span className="text-green-800 font-medium">${p.amount?.toLocaleString()} — {p.status}</span>
                        <span className="text-green-600 text-xs">{p.paid_at ? format(new Date(p.paid_at), 'MMM d, yyyy') : 'Pending'}</span>
                      </div>
                    ))}
                  </div>
                )}
                {!showPayForm ? (
                  <Button onClick={() => setShowPayForm(true)} className="w-full bg-green-600 hover:bg-green-700 text-white">
                    <DollarSign className="w-4 h-4 mr-2" /> Record Payment to Creator
                  </Button>
                ) : (
                  <div className="space-y-3 border border-slate-200 rounded-xl p-4">
                    <div>
                      <label className="text-xs font-medium text-slate-600">Gross Amount ({campaign.currency || 'AUD'})</label>
                      <input type="number" value={payAmount} onChange={e => setPayAmount(e.target.value)} placeholder="0.00" className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">Commission / Management Fee (%)</label>
                      <input type="number" value={payCommission} onChange={e => setPayCommission(e.target.value)} placeholder="0" min="0" max="100" className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                    </div>
                    {payAmount && parseFloat(payAmount) > 0 && (
                      <div className="bg-slate-50 rounded-lg p-3 text-xs space-y-1">
                        <div className="flex justify-between"><span className="text-slate-500">Gross</span><span className="font-medium">${parseFloat(payAmount).toLocaleString()}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Commission ({payCommission || 0}%)</span><span className="font-medium text-amber-600">-${(Math.round(parseFloat(payAmount) * (parseFloat(payCommission) || 0)) / 100).toLocaleString()}</span></div>
                        <div className="flex justify-between border-t border-slate-200 pt-1"><span className="text-slate-700 font-medium">Net to Creator</span><span className="font-bold text-green-700">${(parseFloat(payAmount) - Math.round(parseFloat(payAmount) * (parseFloat(payCommission) || 0)) / 100).toLocaleString()}</span></div>
                      </div>
                    )}
                    <div>
                      <label className="text-xs font-medium text-slate-600">Reference / Notes</label>
                      <input type="text" value={payReference} onChange={e => setPayReference(e.target.value)} placeholder="Bank transfer ref..." className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handlePayCreator} disabled={isPayingCreator || !payAmount} className="flex-1 bg-green-600 hover:bg-green-700 text-white">
                        {isPayingCreator ? 'Processing...' : 'Confirm Payment'}
                      </Button>
                      <Button variant="outline" onClick={() => setShowPayForm(false)}>Cancel</Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Negotiation Tab */}
        <TabsContent value="negotiation" className="space-y-6">
          {/* Workflow Actions */}
          <div className="bg-white rounded-2xl shadow-sm p-5 space-y-4">
            <h3 className="text-lg font-bold text-gray-800">Campaign Workflow</h3>
            <div className="flex items-center gap-2 flex-wrap">
              {campaign.status === 'Draft' && (
                <Button onClick={() => handleStatusTransition('Pending Confirmation', 'Campaign sent for creator confirmation')} className="bg-blue-600 hover:bg-blue-700 text-white">
                  Send for Confirmation
                </Button>
              )}
              {campaign.status === 'Pending Confirmation' && currentUser?.role !== 'creator' && (
                <span className="text-sm text-amber-600 font-medium">Waiting for creator to confirm...</span>
              )}
              {campaign.status === 'Pending Confirmation' && currentUser?.role === 'creator' && (
                <>
                  <Button onClick={() => handleStatusTransition('Confirmed', 'Creator confirmed campaign terms')} className="bg-green-600 hover:bg-green-700 text-white">
                    Confirm & Accept
                  </Button>
                  <Button variant="outline" onClick={() => { setNoteType('revision'); setShowNoteInput(true); }} className="text-amber-600 border-amber-300">
                    Request Changes
                  </Button>
                </>
              )}
              {campaign.status === 'Confirmed' && (
                <Button onClick={() => handleStatusTransition('Active', 'Campaign execution started')} className="bg-blue-600 hover:bg-blue-700 text-white">
                  Start Execution
                </Button>
              )}
              {campaign.status === 'Active' && currentUser?.role === 'creator' && (
                <Button onClick={() => handleStatusTransition('Submitted', 'Deliverables submitted for review')} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  Submit for Review
                </Button>
              )}
              {campaign.status === 'Submitted' && currentUser?.role !== 'creator' && (
                <>
                  <Button onClick={() => handleStatusTransition('Completed', 'Deliverables approved')} className="bg-green-600 hover:bg-green-700 text-white">
                    Approve & Complete
                  </Button>
                  <Button variant="outline" onClick={() => { setNoteType('revision'); setShowNoteInput(true); }} className="text-amber-600 border-amber-300">
                    Request Revision
                  </Button>
                </>
              )}
              {campaign.status === 'Revision Requested' && currentUser?.role === 'creator' && (
                <Button onClick={() => handleStatusTransition('Submitted', 'Revised deliverables resubmitted')} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  Resubmit for Review
                </Button>
              )}
              <Badge className="ml-auto">{campaign.status}</Badge>
            </div>
          </div>

          {/* Add Note / Message */}
          <div className="bg-white rounded-2xl shadow-sm p-5 space-y-3">
            <h3 className="text-base font-bold text-gray-800">Messages & Revisions</h3>
            {!showNoteInput ? (
              <Button variant="outline" onClick={() => { setNoteType('message'); setShowNoteInput(true); }} size="sm">
                Add Message
              </Button>
            ) : (
              <div className="space-y-2">
                <textarea
                  value={noteContent}
                  onChange={e => setNoteContent(e.target.value)}
                  placeholder={noteType === 'revision' ? 'Describe what needs to change...' : 'Type your message...'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm min-h-[80px]"
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleAddNote} disabled={!noteContent.trim()} className="bg-blue-600 hover:bg-blue-700 text-white">
                    {noteType === 'revision' ? 'Send Revision Request' : 'Send Message'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setShowNoteInput(false); setNoteContent(''); }}>Cancel</Button>
                </div>
              </div>
            )}

            {/* Notes History */}
            <div className="space-y-3 mt-4">
              {campaignNotes.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">No messages yet.</p>
              ) : campaignNotes.map(note => (
                <div key={note.id} className={`rounded-lg p-3 text-sm ${note.type === 'revision' ? 'bg-amber-50 border border-amber-200' : note.type === 'status_change' ? 'bg-blue-50 border border-blue-200' : 'bg-slate-50 border border-slate-200'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-slate-700">{note.user_name || 'System'}</span>
                    <span className="text-xs text-slate-400">{note.created_date ? format(new Date(note.created_date), 'MMM d, h:mm a') : ''}</span>
                  </div>
                  <p className="text-slate-600">{note.content}</p>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="deliverables" className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-800">Deliverables</h3>
            <Button onClick={() => setShowDeliverableModal(true)} className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-2xl shadow-sm">
              <Plus className="w-4 h-4 mr-2" /> Add Deliverable
            </Button>
          </div>
          {deliverables.length > 0 ? (
            <div className="space-y-4">
              {deliverables.map((d) => <ProofUpload key={d.id} deliverable={d} onUpdate={refreshData} />)}
            </div>
          ) : (
            <div className="text-center py-12 bg-gradient-to-br from-white/80 to-purple-50/40 rounded-3xl shadow-sm">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No deliverables yet.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="invoices" className="space-y-6">
          <div className="flex justify-between items-center">
             <h3 className="text-lg font-bold text-gray-800">Invoices</h3>
             <div className="relative">
              <Button 
                onClick={handleCreateInvoice} 
                disabled={isCreatingInvoice || shouldBlockInvoiceCreation()}
                className={`bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-2xl shadow-sm ${shouldBlockInvoiceCreation() ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={shouldBlockInvoiceCreation() ? getBlockingTooltip() : ''}
              >
                {isCreatingInvoice ? 'Creating...' : 'Create Invoice'}
              </Button>
            </div>
          </div>
          
          {shouldBlockInvoiceCreation() && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <p className="text-amber-800 font-medium">Invoice Creation Blocked</p>
              </div>
              <p className="text-amber-700 text-sm mt-1">{getBlockingTooltip()}</p>
              <div className="mt-3 flex gap-4 text-sm">
                <span className={`flex items-center gap-1 ${getProofStatus() === 'complete' ? 'text-green-600' : 'text-amber-600'}`}>
                  Proof: {getProofStatus() === 'complete' ? '✓ Complete' : getProofStatus() === 'partial' ? '⚠ Partial' : '✗ None'}
                </span>
                <span className={`flex items-center gap-1 ${getRightsStatus() === 'complete' ? 'text-green-600' : 'text-amber-600'}`}>
                  Rights: {getRightsStatus() === 'complete' ? '✓ Complete' : '✗ None'}
                </span>
              </div>
            </div>
          )}

          {invoices.length > 0 ? (
             <div className="space-y-4">
               {invoices.map((invoice) => (
                 <div key={invoice.id} className="bg-gradient-to-br from-white/80 to-purple-50/40 rounded-3xl shadow-sm p-6">
                   <div className="flex justify-between items-start">
                     <div>
                       <p className="font-bold text-gray-800">#{invoice.invoice_number}</p>
                       <p className="text-sm text-gray-600">Issued: {format(new Date(invoice.issue_date), 'MMM d, yyyy')}</p>
                       <p className="text-sm text-gray-600">Due: {format(new Date(invoice.due_date), 'MMM d, yyyy')}</p>
                       <Badge className={`${getStatusColor(invoice.status)} px-3 py-1 rounded-full mt-2`}>
                         {invoice.status}
                       </Badge>
                     </div>
                     <div className="text-right">
                       <p className="font-bold text-gray-800 text-xl">${invoice.amount_inc_gst?.toLocaleString()}</p>
                       <p className="text-sm text-gray-600">inc. GST</p>
                     </div>
                   </div>
                 </div>
               ))}
             </div>
           ) : (
             <div className="text-center py-12 bg-gradient-to-br from-white/80 to-purple-50/40 rounded-3xl shadow-sm">
               <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
               <p className="text-gray-600">No invoices yet.</p>
             </div>
           )}
        </TabsContent>

        <TabsContent value="rights" className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-800">Usage Rights</h3>
            <Button onClick={() => setShowRightsModal(true)} className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-2xl shadow-sm">
              <Plus className="w-4 h-4 mr-2" /> Log Rights
            </Button>
          </div>
          {rightsLedger.length > 0 ? (
            <div className="space-y-4">
              {rightsLedger.map((r) => {
                const endDate = new Date(r.end_date);
                const daysLeft = differenceInDays(endDate, new Date());
                const isExpired = daysLeft < 0;

                return (
                  <div key={r.id} className="bg-gradient-to-br from-white/80 to-purple-50/40 rounded-3xl shadow-sm p-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-gray-800">{r.title}</p>
                        <p className="text-sm text-gray-600">Scope: {r.scope_of_use} {r.scope_of_use === 'Custom' ? `(${r.scope_custom_text})` : ''}</p>
                        <p className="text-sm text-gray-600">Geography: {r.geography?.join(', ')}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-medium ${isExpired ? 'text-blue-600' : 'text-gray-700'}`}>
                          Expires: {format(endDate, 'MMM d, yyyy')}
                        </p>
                        <Badge variant={isExpired ? "destructive" : "outline"} className={isExpired ? "bg-blue-100 text-red-800" : "bg-gray-100 text-gray-800"}>
                          {isExpired ? `Expired ${Math.abs(daysLeft)} days ago` : `${daysLeft} days left`}
                        </Badge>
                      </div>
                    </div>
                    {r.notes && <p className="text-sm text-gray-500 mt-2 pt-2 border-t border-gray-200">{r.notes}</p>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-gradient-to-br from-white/80 to-purple-50/40 rounded-3xl shadow-sm">
              <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No usage rights logged yet.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
      
      {campaign && (
        <>
          <DeliverableCreateModal isOpen={showDeliverableModal} onClose={() => setShowDeliverableModal(false)} onSuccess={handleDeliverableCreated} campaignId={campaign.id} />
          <RightsCreateModal 
            isOpen={showRightsModal} 
            onClose={() => setShowRightsModal(false)} 
            onSuccess={handleRightsCreated} 
            campaigns={[campaign]} 
            deliverables={deliverables} 
            brands={[brand].filter(Boolean)} 
          />
        </>
      )}
    </div>
  );
}