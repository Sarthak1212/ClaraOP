import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { DollarSign, Briefcase, Clock, Shield } from 'lucide-react';
import { isBefore, addDays } from 'date-fns';

export default function StatsGrid({ campaigns, invoices, rightsLedger, payments }) {
  const totalEarnings = payments?.reduce((sum, p) => sum + p.amount, 0) || 0;
  
  const pendingAmount = invoices
    ?.filter(inv => ['Sent', 'Viewed', 'Overdue', 'Partially Paid'].includes(inv.status))
    .reduce((sum, inv) => {
      const paymentsForInvoice = payments?.filter(p => p.invoice_id === inv.id) || [];
      const amountPaid = paymentsForInvoice.reduce((s, p) => s + p.amount, 0);
      return sum + (inv.amount_inc_gst - amountPaid);
    }, 0) || 0;
  
  const activeCampaigns = campaigns?.filter(c => c.status === 'Active').length || 0;
  
  const today = new Date();
  const thirtyDaysFromNow = addDays(today, 30);
  const expiringRights = rightsLedger?.filter(r => {
    if (!r.end_date) return false;
    const expiryDate = new Date(r.end_date);
    return isBefore(expiryDate, thirtyDaysFromNow) && !isBefore(expiryDate, today);
  }).length || 0;

  const stats = [
    {
      title: 'TOTAL EARNINGS',
      value: `$${totalEarnings.toLocaleString()}`,
      icon: DollarSign,
      gradient: 'from-emerald-500 to-emerald-600',
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-700',
      url: createPageUrl('Invoices'),
    },
    {
      title: 'PENDING PAYMENTS',
      value: `$${pendingAmount.toLocaleString()}`,
      icon: Clock,
      gradient: 'from-amber-500 to-amber-600',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-700',
      url: createPageUrl('Invoices'),
    },
    {
      title: 'ACTIVE CAMPAIGNS',
      value: activeCampaigns.toString(),
      icon: Briefcase,
      gradient: 'from-blue-600 to-purple-600',
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-700',
      url: createPageUrl('Campaigns'),
    },
    {
      title: 'EXPIRING RIGHTS',
      value: expiringRights.toString(),
      icon: Shield,
      gradient: 'from-rose-500 to-pink-600',
      iconBg: 'bg-rose-100',
      iconColor: 'text-rose-700',
      url: createPageUrl('RightsLedger'),
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
      {stats.map((stat) => (
        <Link 
          to={stat.url} 
          key={stat.title}
          title={`Click to view ${stat.title.toLowerCase()}`}
          className="block"
        >
          <div
            className={`p-3 sm:p-4 lg:p-5 rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 bg-gradient-to-br ${stat.gradient} text-white hover:scale-[1.02] transition-all duration-300 group h-full`}
          >
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className={`w-9 h-9 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-xl sm:rounded-2xl ${stat.iconBg} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.iconColor}`} />
              </div>
            </div>
            <div>
              <p className="font-sans text-[10px] sm:text-xs font-bold text-white/80 mb-1 sm:mb-2 uppercase tracking-wider">{stat.title}</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-sans font-black text-white">{stat.value}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}