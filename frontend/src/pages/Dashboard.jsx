import React, { useState, useEffect } from "react";
import { Plus, TrendingUp, Sparkles, Clock, DollarSign, CheckCircle, BarChart3, AlertCircle } from "lucide-react";

import StatsGrid from "../components/dashboard/StatsGrid";
import RecentActivity from "../components/dashboard/RecentActivity";
import UpcomingDeadlines from "../components/dashboard/UpcomingDeadlines";
import AutomationDashboard from "../components/dashboard/AutomationDashboard";
import CampaignCreateModal from "../components/campaigns/CampaignCreateModal";
import { Campaign, Deliverable, Invoice, RightsLedger, Brand, Payment, User } from "@/api/api-client";
import { differenceInDays } from "date-fns";

function PerformanceSummary({ campaigns, deliverables, invoices, payments }) {
  const completedDeliverables = deliverables.filter(d => d.status === 'Live');
  const deliveryTimes = completedDeliverables.map(d => {
    const campaign = campaigns.find(c => c.id === d.campaign_id);
    if (campaign?.kickoff_date && d.updated_date) {
      return differenceInDays(new Date(d.updated_date), new Date(campaign.kickoff_date));
    }
    return null;
  }).filter(t => t !== null && t >= 0);

  const avgDelivery = deliveryTimes.length > 0
    ? Math.round(deliveryTimes.reduce((a, b) => a + b, 0) / deliveryTimes.length)
    : null;

  const totalRevenue = invoices
    .filter(i => i.status === 'Paid')
    .reduce((sum, i) => sum + (i.amount_inc_gst || 0), 0);

  const completionRate = deliverables.length > 0
    ? Math.round((completedDeliverables.length / deliverables.length) * 100)
    : null;

  const pendingApprovals = campaigns.filter(c => c.status === 'Submitted').length;
  const overdueCampaigns = campaigns.filter(c => c.status === 'Active' && c.due_date && new Date(c.due_date) < new Date()).length;

  const items = [
    { label: "Avg Delivery Time", value: avgDelivery !== null ? `${avgDelivery} days` : "—", icon: Clock, color: "text-blue-600 bg-blue-50" },
    { label: "Total Revenue", value: `$${totalRevenue.toLocaleString()}`, icon: DollarSign, color: "text-green-600 bg-green-50" },
    { label: "Completion Rate", value: completionRate !== null ? `${completionRate}%` : "—", icon: CheckCircle, color: "text-emerald-600 bg-emerald-50" },
    { label: "Pending Approvals", value: pendingApprovals, icon: AlertCircle, color: pendingApprovals > 0 ? "text-amber-600 bg-amber-50" : "text-slate-400 bg-slate-50" },
    { label: "Overdue Campaigns", value: overdueCampaigns, icon: Clock, color: overdueCampaigns > 0 ? "text-red-600 bg-red-50" : "text-slate-400 bg-slate-50" },
  ];

  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Your Performance</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {items.map(item => (
          <div key={item.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center mb-2`}>
              <item.icon className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-500">{item.label}</p>
            <p className="text-lg font-bold text-slate-800">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [campaigns, setCampaigns] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [rightsLedger, setRightsLedger] = useState([]);
  const [brands, setBrands] = useState([]);
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Added: Fetch current user
      const currentUser = await User.me();
      if (!currentUser) {
        throw new Error("User not found or not authenticated.");
      }

      const [
        campaignsData, 
        deliverablesData, 
        invoicesData, 
        rightsData,
        brandsData,
        paymentsData
      ] = await Promise.all([
        // Modified: Apply user-specific filtering
        Campaign.filter({ created_by: currentUser.email }, '-created_date'),
        Deliverable.filter({ created_by: currentUser.email }, '-created_date'),
        Invoice.filter({ created_by: currentUser.email }, '-created_date'),
        RightsLedger.filter({ created_by: currentUser.email }, '-created_date'),
        Brand.filter({ created_by: currentUser.email }),
        Payment.filter({ created_by: currentUser.email }, '-created_date')
      ]);
      
      setCampaigns(campaignsData);
      setDeliverables(deliverablesData);
      setInvoices(invoicesData);
      setRightsLedger(rightsData);
      setBrands(brandsData);
      setPayments(paymentsData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Optionally handle specific errors, e.g., redirect to login if user not found
    }
    setIsLoading(false);
  };

  const handleCampaignCreated = (newCampaign) => {
    setShowCreateModal(false);
    loadData();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 sm:w-14 sm:h-14 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3 sm:mb-5"></div>
          <p className="font-sans text-gray-700 text-sm sm:text-base font-semibold">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:gap-4 lg:gap-5 mb-6 sm:mb-8">
        <div className="w-full">
          <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <h1 className="text-lg sm:text-xl lg:text-2xl font-sans font-black text-blue-600 leading-tight">
                    WELCOME BACK!
                  </h1>
                </div>
                <p className="font-sans text-slate-700 text-xs sm:text-sm font-semibold">
                  Here's what's happening with your brand partnerships
                </p>
              </div>

              <button
                onClick={() => setShowCreateModal(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg sm:rounded-xl shadow-sm border border-slate-200 hover:scale-[1.02] transition-all duration-300 font-sans font-bold text-xs sm:text-sm shadow-lg min-h-[36px]"
              >
                <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 flex-shrink-0" />
                NEW CAMPAIGN
              </button>
      </div>

      {/* Stats Grid */}
      <StatsGrid 
        campaigns={campaigns}
        invoices={invoices}
        rightsLedger={rightsLedger}
        payments={payments}
      />

      {/* Performance Summary */}
      <PerformanceSummary campaigns={campaigns} deliverables={deliverables} invoices={invoices} payments={payments} />

      {/* Automation Dashboard */}
      <div className="mb-6 sm:mb-8">
        <AutomationDashboard onRefresh={loadData} />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        <RecentActivity 
          campaigns={campaigns}
          deliverables={deliverables}
          invoices={invoices}
          brands={brands}
          payments={payments}
        />
        
        <UpcomingDeadlines 
          deliverables={deliverables}
          campaigns={campaigns}
          brands={brands}
        />
      </div>

      {/* Quick Actions */}
            {campaigns.length === 0 && (
              <div className="mt-6 text-center">
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6 max-w-xl mx-auto">
                  <TrendingUp className="w-8 h-8 sm:w-10 sm:h-10 text-blue-600 mx-auto mb-3" />
                  <h3 className="text-base sm:text-lg font-sans font-black text-gray-800 mb-2">READY TO GET STARTED?</h3>
                  <p className="font-sans text-gray-700 mb-4 leading-relaxed text-xs sm:text-sm font-medium max-w-sm mx-auto">
                    Create your first campaign to start tracking brand deals and managing deliverables.
                  </p>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-xl shadow-sm border border-slate-200 hover:scale-[1.02] transition-all duration-300 font-sans font-bold text-xs sm:text-sm shadow-lg"
                  >
                    <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-2 flex-shrink-0" />
                    CREATE YOUR FIRST CAMPAIGN
                  </button>
                </div>
              </div>
            )}

      {/* Campaign Create Modal */}
      <CampaignCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCampaignCreated}
      />
    </div>
  );
}