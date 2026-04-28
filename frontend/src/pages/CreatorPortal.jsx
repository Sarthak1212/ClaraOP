import React, { useState, useEffect } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { DollarSign, Calendar, Upload, Check, FileText, Link as LinkIcon, ChevronDown, ChevronUp, X } from "lucide-react";
import { format } from "date-fns";
import { Campaign, Deliverable, Creator, UploadFile, SendEmail, auth } from "@/api/api-client";

export default function CreatorPortal() {
  const [user, setUser] = useState(null);
  const [creator, setCreator] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [deliverablesMap, setDeliverablesMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [expandedCampaign, setExpandedCampaign] = useState(null);
  const [uploadingDeliverableId, setUploadingDeliverableId] = useState(null);
  const [postUrls, setPostUrls] = useState({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    const currentUser = await auth.me();
    setUser(currentUser);

    // Find their creator record by email
    const matchingCreators = await Creator.filter({ email: currentUser.email });
    const myCreator = matchingCreators[0];
    setCreator(myCreator);

    if (myCreator) {
      // Load campaigns assigned to this creator
      const myCampaigns = await Campaign.filter({ creator_id: myCreator.id, is_deleted: false });
      setCampaigns(myCampaigns);

      // Load deliverables for each campaign
      const delivMap = {};
      await Promise.all(myCampaigns.map(async (c) => {
        const delivs = await Deliverable.filter({ campaign_id: c.id });
        delivMap[c.id] = delivs;
      }));
      setDeliverablesMap(delivMap);
    }
    setIsLoading(false);
  };

  const handleFileUpload = async (deliverable, files, campaign) => {
    setUploadingDeliverableId(deliverable.id);
    const uploadPromises = Array.from(files).map(f => UploadFile({ file: f }));
    const results = await Promise.all(uploadPromises);
    const newUrls = results.map(r => r.file_url);
    const existing = deliverable.proof_files || [];
    const updated = [...existing, ...newUrls];

    await Deliverable.update(deliverable.id, {
      proof_files: updated,
      status: "Submitted"
    });

    // Notify the agency owner (campaign creator_by / campaign created_by)
    // The agency user is identified as the campaign's created_by
    if (campaign.created_by) {
      await SendEmail({
        to: campaign.created_by,
        subject: `✅ Proof submitted for "${campaign.title}"`,
        body: `Hi,\n\nProof has been submitted for the deliverable "${deliverable.type}" on campaign "${campaign.title}".\n\nLog in to ClaraOP to review and begin invoicing.\n\nClaraOP`
      });
    }

    toast({
      title: "Proof Uploaded!",
      description: "Your proof has been submitted. The agency has been notified.",
      className: "bg-green-50 border-green-200"
    });

    setUploadingDeliverableId(null);
    loadData();
  };

  const handleSavePostUrl = async (deliverable) => {
    const url = postUrls[deliverable.id];
    if (!url) return;
    await Deliverable.update(deliverable.id, { post_url: url, status: "Submitted" });
    toast({ title: "Post URL saved!", className: "bg-green-50 border-green-200" });
    loadData();
  };

  const getStatusColor = (status) => {
    const colors = {
      Draft: "bg-gray-100 text-gray-700",
      Active: "bg-blue-100 text-blue-700",
      Delivered: "bg-green-100 text-green-700",
      Invoiced: "bg-purple-100 text-purple-700",
      Paid: "bg-emerald-100 text-emerald-700",
      Overdue: "bg-blue-100 text-red-700",
    };
    return colors[status] || "bg-gray-100 text-gray-700";
  };

  const getDelivStatusColor = (status) => {
    const colors = {
      Planned: "bg-gray-100 text-gray-600",
      Submitted: "bg-blue-100 text-blue-700",
      Approved: "bg-green-100 text-green-700",
      Live: "bg-purple-100 text-purple-700",
    };
    return colors[status] || "bg-gray-100 text-gray-600";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="font-sans text-slate-600 font-semibold">Loading your campaigns...</p>
        </div>
      </div>
    );
  }

  if (!creator) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full shadow-sm border border-slate-200 border-0 text-center p-8">
          <h2 className="text-xl font-sans font-black text-slate-800 mb-2">Profile Not Found</h2>
          <p className="text-slate-500 font-sans">Your creator profile hasn't been set up yet. Contact your agency to get started.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto font-sans px-4 py-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-sans font-black text-blue-600">
          Hey, {creator.display_name} 👋
        </h1>
        <p className="text-slate-500 text-sm font-medium mt-1">Here are your assigned campaigns</p>
      </div>

      {campaigns.length === 0 ? (
        <Card className="shadow-sm border border-slate-200 border-0 text-center py-16">
          <p className="text-slate-500 text-lg font-semibold">No campaigns assigned yet.</p>
          <p className="text-slate-400 text-sm mt-1">Your agency will assign campaigns to you here.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {campaigns.map((campaign) => {
            const deliverables = deliverablesMap[campaign.id] || [];
            const isExpanded = expandedCampaign === campaign.id;

            return (
              <Card key={campaign.id} className="shadow-sm border border-slate-200 border-0 rounded-2xl overflow-hidden">
                <CardHeader
                  className="p-4 sm:p-6 cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => setExpandedCampaign(isExpanded ? null : campaign.id)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <Badge className={getStatusColor(campaign.status)}>{campaign.status}</Badge>
                      </div>
                      <CardTitle className="text-lg font-sans font-black text-slate-800 leading-tight">
                        {campaign.title}
                      </CardTitle>
                      <div className="flex flex-wrap gap-4 mt-2">
                        {campaign.total_fee_agreed && (
                          <div className="flex items-center gap-1 text-emerald-700 font-bold">
                            <DollarSign className="w-4 h-4" />
                            <span>{campaign.currency || 'AUD'} {campaign.total_fee_agreed.toLocaleString()}</span>
                          </div>
                        )}
                        {campaign.due_date && (
                          <div className="flex items-center gap-1 text-slate-500 text-sm">
                            <Calendar className="w-4 h-4" />
                            <span>Due {format(new Date(campaign.due_date), 'dd MMM yyyy')}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex-shrink-0 text-slate-400">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </CardHeader>

                {isExpanded && (
                  <CardContent className="px-4 sm:px-6 pb-6 pt-0 border-t border-slate-100">
                    <h3 className="font-bold text-slate-700 mb-3 mt-4">Deliverables</h3>
                    {deliverables.length === 0 ? (
                      <p className="text-slate-400 text-sm">No deliverables added yet.</p>
                    ) : (
                      <div className="space-y-4">
                        {deliverables.map((deliv) => {
                          const hasProof = (deliv.proof_files?.length > 0) || deliv.post_url;
                          return (
                            <div key={deliv.id} className="p-4 bg-slate-50 rounded-xl space-y-3">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                  <p className="font-bold text-slate-800">{deliv.type}</p>
                                  {deliv.due_date && (
                                    <p className="text-xs text-slate-500 mt-0.5">Due {format(new Date(deliv.due_date), 'dd MMM yyyy')}</p>
                                  )}
                                </div>
                                <Badge className={getDelivStatusColor(deliv.status)}>{deliv.status}</Badge>
                              </div>

                              {/* Existing proof */}
                              {hasProof && (
                                <div className="space-y-1">
                                  {deliv.post_url && (
                                    <div className="flex items-center gap-2 text-sm">
                                      <LinkIcon className="w-3 h-3 text-blue-500 flex-shrink-0" />
                                      <a href={deliv.post_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate">{deliv.post_url}</a>
                                    </div>
                                  )}
                                  {deliv.proof_files?.map((f, i) => (
                                    <div key={i} className="flex items-center gap-2 text-sm">
                                      <FileText className="w-3 h-3 text-purple-500 flex-shrink-0" />
                                      <a href={f} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate">Proof File {i + 1}</a>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Post URL input */}
                              <div className="flex gap-2">
                                <Input
                                  placeholder="Paste post URL (e.g. instagram.com/p/...)"
                                  value={postUrls[deliv.id] || ""}
                                  onChange={(e) => setPostUrls(prev => ({ ...prev, [deliv.id]: e.target.value }))}
                                  className="rounded-lg h-9 text-sm"
                                />
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleSavePostUrl(deliv)}
                                  className="rounded-lg font-bold flex-shrink-0"
                                >
                                  <Check className="w-4 h-4" />
                                </Button>
                              </div>

                              {/* File upload */}
                              <div>
                                <Label className="text-xs font-bold text-slate-600 mb-1 block">Upload Proof Files</Label>
                                <label className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-dashed cursor-pointer text-sm font-semibold transition-colors ${uploadingDeliverableId === deliv.id ? 'border-gray-200 text-gray-400' : 'border-purple-300 text-purple-700 hover:bg-purple-50'}`}>
                                  {uploadingDeliverableId === deliv.id ? (
                                    <>
                                      <div className="w-4 h-4 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin" />
                                      Uploading...
                                    </>
                                  ) : (
                                    <>
                                      <Upload className="w-4 h-4" />
                                      Choose files to upload
                                    </>
                                  )}
                                  <input
                                    type="file"
                                    multiple
                                    accept="image/*,video/*,.pdf"
                                    className="hidden"
                                    disabled={!!uploadingDeliverableId}
                                    onChange={(e) => handleFileUpload(deliv, e.target.files, campaign)}
                                  />
                                </label>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Submit All for Review */}
                    {campaign.status === 'Active' && deliverables.some(d => d.status === 'Submitted' || d.proof_files?.length > 0 || d.post_url) && (
                      <div className="mt-4 pt-4 border-t border-slate-100">
                        <Button
                          onClick={async () => {
                            try {
                              await Campaign.update(campaign.id, { status: 'Submitted' });
                              if (campaign.created_by) {
                                await SendEmail({
                                  to: campaign.created_by,
                                  subject: `📋 All deliverables submitted for "${campaign.title}"`,
                                  body: `Hi,\n\nAll deliverables for campaign "${campaign.title}" have been submitted for your review.\n\nLog in to ClaraOP to review and approve.\n\nClaraOP`
                                });
                              }
                              toast({ title: "Submitted for Review!", description: "The agency has been notified.", className: "bg-green-50 border-green-200" });
                              loadData();
                            } catch (err) {
                              toast({ title: "Failed", description: err.message, variant: "destructive" });
                            }
                          }}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <Check className="w-4 h-4 mr-2" /> Submit All for Review
                        </Button>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}