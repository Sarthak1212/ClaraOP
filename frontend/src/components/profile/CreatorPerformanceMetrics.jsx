import React, { useState, useEffect } from "react";
import { Eye, Clock, BarChart2, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Campaign, Deliverable } from "@/api/api-client";

const CHANNEL_COLORS = {
  Instagram: "bg-pink-100 text-pink-700",
  TikTok: "bg-slate-100 text-slate-700",
  YouTube: "bg-blue-100 text-red-700",
  Facebook: "bg-blue-100 text-blue-700",
  "X (Twitter)": "bg-sky-100 text-sky-700",
  LinkedIn: "bg-indigo-100 text-indigo-700",
  Pinterest: "bg-rose-100 text-rose-700",
  Snapchat: "bg-yellow-100 text-yellow-700",
  Other: "bg-gray-100 text-gray-700",
};

function formatNumber(n) {
  if (!n) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export default function CreatorPerformanceMetrics({ userEmail }) {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userEmail) return;
    loadStats();
  }, [userEmail]);

  const loadStats = async () => {
    setIsLoading(true);
    // Fetch only this user's campaigns, then filter deliverables by those campaign IDs
    const campaigns = await Campaign.filter({ created_by: userEmail });
    const campaignIds = new Set(campaigns.map(c => c.id));

    const allDeliverables = await Deliverable.list('-created_date', 500);
    const myDeliverables = allDeliverables.filter(d => campaignIds.has(d.campaign_id));
    // Only deliverables with performance data for metrics
    const withPerformance = myDeliverables.filter(d => d.views_achieved || d.channel);

    const totalViews = withPerformance.reduce((s, d) => s + (d.views_achieved || 0), 0);

    const withDays = withPerformance.filter(d => d.days_to_achieve_views);
    const avgDays = withDays.length > 0
      ? Math.round(withDays.reduce((s, d) => s + d.days_to_achieve_views, 0) / withDays.length)
      : null;

    const channels = {};
    withPerformance.forEach(d => {
      if (d.channel) channels[d.channel] = (channels[d.channel] || 0) + 1;
    });

    setStats({
      deliverableCount: withPerformance.length,
      totalViews,
      avgDays,
      channels,
    });
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="py-8 text-center text-slate-500 text-sm">Loading your performance data...</div>
    );
  }

  if (!stats || stats.deliverableCount === 0) {
    return (
      <div className="py-8 text-center">
        <BarChart2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <p className="text-slate-500 text-sm">No performance data yet. Add views to your deliverables to see metrics here.</p>
      </div>
    );
  }

  const topChannels = Object.entries(stats.channels).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl p-5 text-white">
          <Eye className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80 font-medium">Total Views Achieved</p>
          <p className="text-2xl font-sans font-bold mt-1">{formatNumber(stats.totalViews)}</p>
        </div>
        <div className="bg-gradient-to-br from-pink-500 to-rose-500 rounded-2xl p-5 text-white">
          <Clock className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80 font-medium">Avg Days to Views</p>
          <p className="text-2xl font-sans font-bold mt-1">{stats.avgDays !== null ? `${stats.avgDays} days` : "—"}</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-5 text-white">
          <BarChart2 className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80 font-medium">Deliverables Tracked</p>
          <p className="text-2xl font-sans font-bold mt-1">{stats.deliverableCount}</p>
        </div>
      </div>

      {/* Channel breakdown */}
      {topChannels.length > 0 && (
        <div className="bg-white/60 rounded-2xl p-5 space-y-3">
          <p className="font-bold text-slate-700 text-sm">Channel Breakdown</p>
          <div className="flex flex-wrap gap-2">
            {topChannels.map(([channel, count]) => (
              <Badge key={channel} className={`text-sm px-3 py-1 ${CHANNEL_COLORS[channel] || CHANNEL_COLORS.Other}`}>
                {channel} — {count} deliverable{count > 1 ? "s" : ""}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Dispute notice */}
      <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-600">
        <Mail className="w-4 h-4 mt-0.5 flex-shrink-0 text-slate-400" />
        <p>
          If any of your metrics look incorrect, please{" "}
          <a href="mailto:hello@claraop.com" className="text-blue-600 font-semibold underline hover:text-red-700">
            email us at hello@claraop.com
          </a>{" "}
          and we'll resolve it for you.
        </p>
      </div>
    </div>
  );
}