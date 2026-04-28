
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Link as LinkIcon, Upload, Check, X, FileText } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { UploadFile, Deliverable } from "@/api/api-client";

export default function ProofUpload({ deliverable, onUpdate }) {
  const [isUploading, setIsUploading] = useState(false);
  const [postUrl, setPostUrl] = useState(deliverable.post_url || '');
  const [metrics, setMetrics] = useState(deliverable.metrics_json || '');
  const [showForm, setShowForm] = useState(false);
  const [newStatus, setNewStatus] = useState(deliverable.status);
  const [uploadProgress, setUploadProgress] = useState('');

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    setIsUploading(true);
    setUploadProgress('Preparing files...');
    
    try {
      const uploadPromises = files.map(async (file, index) => {
        setUploadProgress(`Uploading file ${index + 1} of ${files.length}...`);
        // The integration expects a 'file' object with the file data
        return await UploadFile({ file: file });
      });
      
      const results = await Promise.all(uploadPromises);
      const newFileUrls = results.map(r => r.file_url);
      
      const existingFiles = deliverable.proof_files || [];
      const updatedFiles = [...existingFiles, ...newFileUrls];
      
      setUploadProgress('Saving proof...');
      
      await Deliverable.update(deliverable.id, {
        proof_files: updatedFiles
      });

      toast({
        title: "Upload Successful",
        description: `${files.length} file(s) have been uploaded as proof.`,
        className: "bg-green-50 border-green-200"
      });
      onUpdate?.();
      
    } catch (error) {
      console.error('Upload failed:', error);
      toast({
        title: "Upload Failed",
        description: error.message || "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    }
    
    setIsUploading(false);
    setUploadProgress('');
  };

  const handleSaveDetails = async () => {
    try {
      const updateData = {
        post_url: postUrl,
        metrics_json: metrics,
        status: newStatus
      };

      await Deliverable.update(deliverable.id, updateData);
      
      console.log('Details saved successfully');
      setShowForm(false);
      onUpdate?.();
      
    } catch (error) {
      console.error('Save failed:', error);
      alert(`Save failed: ${error.message}`);
    }
  };

  const removeFile = async (indexToRemove) => {
    const updatedFiles = deliverable.proof_files?.filter((_, index) => index !== indexToRemove) || [];
    
    try {
      await Deliverable.update(deliverable.id, {
        proof_files: updatedFiles
      });
      
      console.log('File removed successfully');
      onUpdate?.();
      
    } catch (error) {
      console.error('Remove failed:', error);
      alert('Failed to remove file');
    }
  };

  const hasProof = deliverable.post_url || (deliverable.proof_files && deliverable.proof_files.length > 0);

  const getStatusColor = (status) => {
    const colors = {
      Planned: 'bg-gray-100 text-gray-700',
      Submitted: 'bg-blue-100 text-blue-700',
      Approved: 'bg-green-100 text-green-700',
      Live: 'bg-purple-100 text-purple-700'
    };
    return colors[status] || colors.Planned;
  };

  return (
    <div className="space-y-4">
      <div className={`bg-gradient-to-br ${hasProof ? 'from-green-50 to-emerald-100' : 'from-white/80 to-purple-50/40'} rounded-3xl shadow-sm p-6`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl shadow-sm flex items-center justify-center ${
              hasProof ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
            }`}>
              {hasProof ? <Check className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-bold text-gray-800">{deliverable.type}</h3>
              <div className="flex items-center gap-2 mt-1">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(deliverable.status)}`}>
                  {deliverable.status}
                </span>
                <p className="text-sm text-gray-600">{hasProof ? 'Proof submitted' : 'Proof needed'}</p>
              </div>
            </div>
          </div>
          
          <Button
            onClick={() => setShowForm(!showForm)}
            variant="outline"
            size="sm"
            className="rounded-xl"
          >
            {showForm ? 'Cancel' : 'Add Proof'}
          </Button>
        </div>

        {/* Existing proof display */}
        {hasProof && !showForm && (
          <div className="space-y-3 mb-4">
            {deliverable.post_url && (
              <div className="flex items-center gap-2 p-3 bg-white/60 rounded-xl">
                <LinkIcon className="w-4 h-4 text-blue-500" />
                <a href={deliverable.post_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate">
                  {deliverable.post_url}
                </a>
              </div>
            )}
            
            {deliverable.proof_files && deliverable.proof_files.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">Uploaded Files:</p>
                {deliverable.proof_files.map((fileUrl, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-white/60 rounded-xl">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <FileText className="w-4 h-4 text-purple-500 flex-shrink-0" />
                      <a 
                        href={fileUrl} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-blue-600 hover:underline truncate text-sm"
                      >
                        Proof File {index + 1}
                      </a>
                    </div>
                    <Button
                      onClick={() => removeFile(index)}
                      variant="ghost"
                      size="sm"
                      className="text-blue-600 hover:text-red-700 ml-2 flex-shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {showForm && (
          <div className="space-y-4 p-4 bg-white/60 rounded-2xl">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Planned">Planned</SelectItem>
                  <SelectItem value="Submitted">Submitted</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Live">Live</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="postUrl">Post URL</Label>
              <Input
                id="postUrl"
                placeholder="https://instagram.com/p/..."
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fileUpload">Upload Screenshots/Videos</Label>
              <div className="relative">
                <Input
                  id="fileUpload"
                  type="file"
                  multiple
                  accept="image/*,video/*,.pdf"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="rounded-xl file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                />
                <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                  <Upload className="w-4 h-4" />
                  <span>Select files from your device</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="metrics">Performance Metrics (JSON)</Label>
              <Textarea
                id="metrics"
                placeholder='{ "views": 10000, "likes": 500, "comments": 25 }'
                value={metrics}
                onChange={(e) => setMetrics(e.target.value)}
                className="rounded-xl h-20"
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSaveDetails}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-2xl"
              >
                <Check className="w-4 h-4 mr-2" />
                Save Proof
              </Button>
            </div>
          </div>
        )}

        {isUploading && (
          <div className="flex flex-col items-center justify-center py-4 space-y-2">
            <div className="flex items-center gap-2 text-purple-600">
              <div className="w-5 h-5 border-2 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
              <span className="font-medium">Uploading...</span>
            </div>
            {uploadProgress && (
              <p className="text-sm text-gray-600 text-center">{uploadProgress}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
