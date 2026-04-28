import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format, isBefore } from 'date-fns';
import { Calendar, CheckCircle, DollarSign, AlertCircle } from 'lucide-react';

export default function RecentActivity({ campaigns, deliverables, invoices, brands, payments }) {
  const activities = [];
  
  // Add recent deliverable submissions
  deliverables?.filter(d => d.status === 'Submitted' || d.status === 'Approved').slice(0, 3).forEach(d => {
    const campaign = campaigns?.find(c => c.id === d.campaign_id);
    if (!campaign) return; // Skip if campaign not found
    const brand = brands?.find(b => b.id === campaign?.brand_id);
    activities.push({
      type: 'submission',
      title: 'DELIVERABLE SUBMITTED',
      description: `${d.type} for ${brand?.name || 'Campaign'}`,
      date: d.updated_date,
      icon: CheckCircle,
      gradient: 'from-blue-500 to-indigo-600',
      campaign_id: campaign.id
    });
  });

  // Add recent payments
  payments?.slice(0, 3).forEach(p => {
    const invoice = invoices?.find(i => i.id === p.invoice_id);
    if (!invoice) return; // Skip if invoice not found
    const campaign = campaigns?.find(c => c.id === invoice?.campaign_id);
    if (!campaign) return; // Skip if campaign not found
    const brand = brands?.find(b => b.id === campaign?.brand_id);
    activities.push({
      type: 'payment',
      title: 'PAYMENT RECEIVED',
      description: `$${p.amount.toLocaleString()} from ${brand?.name || 'Campaign'}`,
      date: p.received_at,
      icon: DollarSign,
      gradient: 'from-emerald-500 to-emerald-600',
      campaign_id: campaign.id
    });
  });

  // Add overdue deliverables
  const today = new Date();
  deliverables?.filter(d => d.status === 'Planned' && d.due_date && isBefore(new Date(d.due_date), today)).slice(0, 2).forEach(d => {
    const campaign = campaigns?.find(c => c.id === d.campaign_id);
    if (!campaign) return; // Skip if campaign not found
    const brand = brands?.find(b => b.id === campaign?.brand_id);
    activities.push({
      type: 'overdue',
      title: 'DELIVERABLE OVERDUE',
      description: `${d.type} for ${brand?.name || 'Campaign'}`,
      date: d.due_date,
      icon: AlertCircle,
      gradient: 'from-blue-600 to-blue-700',
      campaign_id: campaign.id
    });
  });

  // Sort by date and take most recent
  const sortedActivities = activities
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 6);

  const ActivityWrapper = ({ activity, children }) => {
    if (activity.campaign_id) {
      return (
        <Link to={`${createPageUrl("Campaign-Detail")}?id=${activity.campaign_id}`} title="Click to view campaign details">
          {children}
        </Link>
      );
    }
    return <>{children}</>;
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
      <h3 className="text-lg font-sans font-black text-gray-800 mb-5 flex items-center">
        <Calendar className="w-5 h-5 mr-2 text-purple-600" />
        RECENT ACTIVITY
      </h3>
      
      <div className="space-y-3">
        {sortedActivities.length > 0 ? (
          sortedActivities.map((activity, index) => (
            <ActivityWrapper key={index} activity={activity}>
              <div className="flex items-start space-x-3 p-4 bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${activity.gradient} flex items-center justify-center flex-shrink-0`}>
                  <activity.icon className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-sans font-bold text-gray-800 text-sm mb-0.5">{activity.title}</p>
                  <p className="font-sans text-gray-600 text-xs truncate">{activity.description}</p>
                  <p className="font-sans text-gray-400 text-xs mt-1">
                    {format(new Date(activity.date), 'MMM d, yyyy')}
                  </p>
                </div>
              </div>
            </ActivityWrapper>
          ))
        ) : (
          <div className="text-center text-gray-500 py-8">
            <Calendar className="w-10 h-10 mx-auto text-gray-300 mb-4" />
            <p className="font-sans font-bold text-base">NO RECENT ACTIVITY</p>
            <p className="font-sans text-sm">Start by creating your first campaign!</p>
          </div>
        )}
      </div>
    </div>
  );
}