import React, { useState } from "react";
import { Eye, Clock, TrendingUp, BarChart2, ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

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
  if (n === null || n === undefined) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export default function CreatorPerformanceTable({ deliverables, campaigns, orgProfiles }) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState("total_views");
  const [sortAsc, setSortAsc] = useState(false);

  // Build per-creator stats
  const creatorStats = React.useMemo(() => {
    // Map campaign_id -> created_by (user email)
    const campaignOwner = {};
    campaigns.forEach(c => { campaignOwner[c.id] = c.created_by; });

    // Map user email -> org display_name
    const orgByEmail = {};
    orgProfiles.forEach(o => { orgByEmail[o.created_by] = o.display_name || o.legal_name; });

    // Aggregate by creator email
    const byCreator = {};
    deliverables.forEach(d => {
      if (!d.views_achieved && !d.channel) return; // skip deliverables without perf data
      const email = campaignOwner[d.campaign_id];
      if (!email) return;

      if (!byCreator[email]) {
        byCreator[email] = {
          email,
          name: orgByEmail[email] || email,
          deliverables_with_data: 0,
          total_views: 0,
          days_sum: 0,
          days_count: 0,
          channels: {},
        };
      }

      const stats = byCreator[email];
      stats.deliverables_with_data += 1;
      stats.total_views += d.views_achieved || 0;

      if (d.days_to_achieve_views) {
        stats.days_sum += d.days_to_achieve_views;
        stats.days_count += 1;
      }

      if (d.channel) {
        stats.channels[d.channel] = (stats.channels[d.channel] || 0) + 1;
      }
    });

    return Object.values(byCreator).map(s => ({
      ...s,
      avg_days: s.days_count > 0 ? Math.round(s.days_sum / s.days_count) : null,
      top_channel: Object.entries(s.channels).sort((a, b) => b[1] - a[1])[0]?.[0] || null,
    }));
  }, [deliverables, campaigns, orgProfiles]);

  const filtered = creatorStats
    .filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const av = a[sortKey] ?? -1;
      const bv = b[sortKey] ?? -1;
      return sortAsc ? av - bv : bv - av;
    });

  const toggleSort = (key) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const SortIcon = ({ col }) => sortKey === col
    ? (sortAsc ? <ChevronUp className="w-3 h-3 inline ml-1" /> : <ChevronDown className="w-3 h-3 inline ml-1" />)
    : null;

  // Summary cards
  const totalViews = creatorStats.reduce((s, c) => s + c.total_views, 0);
  const allAvgDays = creatorStats.filter(c => c.avg_days !== null).map(c => c.avg_days);
  const platformAvgDays = allAvgDays.length > 0 ? Math.round(allAvgDays.reduce((a, b) => a + b, 0) / allAvgDays.length) : null;
  const allDeliverables = creatorStats.reduce((s, c) => s + c.deliverables_with_data, 0);

  return (
    <div className="space-y-6">
      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl p-5 text-white">
          <Eye className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80 font-medium">Total Views Tracked</p>
          <p className="text-2xl font-sans font-bold mt-1">{formatNumber(totalViews)}</p>
        </div>
        <div className="bg-gradient-to-br from-pink-500 to-rose-500 rounded-2xl p-5 text-white">
          <Clock className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80 font-medium">Platform Avg Days to Views</p>
          <p className="text-2xl font-sans font-bold mt-1">{platformAvgDays !== null ? `${platformAvgDays}d` : "—"}</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-5 text-white">
          <BarChart2 className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80 font-medium">Deliverables with Data</p>
          <p className="text-2xl font-sans font-bold mt-1">{allDeliverables}</p>
        </div>
      </div>

      {/* Search */}
      <Input
        placeholder="Search creator..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="max-w-xs rounded-xl"
      />

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
          <TrendingUp className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No performance data yet. Creators need to log views on their deliverables.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="text-left px-5 py-3 font-semibold">Creator</th>
                <th
                  className="text-right px-5 py-3 font-semibold cursor-pointer hover:text-purple-600"
                  onClick={() => toggleSort("deliverables_with_data")}
                >
                  Deliverables <SortIcon col="deliverables_with_data" />
                </th>
                <th
                  className="text-right px-5 py-3 font-semibold cursor-pointer hover:text-purple-600"
                  onClick={() => toggleSort("total_views")}
                >
                  Total Views <SortIcon col="total_views" />
                </th>
                <th
                  className="text-right px-5 py-3 font-semibold cursor-pointer hover:text-purple-600"
                  onClick={() => toggleSort("avg_days")}
                >
                  Avg Days to Views <SortIcon col="avg_days" />
                </th>
                <th className="text-left px-5 py-3 font-semibold">Top Channel</th>
                <th className="text-left px-5 py-3 font-semibold">All Channels</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(creator => (
                <tr key={creator.email} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-800">{creator.name}</p>
                    <p className="text-xs text-gray-400">{creator.email}</p>
                  </td>
                  <td className="px-5 py-4 text-right font-medium text-gray-700">
                    {creator.deliverables_with_data}
                  </td>
                  <td className="px-5 py-4 text-right font-bold text-purple-700">
                    {formatNumber(creator.total_views)}
                  </td>
                  <td className="px-5 py-4 text-right text-gray-700">
                    {creator.avg_days !== null ? `${creator.avg_days} days` : "—"}
                  </td>
                  <td className="px-5 py-4">
                    {creator.top_channel ? (
                      <Badge className={`text-xs ${CHANNEL_COLORS[creator.top_channel] || CHANNEL_COLORS.Other}`}>
                        {creator.top_channel}
                      </Badge>
                    ) : "—"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(creator.channels).map(([ch, count]) => (
                        <Badge key={ch} className={`text-xs ${CHANNEL_COLORS[ch] || CHANNEL_COLORS.Other}`}>
                          {ch} ({count})
                        </Badge>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}