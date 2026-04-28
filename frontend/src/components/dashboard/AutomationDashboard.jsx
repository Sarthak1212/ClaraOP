import React, { useState, useEffect } from 'react';
import { AlertTriangle, Clock, Shield, Send, CheckCircle, Plus } from 'lucide-react';
import { format, isBefore, addDays } from 'date-fns';
import { Button } from "@/components/ui/button";
import { AutomationEngine } from "../automation/AutomationEngine";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Campaign, Invoice, Deliverable, RightsLedger, Brand, User } from "@/api/api-client";

export default function AutomationDashboard({ onRefresh }) {
  const [overdueInvoices, setOverdueInvoices] = useState([]);
  const [expiringRights, setExpiringRights] = useState([]);
  const [dueSoonDeliverables, setDueSoonDeliverables] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAutomationData();
  }, []);

  const loadAutomationData = async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      if (!currentUser) throw new Error("User not found");

      // Load data for the current user only
      const [invoices, campaigns, brands, deliverables, rightsLedger] = await Promise.all([
        Invoice.filter({ created_by: currentUser.email }),
        Campaign.filter({ created_by: currentUser.email }),
        Brand.filter({ created_by: currentUser.email }),
        Deliverable.filter({ created_by: currentUser.email }),
        RightsLedger.filter({ created_by: currentUser.email })
      ]);
      
      const today = new Date();
      const overdue = invoices.filter(inv => 
        ['Sent', 'Partially Paid'].includes(inv.status) && 
        isBefore(new Date(inv.due_date), today)
      ).map(inv => {
        const campaign = campaigns.find(c => c.id === inv.campaign_id);
        const brand = brands.find(b => b.id === campaign?.brand_id);
        return { ...inv, campaign, brand };
      });
      
      setOverdueInvoices(overdue);

      // We can reuse the fetched rightsLedger data instead of calling the engine
      const expiring = rightsLedger
        .filter(r => !r.voided && r.end_date)
        .map(r => {
          const endDate = new Date(r.end_date);
          const daysToExpiry = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          return { ...r, days_to_expiry: daysToExpiry, is_expired: daysToExpiry < 0 };
        })
        .filter(r => r.days_to_expiry <= 30)
        .map(r => {
          const campaign = campaigns.find(c => c.id === r.campaign_id);
          const brand = brands.find(b => b.id === campaign?.brand_id);
          return { ...r, campaign, brand };
        });
      
      setExpiringRights(expiring);

      // Load due soon deliverables
      const nextWeek = addDays(today, 7);
      
      const dueSoon = deliverables.filter(d => {
        if (!d.due_date || d.status !== 'Planned') return false;
        const dueDate = new Date(d.due_date);
        return isBefore(today, dueDate) && isBefore(dueDate, nextWeek);
      }).map(d => {
        const campaign = campaigns.find(c => c.id === d.campaign_id);
        const brand = brands.find(b => b.id === campaign?.brand_id);
        return { ...d, campaign, brand };
      });
      
      setDueSoonDeliverables(dueSoon);
      
    } catch (error) {
      console.error('Error loading automation data:', error);
    }
    setIsLoading(false);
  };

  const handleSendReminder = async (invoiceId) => {
    // This would normally trigger the automation engine
    console.log('Send reminder for invoice:', invoiceId);
    onRefresh?.();
  };

  const handleCreateInvoice = async (campaignId) => {
    try {
      const result = await AutomationEngine.checkAndCreateInvoice(campaignId);
      if (result.success) {
        onRefresh?.();
      }
    } catch (error) {
      console.error('Error creating invoice:', error);
    }
  };

  const getDaysPending = (invoice) => {
    if (!invoice.sent_at) return null;
    const sentDate = new Date(invoice.sent_at);
    const today = new Date();
    return Math.floor((today - sentDate) / (1000 * 60 * 60 * 24));
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array(3).fill(0).map((_, i) => (
          <div key={i} className="bg-white/60 rounded-2xl shadow-sm p-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded mb-3 w-1/3"></div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Overdue Invoices */}
      {overdueInvoices.length > 0 && (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl shadow-sm p-4">
          <h3 className="text-sm font-bold text-blue-800 mb-3 flex items-center">
            <AlertTriangle className="w-4 h-4 mr-2" />
            Overdue Invoices ({overdueInvoices.length})
          </h3>
          
          <div className="space-y-2">
            {overdueInvoices.slice(0, 3).map((invoice) => {
              const daysPending = getDaysPending(invoice);
              
              return (
                <Link
                  key={invoice.id}
                  to={`${createPageUrl("Campaign-Detail")}?id=${invoice.campaign_id}`}
                  title="Click to view campaign details"
                  className="block"
                >
                  <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 text-sm">#{invoice.invoice_number}</p>
                      <p className="text-xs text-gray-600">{invoice.brand?.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-[10px] text-blue-600">
                          Due {format(new Date(invoice.due_date), 'MMM d, yyyy')}
                        </p>
                        {daysPending !== null && (
                          <span className="text-[10px] text-blue-600">
                            • {daysPending} days pending
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-800 text-sm">${invoice.amount_inc_gst?.toLocaleString()}</p>
                      <Button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSendReminder(invoice.id);
                        }}
                        size="sm"
                        variant="outline"
                        className="mt-1 text-blue-600 border-blue-200 hover:bg-blue-50 h-7 text-xs px-2"
                      >
                        <Send className="w-3 h-3 mr-1" />
                        Remind
                      </Button>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Expiring Rights */}
      {expiringRights.length > 0 && (
        <div className="bg-gradient-to-br from-yellow-50 to-amber-100 rounded-2xl shadow-sm p-4">
          <h3 className="text-sm font-bold text-amber-800 mb-3 flex items-center">
            <Shield className="w-4 h-4 mr-2" />
            Expiring Rights ({expiringRights.length})
          </h3>
          
          <div className="space-y-2">
            {expiringRights.slice(0, 3).map((rights) => (
              <Link
                key={rights.id}
                to={`${createPageUrl("Campaign-Detail")}?id=${rights.campaign_id}`}
                title="Click to view campaign details"
                className="block"
              >
                <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 text-sm">{rights.brand?.name}</p>
                    <p className="text-xs text-gray-600">{rights.usage_scope}</p>
                    <p className={`text-[10px] ${rights.is_expired ? 'text-blue-600' : 'text-amber-600'}`}>
                      {rights.is_expired ? 'Expired' : `${Math.abs(rights.days_to_expiry)} days`}
                    </p>
                  </div>
                  <div className="text-right">
                    <Button
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                      size="sm"
                      variant="outline"
                      className="text-amber-600 border-amber-200 hover:bg-amber-50 h-7 text-xs px-2"
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Renew
                    </Button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Due Soon Deliverables */}
      {dueSoonDeliverables.length > 0 && (
        <div className="bg-gradient-to-br from-blue-50 to-cyan-100 rounded-2xl shadow-sm p-4">
          <h3 className="text-sm font-bold text-blue-800 mb-3 flex items-center">
            <Clock className="w-4 h-4 mr-2" />
            Due This Week ({dueSoonDeliverables.length})
          </h3>
          
          <div className="space-y-2">
            {dueSoonDeliverables.slice(0, 3).map((deliverable) => (
              <Link
                key={deliverable.id}
                to={`${createPageUrl("Campaign-Detail")}?id=${deliverable.campaign_id}`}
                title="Click to view campaign and add proof"
                className="block"
              >
                <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 text-sm">{deliverable.type}</p>
                    <p className="text-xs text-gray-600">{deliverable.brand?.name}</p>
                    <p className="text-[10px] text-blue-600">
                      Due {format(new Date(deliverable.due_date), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <div className="text-right">
                    <Button
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                      size="sm"
                      variant="outline"
                      className="text-blue-600 border-blue-200 hover:bg-blue-50 h-7 text-xs px-2"
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Add Proof
                    </Button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* No items need attention */}
      {overdueInvoices.length === 0 && expiringRights.length === 0 && dueSoonDeliverables.length === 0 && (
        <div className="text-center py-8">
          <div className="bg-gradient-to-br from-green-50 to-emerald-100 rounded-2xl shadow-sm p-5">
            <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-green-800 mb-1">All Caught Up!</h3>
            <p className="text-green-600 text-xs">No items need immediate attention.</p>
          </div>
        </div>
      )}
    </div>
  );
}