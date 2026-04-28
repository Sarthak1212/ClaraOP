import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, FileText, Download } from "lucide-react";
import { Contract, UploadFile } from "@/api/api-client";

const CONTRACT_TEMPLATE = {
  title: "Standard Engagement Agreement",
  sections: [
    {
      title: "1. Parties",
      fields: [
        { key: "client_name", label: "Client / Brand / Organizer", type: "text", required: true },
        { key: "creator_legal_name", label: "Creator / Performer Legal Name", type: "text", required: true }
      ]
    },
    {
      title: "2. Scope of Engagement",
      fields: [
        { key: "engagement_type", label: "Type of engagement", type: "select", options: ["Campaign", "Show", "Appearance", "Content Creation"], required: true },
        { key: "description", label: "Description", type: "textarea", required: true },
        { key: "deliverables", label: "Deliverables", type: "textarea" },
        { key: "dates_location", label: "Date(s) and location(s)", type: "text", required: true }
      ]
    },
    {
      title: "3. Fees & Payment Terms",
      fields: [
        { key: "total_fee", label: "Total Fee (Amount)", type: "number", required: true },
        { key: "currency", label: "Currency", type: "select", options: ["AUD", "USD", "EUR", "GBP", "CAD"], required: true },
        { key: "payment_structure", label: "Payment structure", type: "select", options: ["Full payment upfront", "Split payment", "Payment after completion"], required: true },
        { key: "payment_due_date", label: "Payment due date", type: "text", required: true },
        { key: "late_payment_terms", label: "Late payment terms (optional)", type: "text" }
      ]
    },
    {
      title: "4. Expenses",
      fields: [
        { key: "expenses_reimbursed", label: "Expenses", type: "select", options: ["No expenses reimbursed", "Expenses reimbursed with receipts"], required: true },
        { key: "expense_limit", label: "Expense limit (if applicable)", type: "text" }
      ]
    },
    {
      title: "5. Cancellation & Rescheduling",
      fields: [
        { key: "cancellation_by_client", label: "Cancellation by Client", type: "select", options: ["Full fee payable", "Partial fee payable", "No fee payable"], required: true },
        { key: "rescheduling_terms", label: "Rescheduling terms", type: "text" }
      ]
    },
    {
      title: "7. Usage Rights & Licensing",
      fields: [
        { key: "usage_type", label: "Usage type", type: "multi-select", options: ["Organic social", "Paid ads", "Internal use", "Promotional material"], required: true },
        { key: "usage_duration", label: "Duration", type: "text", required: true },
        { key: "geography", label: "Geography", type: "text", required: true },
        { key: "modification_rights", label: "Modification rights", type: "select", options: ["Allowed", "Not allowed"], required: true }
      ]
    },
    {
      title: "8. Recording & Distribution",
      fields: [
        { key: "recording_permitted", label: "Recording", type: "select", options: ["Permitted", "Prohibited"], required: true },
        { key: "recording_usage", label: "Usage limited to (if permitted)", type: "text" },
        { key: "distribution_channels", label: "Distribution channels", type: "text" },
        { key: "monetization", label: "Monetization", type: "select", options: ["Allowed", "Not allowed"] }
      ]
    },
    {
      title: "9. Approvals",
      fields: [
        { key: "content_approval_required", label: "Content approval required", type: "select", options: ["Yes", "No"], required: true },
        { key: "approval_timeframe", label: "Approval timeframe (days)", type: "text" }
      ]
    },
    {
      title: "13. Governing Law",
      fields: [
        { key: "governing_law", label: "Governed by the laws of", type: "text", required: true }
      ]
    }
  ]
};

export default function ContractDraftModal({ isOpen, onClose, onSuccess, campaigns, brands, creators }) {
  const [formData, setFormData] = useState({});
  const [selectedCampaign, setSelectedCampaign] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleFieldChange = (key, value) => {
    setFormData({ ...formData, [key]: value });
  };

  const handleCampaignSelect = (campaignId) => {
    setSelectedCampaign(campaignId);
    const campaign = campaigns.find(c => c.id === campaignId);
    if (campaign) {
      const brand = brands.find(b => b.id === campaign.brand_id);
      const creator = creators.find(c => c.id === campaign.creator_id);
      
      // Pre-fill fields based on campaign data
      setFormData({
        ...formData,
        client_name: brand?.name || "",
        creator_legal_name: creator?.legal_name || creator?.display_name || "",
        engagement_type: "Campaign",
        description: campaign.title || "",
        total_fee: campaign.total_fee_agreed || "",
        currency: campaign.currency || "AUD",
        dates_location: campaign.due_date ? `Due: ${campaign.due_date}` : ""
      });
    }
  };

  const generateContractText = () => {
    let contractText = `${CONTRACT_TEMPLATE.title}\n\n`;
    
    CONTRACT_TEMPLATE.sections.forEach(section => {
      contractText += `${section.title}\n\n`;
      
      if (section.title === "1. Parties") {
        contractText += `This Agreement is entered into between:\n\n`;
        contractText += `Client / Brand / Organizer: ${formData.client_name || "___________"}\n\n`;
        contractText += `Creator / Performer: ${formData.creator_legal_name || "___________"}\n\n`;
      } else if (section.title === "2. Scope of Engagement") {
        contractText += `The Creator agrees to provide the following services:\n\n`;
        contractText += `Type of engagement: ${formData.engagement_type || "___________"}\n\n`;
        contractText += `Description: ${formData.description || "___________"}\n\n`;
        contractText += `Deliverables: ${formData.deliverables || "N/A"}\n\n`;
        contractText += `Date(s) and location(s): ${formData.dates_location || "___________"}\n\n`;
      } else if (section.title === "3. Fees & Payment Terms") {
        contractText += `Total Fee: ${formData.total_fee ? `${formData.currency} $${formData.total_fee}` : "___________"}\n\n`;
        contractText += `Payment structure: ${formData.payment_structure || "___________"}\n\n`;
        contractText += `Payment due date: ${formData.payment_due_date || "___________"}\n\n`;
        if (formData.late_payment_terms) contractText += `Late payment terms: ${formData.late_payment_terms}\n\n`;
      } else if (section.title === "4. Expenses") {
        contractText += `${formData.expenses_reimbursed || "No expenses reimbursed"}\n\n`;
        if (formData.expense_limit) contractText += `Limit: ${formData.expense_limit}\n\n`;
      } else if (section.title === "5. Cancellation & Rescheduling") {
        contractText += `Cancellation by Client: ${formData.cancellation_by_client || "___________"}\n\n`;
        if (formData.rescheduling_terms) contractText += `Rescheduling terms: ${formData.rescheduling_terms}\n\n`;
      } else if (section.title === "7. Usage Rights & Licensing") {
        contractText += `Unless otherwise stated:\n\n`;
        contractText += `• Creator retains ownership of all original content.\n`;
        contractText += `• Client is granted usage rights as defined below.\n\n`;
        contractText += `Client is granted:\n\n`;
        contractText += `Usage type: ${formData.usage_type || "___________"}\n\n`;
        contractText += `Duration: ${formData.usage_duration || "___________"}\n\n`;
        contractText += `Geography: ${formData.geography || "___________"}\n\n`;
        contractText += `Modification rights: ${formData.modification_rights || "___________"}\n\n`;
        contractText += `Any usage outside this scope requires written approval and additional fees.\n\n`;
      } else if (section.title === "8. Recording & Distribution") {
        contractText += `Recording: ${formData.recording_permitted || "___________"}\n\n`;
        if (formData.recording_permitted === "Permitted") {
          contractText += `Usage limited to: ${formData.recording_usage || "___________"}\n\n`;
          contractText += `Distribution channels: ${formData.distribution_channels || "___________"}\n\n`;
          contractText += `Monetization: ${formData.monetization || "___________"}\n\n`;
        }
      } else if (section.title === "9. Approvals") {
        contractText += `Content approval required: ${formData.content_approval_required || "___________"}\n\n`;
        if (formData.content_approval_required === "Yes") {
          contractText += `Approval timeframe: ${formData.approval_timeframe || "___________"} days\n\n`;
        }
      } else if (section.title === "13. Governing Law") {
        contractText += `This Agreement is governed by the laws of ${formData.governing_law || "___________"}.\n\n`;
      }
    });

    // Add standard clauses
    contractText += `6. Intellectual Property & Content Ownership\n\n`;
    contractText += `Unless otherwise stated:\n`;
    contractText += `• Creator retains ownership of all original content.\n`;
    contractText += `• Client is granted usage rights as defined in Section 7.\n\n`;
    
    contractText += `10. Confidentiality\n\n`;
    contractText += `Both parties agree to keep confidential any non-public information shared during the engagement.\n\n`;
    
    contractText += `11. Independent Contractor\n\n`;
    contractText += `The Creator is an independent contractor. No employment relationship is created.\n\n`;
    
    contractText += `12. Limitation of Liability\n\n`;
    contractText += `Neither party shall be liable for indirect or consequential damages beyond the fees paid.\n\n`;
    
    contractText += `14. Entire Agreement\n\n`;
    contractText += `This document constitutes the entire agreement between the parties.\n\n`;
    
    contractText += `✍️ Signatures\n\n`;
    contractText += `Client Signature: ___________________\n`;
    contractText += `Creator Signature: __________________\n`;
    contractText += `Date: ___________________\n`;

    return contractText;
  };

  const handleGenerate = async () => {
    if (!selectedCampaign) {
      alert("Please select a campaign");
      return;
    }

    const requiredFields = CONTRACT_TEMPLATE.sections
      .flatMap(s => s.fields)
      .filter(f => f.required)
      .map(f => f.key);

    const missingFields = requiredFields.filter(key => !formData[key]);
    if (missingFields.length > 0) {
      alert("Please fill in all required fields");
      return;
    }

    setIsGenerating(true);
    try {
      const contractText = generateContractText();
      
      // Create a text file blob
      const blob = new Blob([contractText], { type: 'text/plain' });
      const file = new File([blob], `contract-${Date.now()}.txt`, { type: 'text/plain' });
      
      // Upload the file
      const { file_url } = await UploadFile({ file });

      // Create contract record
      const contractData = {
        title: `${formData.engagement_type || "Contract"} - ${formData.client_name || "Client"}`,
        campaign_id: selectedCampaign,
        document_url: file_url,
        status: "Draft",
        notes: `Auto-generated from template on ${new Date().toLocaleDateString()}`
      };

      await Contract.create(contractData);
      
      // Also download the file for user
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `contract-${formData.client_name || "draft"}.txt`;
      a.click();
      URL.revokeObjectURL(downloadUrl);

      onSuccess();
      handleClose();
    } catch (error) {
      console.error("Error generating contract:", error);
      alert("Failed to generate contract. Please try again.");
    }
    setIsGenerating(false);
  };

  const handleClose = () => {
    setFormData({});
    setSelectedCampaign("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-sans font-bold text-gray-800 flex items-center gap-2">
            <FileText className="w-6 h-6 text-purple-600" />
            Draft Contract from Template
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              Fill in the fields below to generate a standard engagement agreement. The contract will be saved and available for download.
            </p>
          </div>

          <div>
            <Label className="font-sans font-semibold">Campaign *</Label>
            <Select value={selectedCampaign} onValueChange={handleCampaignSelect}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select campaign to link" />
              </SelectTrigger>
              <SelectContent>
                {campaigns.map((campaign) => (
                  <SelectItem key={campaign.id} value={campaign.id}>
                    {campaign.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {CONTRACT_TEMPLATE.sections.map((section) => (
            <div key={section.title} className="border-t pt-4">
              <h3 className="font-sans font-bold text-lg text-gray-800 mb-3">{section.title}</h3>
              <div className="space-y-3">
                {section.fields.map((field) => (
                  <div key={field.key}>
                    <Label className="font-sans text-sm">
                      {field.label} {field.required && <span className="text-blue-600">*</span>}
                    </Label>
                    {field.type === "text" || field.type === "number" ? (
                      <Input
                        type={field.type}
                        value={formData[field.key] || ""}
                        onChange={(e) => handleFieldChange(field.key, e.target.value)}
                        className="mt-1"
                        required={field.required}
                      />
                    ) : field.type === "textarea" ? (
                      <Textarea
                        value={formData[field.key] || ""}
                        onChange={(e) => handleFieldChange(field.key, e.target.value)}
                        className="mt-1"
                        rows={3}
                        required={field.required}
                      />
                    ) : field.type === "select" ? (
                      <Select value={formData[field.key] || ""} onValueChange={(value) => handleFieldChange(field.key, value)}>
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
                        </SelectTrigger>
                        <SelectContent>
                          {field.options.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : field.type === "multi-select" ? (
                      <Input
                        value={formData[field.key] || ""}
                        onChange={(e) => handleFieldChange(field.key, e.target.value)}
                        placeholder="Enter comma-separated values"
                        className="mt-1"
                        required={field.required}
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button onClick={handleGenerate} disabled={isGenerating} className="bg-blue-600 text-white">
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Generate & Save Contract
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}