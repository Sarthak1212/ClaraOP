import React from 'react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Trash2, AlertTriangle } from "lucide-react";

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, campaignTitle, isDeleting }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] md:max-w-md bg-white border-0 rounded-2xl shadow-xl">
        <DialogHeader className="text-center pb-6">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-blue-600" />
          </div>
          <DialogTitle className="text-xl font-sans font-bold text-gray-800">
            Delete Campaign?
          </DialogTitle>
        </DialogHeader>
        
        <div className="text-center space-y-4">
          <p className="font-sans text-gray-600 text-base">
            Are you sure you want to delete "<strong>{campaignTitle}</strong>"?
          </p>
          <p className="font-sans text-sm text-gray-500 bg-blue-50 p-3 rounded-xl">
            💡 Don't worry! You can restore it from the bin if you change your mind.
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1 rounded-xl font-sans font-semibold"
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-sans font-bold"
          >
            {isDeleting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Campaign
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}