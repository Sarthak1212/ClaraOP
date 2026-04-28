import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format, addDays } from "date-fns";
import { toast } from "@/components/ui/use-toast";
import { FileText, X } from "lucide-react";
import { Invoice, OrgProfiles, User } from "@/api/api-client";

export default function NewInvoiceModal({ isOpen, onClose, onSuccess, campaigns, brands }) {
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [orgProfile, setOrgProfile] = useState(null);
  const [issueDate, setIssueDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dueDate, setDueDate] = useState("");

  const activeCampaigns = campaigns.filter(c => !c.is_deleted);
  const selectedCampaign = activeCampaigns.find(c => c.id === selectedCampaignId);
  const selectedBrand = brands.find(b => b.id === selectedCampaign?.brand_id);

  useEffect(() => {
    const loadOrg = async () => {
      try {
        const currentUser = await User.me();
        const orgProfiles = await OrgProfiles.filter({ created_by: currentUser.email });
        const profile = orgProfiles[0];
        setOrgProfile(profile);
        const terms = profile?.payment_terms_days || 14;
        setDueDate(format(addDays(new Date(), terms), 'yyyy-MM-dd'));
      } catch (e) {
        setDueDate(format(addDays(new Date(), 14), 'yyyy-MM-dd'));
      }
    };
    if (isOpen) loadOrg();
  }, [isOpen]);

  // Recalculate due date when issue date changes
  useEffect(() => {
    if (issueDate) {
      const terms = orgProfile?.payment_terms_days || 14;
      setDueDate(format(addDays(new Date(issueDate + 'T00:00:00'), terms), 'yyyy-MM-dd'));
    }
  }, [issueDate, orgProfile]);

  const exGst = selectedCampaign?.total_fee_agreed || 0;
  const gstPercent = selectedCampaign?.gst_percent || 10;
  const gstAmount = Math.round(exGst * gstPercent / 100 * 100) / 100;
  const incGst = Math.round((exGst + gstAmount) * 100) / 100;

  const handleCreate = async () => {
    if (!selectedCampaign) return;
    setIsCreating(true);

    try {
      const existingInvoices = await Invoice.list();
      const invoiceNumber = `INV-${String(existingInvoices.length + 1).padStart(4, '0')}`;

      await Invoice.create({
        campaign_id: selectedCampaign.id,
        org_id: orgProfile?.id || null,
        invoice_number: invoiceNumber,
        issue_date: issueDate,
        due_date: dueDate,
        amount_ex_gst: exGst,
        gst_amount: gstAmount,
        amount_inc_gst: incGst,
        status: 'Draft',
        can_send: true,
        reminder_count: 0,
        header_label_seller: orgProfile?.invoice_label_seller || null,
        header_label_seller_sub: orgProfile?.invoice_label_seller_sub || null,
        header_label_buyer: orgProfile?.invoice_label_buyer || null,
      });

      toast({
        title: "Invoice Created",
        description: `Invoice ${invoiceNumber} created for ${selectedCampaign.title}`,
        className: "bg-green-50 border-green-200"
      });

      setSelectedCampaignId("");
      onSuccess();
    } catch (error) {
      toast({ title: "Error Creating Invoice", description: error.message, variant: "destructive" });
    }

    setIsCreating(false);
  };

  const handleClose = () => {
    setSelectedCampaignId("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg p-0 rounded-2xl overflow-hidden border-0 shadow-2xl">
        {/* Gradient Header */}
        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 p-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-sans font-black text-xl">New Invoice</h2>
                <p className="text-emerald-100 text-xs font-sans">Create an invoice from an existing campaign</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Campaign Select */}
          <div className="space-y-1.5">
            <Label className="font-sans font-bold text-slate-700 text-sm">Campaign *</Label>
            <Select value={selectedCampaignId} onValueChange={setSelectedCampaignId}>
              <SelectTrigger className="rounded-xl h-11 font-sans text-sm">
                <SelectValue placeholder="Choose a campaign..." />
              </SelectTrigger>
              <SelectContent>
                {activeCampaigns.length === 0 ? (
                  <SelectItem value="none" disabled>No campaigns available</SelectItem>
                ) : (
                  activeCampaigns.map(c => {
                    const brand = brands.find(b => b.id === c.brand_id);
                    return (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title}{brand ? ` — ${brand.name}` : ""}
                      </SelectItem>
                    );
                  })
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="font-sans font-bold text-slate-700 text-sm">Issue Date</Label>
              <Input
                type="date"
                value={issueDate}
                onChange={e => setIssueDate(e.target.value)}
                className="rounded-xl h-11 font-sans text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="font-sans font-bold text-slate-700 text-sm">
                Due Date <span className="text-slate-400 font-normal">({orgProfile?.payment_terms_days || 14} day terms)</span>
              </Label>
              <Input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="rounded-xl h-11 font-sans text-sm"
              />
            </div>
          </div>

          {/* Fee Summary */}
          {selectedCampaign ? (
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span className="font-sans">Brand</span>
                <span className="font-bold">{selectedBrand?.name || "Unknown"}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="font-sans">Fee (ex. GST)</span>
                <span className="font-bold">${exGst.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="font-sans">GST ({gstPercent}%)</span>
                <span className="font-bold">${gstAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-emerald-200 pt-2 text-slate-800">
                <span className="font-sans font-black">Total (inc. GST)</span>
                <span className="font-black text-emerald-700 text-base">${incGst.toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-center text-slate-400 text-sm font-sans">
              Select a campaign to see fee details
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <Button variant="outline" onClick={handleClose} className="flex-1 rounded-xl font-sans font-bold h-11">
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!selectedCampaignId || isCreating}
              className="flex-1 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-sans font-black h-11 hover:opacity-90 transition-opacity"
            >
              {isCreating ? "Creating..." : "Create Invoice"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}