import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarIcon, RotateCcw, Trash2, ExternalLink } from "lucide-react";
import { format, addDays, differenceInDays } from "date-fns";
import { RightsLedger } from "@/api/api-client";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function RightsDetailModal({ rights, isOpen, onClose, onSuccess, campaigns, deliverables, brands }) {
  const [isLoading, setIsLoading] = useState(false);
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [renewalData, setRenewalData] = useState({
    new_end_date: addDays(new Date(rights?.end_date || new Date()), 90),
    renewal_fee: '',
    note: ''
  });

  if (!rights) return null;

  const campaign = campaigns?.find(c => c.id === rights.campaign_id);
  const brand = brands?.find(b => b.id === campaign?.brand_id);
  const deliverable = deliverables?.find(d => d.id === rights.deliverable_id);

  // Calculate status
  const getRightsStatus = () => {
    if (rights.voided) return { status: 'voided', label: 'Voided', urgent: false };
    if (!rights.end_date) return { status: 'active', label: 'Active', urgent: false };
    
    const today = new Date();
    const endDate = new Date(rights.end_date);
    const daysToExpiry = differenceInDays(endDate, today);
    
    if (daysToExpiry < 0) {
      return { status: 'expired', label: 'Expired', urgent: true, daysToExpiry };
    } else if (daysToExpiry <= 14) {
      return { status: 'expiring_soon', label: 'Expiring Soon', urgent: true, daysToExpiry };
    } else {
      return { status: 'active', label: 'Active', urgent: false, daysToExpiry };
    }
  };

  const rightsStatus = getRightsStatus();

  const getStatusColor = (status) => {
    const colors = {
      active: 'bg-green-100 text-green-700',
      expiring_soon: 'bg-yellow-100 text-yellow-700',
      expired: 'bg-blue-100 text-red-700',
      voided: 'bg-gray-100 text-gray-500'
    };
    return colors[status] || colors.active;
  };

  const handleRenew = async () => {
    setIsLoading(true);
    try {
      const updatedRights = {
        ...rights,
        end_date: format(renewalData.new_end_date, 'yyyy-MM-dd'),
        notes: `${rights.notes || ''}\nRenewed on ${format(new Date(), 'dd MMM yyyy')} to ${format(renewalData.new_end_date, 'dd MMM yyyy')}${renewalData.note ? ` - ${renewalData.note}` : ''}`
      };

      await RightsLedger.update(rights.id, updatedRights);

      // TODO: If renewal_fee is provided, create invoice draft
      // This would require Invoice entity integration

      toast({
        title: "Rights Renewed",
        description: `Rights extended to ${format(renewalData.new_end_date, 'dd MMM yyyy')}`,
        className: "bg-green-50 border-green-200"
      });

      setShowRenewModal(false);
      onSuccess?.();
    } catch (error) {
      toast({
        title: "Renewal Failed",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleVoid = async () => {
    setIsLoading(true);
    try {
      await RightsLedger.update(rights.id, {
        voided: true,
        notes: `${rights.notes || ''}\nVoided on ${format(new Date(), 'dd MMM yyyy HH:mm')} AEST`
      });

      toast({
        title: "Rights Voided",
        description: "This rights record has been marked as void",
        className: "bg-yellow-50 border-yellow-200"
      });

      onSuccess?.();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="w-[95vw] md:max-w-4xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-white to-purple-50/30 border-0 rounded-3xl shadow-2xl">
          <DialogHeader className="pb-6 pt-2">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl md:text-2xl font-bold text-gray-800">
                {rights.title}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Badge className={`${getStatusColor(rightsStatus.status)}`}>
                  {rightsStatus.label}
                </Badge>
                {rightsStatus.daysToExpiry !== undefined && (
                  <Badge variant="outline" className="text-gray-600">
                    {rightsStatus.daysToExpiry < 0 
                      ? `${Math.abs(rightsStatus.daysToExpiry)} days ago`
                      : `${rightsStatus.daysToExpiry} days left`
                    }
                  </Badge>
                )}
              </div>
            </div>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Linked Items */}
            {(campaign || deliverable) && (
              <div className="p-4 bg-purple-50 rounded-2xl shadow-sm">
                <h3 className="font-bold text-purple-700 mb-3">Linked Items</h3>
                <div className="flex flex-wrap gap-2">
                  {campaign && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl">
                      <ExternalLink className="w-4 h-4 text-purple-600" />
                      <span className="text-sm">
                        <strong>Campaign:</strong> {campaign.title}
                      </span>
                    </div>
                  )}
                  {brand && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl">
                      <ExternalLink className="w-4 h-4 text-blue-600" />
                      <span className="text-sm">
                        <strong>Brand:</strong> {brand.name}
                      </span>
                    </div>
                  )}
                  {deliverable && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl">
                      <ExternalLink className="w-4 h-4 text-green-600" />
                      <span className="text-sm">
                        <strong>Deliverable:</strong> {deliverable.type}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Usage Terms */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 bg-white/60 rounded-2xl shadow-sm">
                <h3 className="font-bold text-gray-700 mb-3">Usage Terms</h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <strong>Scope:</strong> {rights.scope_of_use}
                    {rights.scope_custom_text && (
                      <p className="text-gray-600 mt-1">{rights.scope_custom_text}</p>
                    )}
                  </div>
                  <div>
                    <strong>Geography:</strong> {rights.geography ? rights.geography.join(', ') : 'Not specified'}
                  </div>
                  <div>
                    <strong>Duration:</strong> {format(new Date(rights.start_date), 'MMM d, yyyy')} - {format(new Date(rights.end_date), 'MMM d, yyyy')}
                  </div>
                  <div>
                    <strong>Reminders:</strong> {rights.reminder_enabled ? 'Enabled' : 'Disabled'}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white/60 rounded-2xl shadow-sm">
                <h3 className="font-bold text-gray-700 mb-3">Financial</h3>
                <div className="space-y-2 text-sm">
                  {rights.rights_fee ? (
                    <div>
                      <strong>Rights Fee:</strong> ${rights.rights_fee.toLocaleString()}
                    </div>
                  ) : (
                    <div className="text-gray-500">No fee specified</div>
                  )}
                  {rights.invoice_id && (
                    <div>
                      <strong>Invoice:</strong> <span className="text-blue-600">#{rights.invoice_id}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Notes */}
            {rights.notes && (
              <div className="p-4 bg-white/60 rounded-2xl shadow-sm">
                <h3 className="font-bold text-gray-700 mb-3">Notes & History</h3>
                <p className="text-sm text-gray-700 whitespace-pre-line">{rights.notes}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-gray-200">
              {!rights.voided && (
                <>
                  <Button
                    onClick={() => setShowRenewModal(true)}
                    className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-2xl shadow-sm"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Renew Rights
                  </Button>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="flex-1 rounded-2xl shadow-sm border-blue-200 text-blue-600 hover:bg-blue-50"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Mark Void
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Mark Rights as Void?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will mark the rights record as void and dim it in the list. This action can be undone by editing the record.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleVoid} disabled={isLoading}>
                          Mark Void
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
              
              <Button
                variant="outline"
                onClick={onClose}
                className="rounded-2xl shadow-sm"
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Renewal Modal */}
      <Dialog open={showRenewModal} onOpenChange={setShowRenewModal}>
        <DialogContent className="w-[95vw] md:max-w-lg bg-white border-0 rounded-2xl shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-gray-800">Renew Rights</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>New End Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start rounded-xl">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(renewalData.new_end_date, 'PPP')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={renewalData.new_end_date}
                    onSelect={(date) => setRenewalData({...renewalData, new_end_date: date})}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Renewal Fee (Optional)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={renewalData.renewal_fee}
                onChange={(e) => setRenewalData({...renewalData, renewal_fee: e.target.value})}
                placeholder="0.00"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label>Note (Optional)</Label>
              <Textarea
                value={renewalData.note}
                onChange={(e) => setRenewalData({...renewalData, note: e.target.value})}
                placeholder="Reason for renewal..."
                className="rounded-xl h-16"
              />
            </div>
            
            <div className="flex gap-3 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setShowRenewModal(false)}
                className="flex-1 rounded-xl"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleRenew} 
                disabled={isLoading}
                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl"
              >
                {isLoading ? 'Renewing...' : 'Renew Rights'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}