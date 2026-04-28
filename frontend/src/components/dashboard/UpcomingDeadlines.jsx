import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format, isAfter, isBefore, addDays } from 'date-fns';
import { Clock, AlertCircle } from 'lucide-react';

export default function UpcomingDeadlines({ deliverables, campaigns, brands }) {
  const today = new Date();
  const nextWeek = addDays(today, 7);
  
  const upcomingDeliverables = deliverables?.filter(d => {
    if (!d.due_date) return false;
    const dueDate = new Date(d.due_date);
    return d.status === 'Planned' && isAfter(dueDate, today) && isBefore(dueDate, nextWeek);
  }).sort((a, b) => new Date(a.due_date) - new Date(b.due_date)) || [];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
      <h3 className="text-lg font-sans font-black text-gray-800 mb-5 flex items-center">
        <Clock className="w-5 h-5 mr-2 text-pink-600" />
        UPCOMING DEADLINES
      </h3>
      
      <div className="space-y-3">
        {upcomingDeliverables.length > 0 ? (
          upcomingDeliverables.slice(0, 5).map((deliverable) => {
            const campaign = campaigns?.find(c => c.id === deliverable.campaign_id);
            if (!campaign) return null; // Skip if campaign not found
            const brand = brands?.find(b => b.id === campaign?.brand_id);
            const dueDate = new Date(deliverable.due_date);
            const isUrgent = isBefore(dueDate, addDays(today, 3));
            
            return (
              <Link
                key={deliverable.id}
                to={`${createPageUrl("Campaign-Detail")}?id=${campaign.id}`}
                title="Click to view campaign and add proof"
                className="block"
              >
                <div className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <div className="flex-1 min-w-0">
                    <p className="font-sans font-bold text-gray-800 text-sm truncate mb-0.5">{deliverable.type}</p>
                    <p className="font-sans text-gray-600 text-xs truncate">{brand?.name}</p>
                  </div>
                  <div className="text-right ml-4">
                    <div className={`flex items-center ${isUrgent ? 'text-blue-600' : 'text-gray-600'}`}>
                      {isUrgent && <AlertCircle className="w-4 h-4 mr-1" />}
                      <span className="font-sans font-bold text-sm">
                        {format(dueDate, 'MMM d')}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })
        ) : (
          <div className="text-center text-gray-500 py-8">
            <Clock className="w-10 h-10 mx-auto text-gray-300 mb-4" />
            <p className="font-sans font-bold text-base">NO UPCOMING DEADLINES</p>
            <p className="font-sans text-sm">You're all caught up!</p>
          </div>
        )}
      </div>
    </div>
  );
}