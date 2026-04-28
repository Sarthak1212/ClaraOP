import React from "react";
import { Users, DollarSign, Briefcase, Clock, TrendingUp } from "lucide-react";

export default function AdminKPIGrid({ platformKPIs }) {
  const kpiCards = [
    {
      title: "Total Users",
      value: platformKPIs.totalUsers,
      icon: Users,
      gradient: "from-blue-500 to-indigo-500",
      format: "number"
    },
    {
      title: "Total Revenue",
      value: platformKPIs.totalRevenue,
      icon: DollarSign,
      gradient: "from-green-500 to-emerald-500",
      format: "currency"
    },
    {
      title: "Total Campaigns",
      value: platformKPIs.totalCampaigns,
      subtitle: `${platformKPIs.activeCampaigns} active`,
      icon: Briefcase,
      gradient: "from-purple-500 to-pink-500",
      format: "number"
    },
    {
      title: "Avg Delivery Time",
      value: platformKPIs.platformAvgDelivery,
      icon: Clock,
      gradient: "from-blue-500 to-blue-600",
      format: "days"
    },
    {
      title: "Collection Rate",
      value: platformKPIs.platformCollectionRate,
      icon: TrendingUp,
      gradient: "from-cyan-500 to-blue-500",
      format: "percent"
    }
  ];

  const formatValue = (value, format) => {
    if (value === null || value === undefined) return "N/A";
    
    switch (format) {
      case "currency":
        return `$${value.toLocaleString()}`;
      case "percent":
        return `${value}%`;
      case "days":
        return `${value} days`;
      default:
        return value.toLocaleString();
    }
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-12">
      {kpiCards.map((kpi, index) => (
        <div
          key={index}
          className={`bg-gradient-to-br ${kpi.gradient} rounded-3xl shadow-sm p-6 text-white`}
        >
          <kpi.icon className="w-8 h-8 mb-3 opacity-80" />
          <p className="text-sm font-medium opacity-80">{kpi.title}</p>
          <p className="text-2xl font-sans font-bold mt-1">
            {formatValue(kpi.value, kpi.format)}
          </p>
          {kpi.subtitle && (
            <p className="text-xs opacity-70 mt-1">{kpi.subtitle}</p>
          )}
        </div>
      ))}
    </div>
  );
}