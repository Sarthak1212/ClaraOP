import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from "date-fns";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function CampaignCalendar({ campaigns, brands }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  
  const dateRange = eachDayOfInterval({ start: startDate, end: endDate });

  const getCampaignsForDate = (date) => {
    return campaigns.filter(campaign => {
      if (campaign.is_deleted) return false;
      
      const kickoffDate = campaign.kickoff_date ? new Date(campaign.kickoff_date) : null;
      const dueDate = campaign.due_date ? new Date(campaign.due_date) : null;
      
      if (kickoffDate && isSameDay(kickoffDate, date)) return true;
      if (dueDate && isSameDay(dueDate, date)) return true;
      
      return false;
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      Draft: 'bg-gray-500',
      Active: 'bg-blue-500',
      Delivered: 'bg-indigo-500',
      Invoiced: 'bg-purple-500',
      Paid: 'bg-emerald-500',
      Overdue: 'bg-blue-600',
      Closed: 'bg-gray-500',
    };
    return colors[status] || colors.Draft;
  };

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 p-2 sm:p-4 lg:p-6">
      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-3 sm:mb-6">
        <h2 className="text-base sm:text-xl lg:text-2xl font-sans font-black text-gray-800">
          {format(currentDate, 'MMM yyyy')}
        </h2>
        <div className="flex gap-1 sm:gap-2">
          <button
            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
            className="p-1 sm:p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-2 sm:px-4 py-1 sm:py-2 rounded-lg hover:bg-gray-100 transition-colors font-sans text-xs sm:text-sm font-semibold text-gray-600"
          >
            Today
          </button>
          <button
            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
            className="p-1 sm:p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {/* Day Headers */}
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
          <div key={index} className="text-center font-sans font-bold text-[10px] sm:text-xs text-gray-600 py-1 sm:py-2">
            <span className="sm:hidden">{day}</span>
            <span className="hidden sm:inline">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index]}</span>
          </div>
        ))}

        {/* Calendar Days */}
        {dateRange.map(date => {
          const campaignsOnDate = getCampaignsForDate(date);
          const isCurrentMonth = isSameMonth(date, currentDate);
          const isToday = isSameDay(date, new Date());
          
          return (
            <div
              key={date.toString()}
              className={`min-h-[60px] sm:min-h-[80px] lg:min-h-[100px] p-1 sm:p-2 rounded border ${
                isCurrentMonth ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-100'
              } ${isToday ? 'ring-1 sm:ring-2 ring-blue-500' : ''}`}
            >
              <div className={`text-[10px] sm:text-xs lg:text-sm font-sans font-semibold mb-0.5 sm:mb-1 ${
                isToday ? 'text-blue-600' : isCurrentMonth ? 'text-gray-800' : 'text-gray-400'
              }`}>
                {format(date, 'd')}
              </div>
              
              <div className="space-y-0.5 sm:space-y-1">
                {campaignsOnDate.slice(0, 2).map(campaign => {
                  const brand = brands.find(b => b.id === campaign.brand_id);
                  const isKickoff = campaign.kickoff_date && isSameDay(new Date(campaign.kickoff_date), date);
                  const isDue = campaign.due_date && isSameDay(new Date(campaign.due_date), date);
                  
                  return (
                    <Link
                      key={campaign.id}
                      to={`${createPageUrl("Campaign-Detail")}?id=${campaign.id}`}
                      className={`block px-1 sm:px-2 py-0.5 sm:py-1 rounded text-[8px] sm:text-[10px] font-sans font-semibold text-white truncate hover:opacity-80 transition-opacity ${getStatusColor(campaign.status)}`}
                      title={`${campaign.title} - ${brand?.name || 'Unknown'}`}
                    >
                      <span className="hidden sm:inline">{isKickoff && '🚀 '}{isDue && '📅 '}</span>
                      {campaign.title}
                    </Link>
                  );
                })}
                
                {campaignsOnDate.length > 2 && (
                  <div className="text-[8px] sm:text-[10px] font-sans font-semibold text-gray-500 px-1 sm:px-2">
                    +{campaignsOnDate.length - 2}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-200">
        <div className="flex flex-wrap gap-2 sm:gap-4 text-[10px] sm:text-xs font-sans">
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="w-2 h-2 sm:w-3 sm:h-3 rounded bg-blue-500"></div>
            <span className="text-gray-600">Active</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="w-2 h-2 sm:w-3 sm:h-3 rounded bg-emerald-500"></div>
            <span className="text-gray-600">Paid</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="text-gray-600">🚀 Kickoff</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="text-gray-600">📅 Due</span>
          </div>
        </div>
      </div>
    </div>
  );
}