import React from "react";
import { Badge } from "@/components/ui/badge";
import { 
  Briefcase, 
  Clock, 
  DollarSign, 
  TrendingUp, 
  CheckCircle
} from "lucide-react";
import { format } from "date-fns";

export default function AdminUserCard({ user, kpis, orgProfile }) {
  const getKPIStatus = (value, type) => {
    if (value === null) return { color: "text-gray-400", label: "No data" };
    
    switch (type) {
      case "deliveryTime":
        if (value <= 7) return { color: "text-green-600", label: "Excellent" };
        if (value <= 14) return { color: "text-yellow-600", label: "Good" };
        return { color: "text-blue-600", label: "Needs attention" };
      case "collectionRate":
        if (value >= 90) return { color: "text-green-600", label: "Excellent" };
        if (value >= 70) return { color: "text-yellow-600", label: "Good" };
        return { color: "text-blue-600", label: "Needs attention" };
      case "onTimeRate":
        if (value >= 90) return { color: "text-green-600", label: "Excellent" };
        if (value >= 70) return { color: "text-yellow-600", label: "Good" };
        return { color: "text-blue-600", label: "Needs attention" };
      default:
        return { color: "text-gray-600", label: "" };
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm p-6">
      {/* User Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xl">
            {user.full_name?.charAt(0) || user.email?.charAt(0) || "?"}
          </div>
          <div>
            <h3 className="font-sans font-bold text-gray-800 text-lg">
              {user.full_name || "Unnamed User"}
            </h3>
            <p className="text-sm text-gray-500">{user.email}</p>
            {orgProfile && (
              <p className="text-xs text-purple-600 font-medium mt-1">
                {orgProfile.display_name} • {orgProfile.org_type}
              </p>
            )}
          </div>
        </div>
        <Badge className={`${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'} px-3 py-1 rounded-full`}>
          {user.role || 'user'}
        </Badge>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Campaigns */}
        <div className="p-3 bg-blue-50 rounded-xl">
          <div className="flex items-center gap-2 mb-1">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-medium text-blue-600">Campaigns</span>
          </div>
          <p className="text-xl font-bold text-gray-800">{kpis.totalCampaigns}</p>
          <p className="text-xs text-gray-500">{kpis.activeCampaigns} active</p>
        </div>

        {/* Revenue */}
        <div className="p-3 bg-green-50 rounded-xl">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="w-4 h-4 text-green-600" />
            <span className="text-xs font-medium text-green-600">Revenue</span>
          </div>
          <p className="text-xl font-bold text-gray-800">
            ${kpis.totalRevenue.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500">{kpis.paidInvoices}/{kpis.totalInvoices} paid</p>
        </div>

        {/* Avg Delivery Time */}
        <div className="p-3 bg-orange-50 rounded-xl">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-orange-600" />
            <span className="text-xs font-medium text-orange-600">Avg Delivery</span>
          </div>
          <p className={`text-xl font-bold ${getKPIStatus(kpis.avgDeliveryTime, 'deliveryTime').color}`}>
            {kpis.avgDeliveryTime !== null ? `${kpis.avgDeliveryTime}d` : "N/A"}
          </p>
          <p className="text-xs text-gray-500">
            {getKPIStatus(kpis.avgDeliveryTime, 'deliveryTime').label}
          </p>
        </div>

        {/* On-Time Rate */}
        <div className="p-3 bg-purple-50 rounded-xl">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="w-4 h-4 text-purple-600" />
            <span className="text-xs font-medium text-purple-600">On-Time</span>
          </div>
          <p className={`text-xl font-bold ${getKPIStatus(kpis.onTimeRate, 'onTimeRate').color}`}>
            {kpis.onTimeRate !== null ? `${kpis.onTimeRate}%` : "N/A"}
          </p>
          <p className="text-xs text-gray-500">
            {kpis.completedDeliverables} delivered
          </p>
        </div>
      </div>

      {/* Additional KPIs */}
      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-600" />
          <span className="text-sm text-gray-600">Collection Rate</span>
        </div>
        <span className={`font-bold ${getKPIStatus(kpis.collectionRate, 'collectionRate').color}`}>
          {kpis.collectionRate !== null ? `${kpis.collectionRate}%` : "N/A"}
        </span>
      </div>

      {/* Joined Date */}
      <p className="text-xs text-gray-400 mt-4 text-center">
        Joined {user.created_date ? format(new Date(user.created_date), 'MMM d, yyyy') : 'Unknown'}
      </p>
    </div>
  );
}