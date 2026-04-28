import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, Check, X, ExternalLink, AlertCircle, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { createPageUrl } from "@/utils";
import { toast } from "@/components/ui/use-toast";
import { User, nx_parsed_campaign_drafts, nx_email_intake_queue, nx_app_events } from "@/api/api-client";

export default function IntakeApprovalsBeta() {
  const [user, setUser] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [intakeQueue, setIntakeQueue] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDraft, setSelectedDraft] = useState(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showBin, setShowBin] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      
      const [draftsData, intakeData] = await Promise.all([
        nx_parsed_campaign_drafts.filter({ user_id: currentUser.id }),
        nx_email_intake_queue.filter({ user_id: currentUser.id })
      ]);
      
      setDrafts(draftsData); // Sorting moved to sortedDrafts before render
      setIntakeQueue(intakeData);
    } catch (error) {
      console.error('Error loading intake data:', error);
    }
    setIsLoading(false);
  };

  const handleApprove = async (draft) => {
    try {
      await nx_parsed_campaign_drafts.update(draft.id, {
        approval_status: "Approved",
        approved_at: new Date().toISOString()
      });

      // Log the approval
      await nx_app_events.create({
        user_id: user.id,
        level: "info",
        source: "IntakeApproval",
        message: `Campaign draft approved: ${draft.campaign_title}`,
        context_json: JSON.stringify({ 
          draft_id: draft.id,
          brand_name: draft.brand_name
        })
      });

      toast({
        title: "Draft Approved",
        description: "Redirecting to campaign creation...",
        className: "bg-green-50 border-green-200"
      });

      // Navigate to prefilled campaign creation
      window.location.href = `${createPageUrl('CampaignNewBeta')}?draft_id=${draft.id}`;
      
    } catch (error) {
      toast({
        title: "Approval Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleReject = async () => {
    if (!selectedDraft || !rejectReason.trim()) return;

    try {
      await nx_parsed_campaign_drafts.update(selectedDraft.id, {
        approval_status: "Rejected",
        rejected_at: new Date().toISOString(),
        notes: `${selectedDraft.notes || ''}\n\nRejected: ${rejectReason}`.trim()
      });

      // Log the rejection
      await nx_app_events.create({
        user_id: user.id,
        level: "info",
        source: "IntakeApproval",
        message: `Campaign draft rejected: ${selectedDraft.campaign_title}`,
        context_json: JSON.stringify({ 
          draft_id: selectedDraft.id,
          reason: rejectReason
        })
      });

      toast({
        title: "Draft Rejected",
        description: "The campaign draft has been rejected",
        className: "bg-orange-50 border-orange-200"
      });

      setIsRejectModalOpen(false);
      setSelectedDraft(null);
      setRejectReason("");
      loadData();
      
    } catch (error) {
      toast({
        title: "Rejection Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.8) return "bg-green-100 text-green-700";
    if (confidence >= 0.6) return "bg-yellow-100 text-yellow-700";
    return "bg-blue-100 text-red-700";
  };

  const getStatusColor = (status) => {
    const colors = {
      Pending: "bg-blue-100 text-blue-700",
      Approved: "bg-green-100 text-green-700",
      Rejected: "bg-blue-100 text-red-700"
    };
    return colors[status] || colors.Pending;
  };

  const getGmailLink = (draft) => {
    const intake = intakeQueue.find(i => i.id === draft.intake_id);
    if (!intake) return null;
    return `https://mail.google.com/mail/u/0/#inbox/${intake.gmail_message_id}`;
  };

  const getSourceBadge = (draft) => {
    const intake = intakeQueue.find(i => i.id === draft.intake_id);
    if (!intake) return null;
    
    const isGmail = intake.source === 'gmail';
    return (
      <Badge className={`px-3 py-1 rounded-full font-medium ${
        isGmail 
          ? 'bg-green-100 text-green-700' 
          : 'bg-blue-100 text-blue-700'
      }`}>
        {isGmail ? 'GMAIL' : 'BETA'}
      </Badge>
    );
  };

  const sortDrafts = (draftsToSort) => {
    return [...draftsToSort].sort((a, b) => {
      // First sort by date (newest first)
      const dateCompare = new Date(b.created_date) - new Date(a.created_date);
      if (dateCompare !== 0) return dateCompare;
      
      // For same dates, prioritize Gmail over Beta
      const aIntake = intakeQueue.find(i => i.id === a.intake_id);
      const bIntake = intakeQueue.find(i => i.id === b.intake_id);
      
      if (aIntake?.source === 'gmail' && bIntake?.source !== 'gmail') return -1;
      if (aIntake?.source !== 'gmail' && bIntake?.source === 'gmail') return 1;
      
      return 0;
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading campaign drafts...</p>
        </div>
      </div>
    );
  }

  const pendingAndApprovedDrafts = drafts.filter(d => d.approval_status !== "Rejected");
  const rejectedDrafts = drafts.filter(d => d.approval_status === "Rejected");
  const sortedDrafts = sortDrafts(showBin ? rejectedDrafts : pendingAndApprovedDrafts);

  return (
    <div className="max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 mb-2">
            <Mail className="w-5 h-5 text-blue-600" />
            <h1 className="text-xl lg:text-2xl font-sans font-black text-gray-800">
              {showBin ? "REJECTED" : "INTAKE APPROVALS"}
            </h1>
            <Badge variant="outline" className="bg-purple-100 text-purple-700 font-medium text-xs px-2 py-0.5">
              BETA
            </Badge>
          </div>
          <button
            onClick={() => setShowBin(!showBin)}
            className={`relative p-3 rounded-2xl transition-all ${
              showBin 
                ? 'bg-blue-100 text-blue-600' 
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
            title={showBin ? "Back to approvals" : "View rejected"}
          >
            <Trash2 className="w-6 h-6" />
            {rejectedDrafts.length > 0 && !showBin && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center font-bold">
                {rejectedDrafts.length}
              </span>
            )}
          </button>
        </div>
        <p className="font-sans text-gray-600 text-xs sm:text-sm font-semibold">
          {showBin 
            ? "Previously rejected campaign requests" 
            : "Review and approve campaign requests from Beta simulation and Gmail"}
        </p>
      </div>

      {/* Drafts List */}
      {sortedDrafts.length > 0 ? (
        <div className="space-y-6">
          {sortedDrafts.map((draft) => {
            const intake = intakeQueue.find(i => i.id === draft.intake_id);
            
            return (
              <div key={draft.id} className="bg-white rounded-3xl shadow-sm p-6 md:p-8">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                      <h3 className="text-xl font-sans font-bold text-gray-800">
                        {draft.campaign_title || "Untitled Campaign"}
                      </h3>
                      <Badge className={`${getStatusColor(draft.approval_status)} px-3 py-1 rounded-full`}>
                        {draft.approval_status}
                      </Badge>
                      <Badge className={`${getConfidenceColor(draft.parse_confidence)} px-3 py-1 rounded-full`}>
                        {Math.round(draft.parse_confidence * 100)}% confidence
                      </Badge>
                      {getSourceBadge(draft)}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-xs text-gray-500 font-medium">BRAND</p>
                        <p className="text-sm font-semibold text-gray-800">{draft.brand_name || "Unknown"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 font-medium">AMOUNT</p>
                        <p className="text-sm font-semibold text-gray-800">
                          {draft.amount_value ? `${draft.currency} ${draft.amount_value.toLocaleString()}` : "Not specified"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 font-medium">DUE DATE</p>
                        <p className="text-sm font-semibold text-gray-800">
                          {draft.due_date ? format(new Date(draft.due_date), 'MMM d, yyyy') : "Not specified"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 font-medium">CONTACT</p>
                        <p className="text-sm font-semibold text-gray-800">{draft.brand_contact_email || "Unknown"}</p>
                      </div>
                    </div>

                    {intake && (
                      <div className="p-3 bg-gray-50 rounded-xl mb-4">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-gray-500 font-medium">EMAIL PREVIEW</p>
                          {intake.source === 'gmail' && (
                            <Badge className="bg-green-100 text-green-700 text-xs px-2 py-1">
                              Real Email
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-700 font-medium">{intake.subject}</p>
                        <p className="text-xs text-gray-600 mt-1">{intake.snippet}</p>
                        <p className="text-xs text-gray-500 mt-2">
                          From: {intake.from_email} • {format(new Date(intake.received_at), 'MMM d, yyyy')}
                        </p>
                      </div>
                    )}

                    {draft.notes && (
                      <div className="p-3 bg-blue-50 rounded-xl">
                        <p className="text-xs text-blue-600 font-medium mb-1">PARSED NOTES</p>
                        <p className="text-sm text-blue-800">{draft.notes}</p>
                      </div>
                    )}
                  </div>

                  {draft.approval_status === "Pending" && (
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                      <Button
                        onClick={() => handleApprove(draft)}
                        className="bg-green-600 hover:bg-green-700 text-white rounded-full px-6 py-2"
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setSelectedDraft(draft);
                          setIsRejectModalOpen(true);
                        }}
                        className="border-blue-300 text-blue-600 hover:bg-blue-50 rounded-full px-6 py-2"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                      {getGmailLink(draft) && (
                        <Button
                          variant="outline"
                          onClick={() => window.open(getGmailLink(draft), '_blank')}
                          className="border-blue-300 text-blue-600 hover:bg-blue-50 rounded-full px-6 py-2"
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          View Email
                        </Button>
                      )}
                    </div>
                  )}

                  {draft.approval_status === "Approved" && (
                    <Badge className="bg-green-100 text-green-700 px-4 py-2">
                      Approved on {format(new Date(draft.approved_at), 'MMM d, yyyy')}
                    </Badge>
                  )}

                  {draft.approval_status === "Rejected" && (
                    <Badge className="bg-blue-100 text-red-700 px-4 py-2">
                      Rejected on {format(new Date(draft.rejected_at), 'MMM d, yyyy')}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20">
          <div className="bg-white rounded-3xl shadow-sm p-16 max-w-3xl mx-auto">
            <Mail className="w-24 h-24 text-blue-500/50 mx-auto mb-8" />
            <h3 className="text-4xl font-sans font-black text-gray-800 mb-6">NO DRAFTS YET</h3>
            <p className="font-sans text-gray-600 mb-8 leading-relaxed text-xl font-medium">
              Campaign requests will appear here once intake pipelines are enabled and emails are processed.
            </p>
            <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
              <AlertCircle className="w-4 h-4" />
              <span>Configure your intake settings in Labs to get started</span>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      <Dialog open={isRejectModalOpen} onOpenChange={setIsRejectModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Campaign Draft</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label htmlFor="rejectReason">Reason for rejection</Label>
              <Textarea
                id="rejectReason"
                placeholder="Please provide a reason for rejecting this campaign draft..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="mt-2 rounded-xl"
                rows={4}
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setIsRejectModalOpen(false);
                  setRejectReason("");
                  setSelectedDraft(null);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleReject}
                disabled={!rejectReason.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Reject Draft
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}