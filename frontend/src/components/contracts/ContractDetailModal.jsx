import React, { useState } from "react";
import { Contract, SendEmail } from "@/api/api-client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, ExternalLink, Download, Calendar, User, AlertCircle, Loader2, Mail } from "lucide-react";
import { format } from "date-fns";
import { toast } from "@/components/ui/use-toast";

export default function ContractDetailModal({ isOpen, onClose, onSuccess, contract, campaign, brand }) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const handleSendContract = async () => {
    const recipientEmail = contract.recipient_email || brand?.email;
    if (!recipientEmail) {
      toast({ title: "No recipient email", description: "Add a recipient email to the contract or brand.", variant: "destructive" });
      return;
    }
    setIsSending(true);
    try {
      await SendEmail({
        to: recipientEmail,
        subject: `Contract for Review: ${campaign?.title || contract.title || 'Campaign Contract'}`,
        body: `Hi,\n\nPlease find the contract for "${campaign?.title || 'our campaign'}" ready for your review and signature.\n\n${contract.signing_url ? `Signing link: ${contract.signing_url}\n\n` : ''}Regards`
      });
      await Contract.update(contract.id, { status: "Pending Signature", sent_at: new Date().toISOString() });
      toast({ title: "Contract sent", description: `Sent to ${recipientEmail}` });
      onSuccess?.();
    } catch (err) {
      toast({ title: "Send failed", description: err.message, variant: "destructive" });
    }
    setIsSending(false);
  };

  const getStatusColor = (status) => {
    const colors = {
      "Draft": "bg-gray-100 text-gray-700",
      "Pending Signature": "bg-amber-100 text-amber-700",
      "Signed": "bg-emerald-100 text-emerald-700",
      "Rejected": "bg-blue-100 text-red-700",
      "Voided": "bg-slate-100 text-slate-500"
    };
    return colors[status] || colors.Draft;
  };

  const recipients = contract?.recipients_json ? JSON.parse(contract.recipients_json) : [];

  const handleStatusChange = async (newStatus) => {
    setIsUpdating(true);
    try {
      const updateData = { status: newStatus };
      if (newStatus === "Signed") {
        updateData.signed_date = format(new Date(), 'yyyy-MM-dd');
      }
      await Contract.update(contract.id, updateData);
      onSuccess();
    } catch (error) {
      console.error("Error updating contract:", error);
      alert("Failed to update contract status.");
    }
    setIsUpdating(false);
  };

  const handleVoid = async () => {
    if (!confirm("Are you sure you want to void this contract? This action cannot be undone.")) {
      return;
    }
    await handleStatusChange("Voided");
  };

  if (!contract) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-sans font-bold text-gray-800 flex items-center gap-3">
            <FileText className="w-6 h-6 text-purple-600" />
            {contract.title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status Badge */}
          <div className="flex items-center gap-3">
            <Badge className={`${getStatusColor(contract.status)} px-4 py-2 text-sm rounded-full`}>
              {contract.status}
            </Badge>
            {contract.signed_date && (
              <span className="text-sm text-gray-500 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Signed on {format(new Date(contract.signed_date), 'MMM d, yyyy')}
              </span>
            )}
          </div>

          {/* Campaign & Brand Info */}
          <div className="bg-purple-50 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-700">Campaign:</span>
              <span className="text-purple-700 font-medium">{campaign?.title || "Unknown"}</span>
            </div>
            {brand && (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">Brand:</span>
                <span className="text-purple-700 font-medium">{brand.name}</span>
              </div>
            )}
          </div>

          {/* Recipients */}
          {recipients.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <User className="w-5 h-5" />
                Recipients
              </h3>
              <div className="space-y-2">
                {recipients.map((recipient, index) => (
                  <div key={index} className="bg-gray-50 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-800">{recipient.name}</p>
                      <p className="text-sm text-gray-600">{recipient.email}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {recipient.role}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Documents */}
          <div>
            <h3 className="font-semibold text-gray-800 mb-3">Documents</h3>
            <div className="space-y-2">
              {contract.document_url && (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open(contract.document_url, '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View Original Document
                </Button>
              )}
              {contract.signed_document_url && (
                <Button
                  variant="outline"
                  className="w-full justify-start bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                  onClick={() => window.open(contract.signed_document_url, '_blank')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Signed Document
                </Button>
              )}
              {contract.signing_link && contract.status === "Pending Signature" && (
                <Button
                  variant="outline"
                  className="w-full justify-start bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100"
                  onClick={() => window.open(contract.signing_link, '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open Signing Link
                </Button>
              )}
            </div>
          </div>

          {/* Notes */}
          {contract.notes && (
            <div>
              <h3 className="font-semibold text-gray-800 mb-2">Notes</h3>
              <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{contract.notes}</p>
            </div>
          )}

          {/* Actions */}
          <div className="border-t pt-4 space-y-3">
            {contract.status === "Draft" && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-2 mb-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-blue-800">
                    This contract is in draft status. You can send it for signature when ready.
                  </p>
                </div>
                <Button
                  onClick={() => handleStatusChange("Pending Signature")}
                  disabled={isUpdating}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isUpdating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Mark as Sent for Signature
                </Button>
                <Button
                  onClick={handleSendContract}
                  disabled={isSending}
                  variant="outline"
                  className="w-full mt-2"
                >
                  {isSending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mail className="w-4 h-4 mr-2" />}
                  Send Contract via Email
                </Button>
              </div>
            )}

            {contract.status === "Pending Signature" && (
              <Button
                onClick={() => handleStatusChange("Signed")}
                disabled={isUpdating}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isUpdating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Mark as Signed
              </Button>
            )}

            {!["Voided", "Signed"].includes(contract.status) && (
              <Button
                onClick={handleVoid}
                disabled={isUpdating}
                variant="outline"
                className="w-full border-blue-300 text-blue-600 hover:bg-blue-50"
              >
                Void Contract
              </Button>
            )}
          </div>

          <div className="flex justify-end pt-4">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}