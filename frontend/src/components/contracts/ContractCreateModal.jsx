import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileUp, X, Loader2 } from "lucide-react";
import { Contract, UploadFile } from "@/api/api-client";

export default function ContractCreateModal({ isOpen, onClose, onSuccess, campaigns }) {
  const [formData, setFormData] = useState({
    title: "",
    campaign_id: "",
    notes: "",
    recipients: [{ name: "", email: "", role: "Client" }]
  });
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await UploadFile({ file });
      setUploadedFile({ url: file_url, name: file.name });
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("Failed to upload file. Please try again.");
    }
    setIsUploading(false);
  };

  const handleAddRecipient = () => {
    setFormData({
      ...formData,
      recipients: [...formData.recipients, { name: "", email: "", role: "Client" }]
    });
  };

  const handleRemoveRecipient = (index) => {
    setFormData({
      ...formData,
      recipients: formData.recipients.filter((_, i) => i !== index)
    });
  };

  const handleRecipientChange = (index, field, value) => {
    const updatedRecipients = [...formData.recipients];
    updatedRecipients[index][field] = value;
    setFormData({ ...formData, recipients: updatedRecipients });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.campaign_id) {
      alert("Please fill in all required fields");
      return;
    }

    if (!uploadedFile) {
      alert("Please upload a contract document");
      return;
    }

    setIsSubmitting(true);
    try {
      const contractData = {
        title: formData.title,
        campaign_id: formData.campaign_id,
        notes: formData.notes,
        document_url: uploadedFile.url,
        status: "Draft",
        recipients_json: JSON.stringify(formData.recipients)
      };

      await Contract.create(contractData);
      onSuccess();
      handleClose();
    } catch (error) {
      console.error("Error creating contract:", error);
      alert("Failed to create contract. Please try again.");
    }
    setIsSubmitting(false);
  };

  const handleClose = () => {
    setFormData({
      title: "",
      campaign_id: "",
      notes: "",
      recipients: [{ name: "", email: "", role: "Client" }]
    });
    setUploadedFile(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-sans font-bold text-gray-800">
            Upload Contract
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label className="font-sans font-semibold">Contract Title *</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Brand Partnership Agreement"
              className="mt-1"
              required
            />
          </div>

          <div>
            <Label className="font-sans font-semibold">Campaign *</Label>
            <Select value={formData.campaign_id} onValueChange={(value) => setFormData({ ...formData, campaign_id: value })}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select campaign" />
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

          <div>
            <Label className="font-sans font-semibold">Upload Contract Document *</Label>
            <div className="mt-2">
              {uploadedFile ? (
                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                  <span className="text-sm text-green-700 font-medium">{uploadedFile.name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setUploadedFile(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-400 transition-colors">
                  <FileUp className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-sm text-gray-600">Click to upload PDF or Word document</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={isUploading}
                  />
                  {isUploading && (
                    <div className="mt-2 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-sm text-gray-500">Uploading...</span>
                    </div>
                  )}
                </label>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="font-sans font-semibold">Recipients</Label>
              <Button type="button" variant="outline" size="sm" onClick={handleAddRecipient}>
                Add Recipient
              </Button>
            </div>
            <div className="space-y-3">
              {formData.recipients.map((recipient, index) => (
                <div key={index} className="flex gap-2 items-start p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 space-y-2">
                    <Input
                      placeholder="Name"
                      value={recipient.name}
                      onChange={(e) => handleRecipientChange(index, "name", e.target.value)}
                      className="text-sm"
                    />
                    <Input
                      placeholder="Email"
                      type="email"
                      value={recipient.email}
                      onChange={(e) => handleRecipientChange(index, "email", e.target.value)}
                      className="text-sm"
                    />
                    <Select value={recipient.role} onValueChange={(value) => handleRecipientChange(index, "role", value)}>
                      <SelectTrigger className="text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Client">Client</SelectItem>
                        <SelectItem value="Brand">Brand</SelectItem>
                        <SelectItem value="Agency">Agency</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {formData.recipients.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveRecipient(index)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label className="font-sans font-semibold">Notes</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any additional notes about this contract..."
              className="mt-1"
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || isUploading} className="bg-blue-600 text-white">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Contract"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}