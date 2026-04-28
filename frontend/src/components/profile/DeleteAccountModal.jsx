
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { User, OrgProfiles, Campaign, Deliverable, Invoice, Payment, RightsLedger, Brand, Creator, InvoiceTemplates, OrgSettings } from "@/api/api-client";

const userOwnedEntities = [
  OrgProfiles, Campaign, Deliverable, Invoice, Payment,
  RightsLedger, Brand, Creator, InvoiceTemplates, OrgSettings
];

// Beta entities are loaded dynamically to avoid errors if they don't exist
const betaEntities = [
  'nx_connected_accounts', 'nx_email_intake_queue', 
  'nx_parsed_campaign_drafts', 'nx_app_events'
];

export default function DeleteAccountModal({ isOpen, onClose }) {
  const [confirmationText, setConfirmationText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (confirmationText !== 'DELETE') {
      toast({
        title: "Confirmation Mismatch",
        description: "Please type DELETE to confirm.",
        variant: "destructive",
      });
      return;
    }
    
    setIsDeleting(true);
    
    try {
      const currentUser = await User.me();
      
      // Delete records from standard entities
      for (const Entity of userOwnedEntities) {
        const records = await Entity.filter({ created_by: currentUser.email });
        const deletePromises = records.map(record => Entity.delete(record.id));
        if (deletePromises.length > 0) {
          await Promise.all(deletePromises);
        }
      }

      // Delete records from beta entities
      const betaEntityMap = await import('@/api/api-client');
      for (const entityName of betaEntities) {
        try {
          const Entity = betaEntityMap[entityName];
          if (!Entity) { console.log(`Skipping: ${entityName}`); continue; }
          // These entities use user_id instead of created_by
          const records = await Entity.filter({ user_id: currentUser.id });
          const deletePromises = records.map(record => Entity.delete(record.id));
          if (deletePromises.length > 0) {
            await Promise.all(deletePromises);
          }
        } catch (e) {
          console.log(`Skipping deletion for non-existent beta entity: ${entityName}`);
        }
      }

      toast({
        title: "Account Data Deleted",
        description: "All your data has been permanently removed. Note: Your user account still exists and you'll need to contact support to fully delete it.",
        className: "bg-orange-50 border-orange-200"
      });

      // Don't log out automatically since the user account still exists
      onClose();

    } catch (error) {
      toast({
        title: "Deletion Failed",
        description: error.message || "An error occurred while deleting your data. Please contact support.",
        variant: "destructive",
      });
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-white border-blue-200 border-2 rounded-2xl shadow-2xl">
        <DialogHeader>
          <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
            <AlertTriangle className="h-6 w-6 text-blue-600" aria-hidden="true" />
          </div>
          <DialogTitle className="text-2xl font-sans font-bold text-slate-800 pt-2">Delete Account Data</DialogTitle>
          <DialogDescription className="text-slate-600 text-base py-2">
            This will permanently delete all your campaigns, invoices, and profile data. 
            <br/><br/>
            <strong>Note:</strong> Your user account will remain active. To fully delete your account, please contact support through the feedback button in the sidebar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Label htmlFor="delete-confirm" className="font-bold text-slate-700">
            To confirm data deletion, please type "DELETE" below:
          </Label>
          <Input
            id="delete-confirm"
            value={confirmationText}
            onChange={(e) => setConfirmationText(e.target.value)}
            className="font-mono tracking-widest text-center"
            placeholder="DELETE"
          />
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-xl flex-1 font-bold"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={isDeleting || confirmationText !== 'DELETE'}
            className="flex-1 rounded-xl font-bold bg-blue-600 hover:bg-blue-700"
          >
            {isDeleting ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                DELETING DATA...
              </>
            ) : (
              <>
                <Trash2 className="w-5 h-5 mr-2" />
                Delete My Data
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
