import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarIcon, Plus, AlertCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, addDays } from "date-fns";
import { Deliverable } from "@/api/api-client";
import { toast } from "@/components/ui/use-toast";

export default function DeliverableCreateModal({ isOpen, onClose, onSuccess, campaignId }) {
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  
  const [formData, setFormData] = useState({
    type: '',
    due_date: addDays(new Date(), 7),
    channel: '',
    channel_other: '',
    views_achieved: '',
    days_to_achieve_views: '',
    fee_portion: '',
    notes: ''
  });

  const validateForm = () => {
    const newErrors = {};
    if (!formData.type) newErrors.type = 'Deliverable type is required';
    if (!formData.due_date) newErrors.due_date = 'Due date is required';
    if (!formData.channel) newErrors.channel = 'Channel is required';
    if (formData.channel === 'Other' && !formData.channel_other?.trim()) newErrors.channel_other = 'Please specify the channel';
    if (!formData.views_achieved) newErrors.views_achieved = 'Views achieved is required';
    if (!formData.days_to_achieve_views) newErrors.days_to_achieve_views = 'Days to achieve is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setIsLoading(true);
    try {
      const deliverableData = {
        ...formData,
        campaign_id: campaignId,
        channel: formData.channel === 'Other' ? formData.channel_other : formData.channel,
        fee_portion: parseFloat(formData.fee_portion) || null,
        views_achieved: parseFloat(formData.views_achieved) || null,
        days_to_achieve_views: parseFloat(formData.days_to_achieve_views) || null,
        due_date: format(formData.due_date, 'yyyy-MM-dd'),
        status: 'Planned'
      };
      delete deliverableData.channel_other;
      
      const newDeliverable = await Deliverable.create(deliverableData);
      
      toast({
        title: "Deliverable Added",
        description: `"${newDeliverable.type}" has been added to the campaign.`,
        className: "bg-green-50 border-green-200"
      });
      
      onSuccess?.(newDeliverable);
      handleClose();
      
    } catch (error) {
      toast({
        title: "Error Adding Deliverable",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const resetForm = () => {
    setFormData({
      type: '',
      due_date: addDays(new Date(), 7),
      channel: '',
      channel_other: '',
      views_achieved: '',
      days_to_achieve_views: '',
      fee_portion: '',
      notes: ''
    });
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] md:max-w-lg bg-white border-0 rounded-2xl shadow-xl p-8">
        <DialogHeader className="pb-4 relative">
          <DialogTitle className="text-xl font-bold text-gray-800 flex items-center">
            <Plus className="w-5 h-5 mr-2 text-purple-600" />
            Add New Deliverable
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="type" className="font-medium text-gray-700">Deliverable Type *</Label>
            <Input
              id="type"
              value={formData.type}
              onChange={(e) => setFormData({...formData, type: e.target.value})}
              placeholder="e.g., Instagram Reel"
              className={`rounded-xl border-gray-300 focus:ring-purple-500 focus:border-purple-500 ${errors.type ? 'border-blue-500' : ''}`}
            />
            {errors.type && <p className="text-sm text-blue-600 flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{errors.type}</p>}
          </div>

          <div className="space-y-2">
            <Label className="font-medium text-gray-700">Due Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start font-normal rounded-xl border-gray-300 text-gray-700">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formData.due_date ? format(formData.due_date, 'PPP') : 'Select date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={formData.due_date} onSelect={(d) => setFormData({...formData, due_date: d})} />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label className="font-medium text-gray-700">Channel *</Label>
            <Select value={formData.channel} onValueChange={(v) => setFormData({...formData, channel: v, channel_other: ''})}>
              <SelectTrigger className={`rounded-xl border-gray-300 ${errors.channel ? 'border-blue-500' : ''}`}>
                <SelectValue placeholder="Select a channel" />
              </SelectTrigger>
              <SelectContent>
                {["Instagram","TikTok","YouTube","Facebook","X (Twitter)","LinkedIn","Pinterest","Snapchat","Other"].map(ch => (
                  <SelectItem key={ch} value={ch}>{ch}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.channel && <p className="text-sm text-blue-600 flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{errors.channel}</p>}
            {formData.channel === 'Other' && (
              <div className="mt-2">
                <Input
                  value={formData.channel_other}
                  onChange={(e) => setFormData({...formData, channel_other: e.target.value})}
                  placeholder="Please specify the channel..."
                  className={`rounded-xl border-gray-300 focus:ring-purple-500 focus:border-purple-500 ${errors.channel_other ? 'border-blue-500' : ''}`}
                />
                {errors.channel_other && <p className="text-sm text-blue-600 flex items-center mt-1"><AlertCircle className="w-4 h-4 mr-1" />{errors.channel_other}</p>}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="views_achieved" className="font-medium text-gray-700">Views Achieved *</Label>
              <Input
                id="views_achieved"
                type="number"
                min="0"
                value={formData.views_achieved}
                onChange={(e) => setFormData({...formData, views_achieved: e.target.value})}
                placeholder="e.g., 50000"
                className={`rounded-xl border-gray-300 focus:ring-purple-500 focus:border-purple-500 ${errors.views_achieved ? 'border-blue-500' : ''}`}
              />
              {errors.views_achieved && <p className="text-sm text-blue-600 flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{errors.views_achieved}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="days_to_achieve_views" className="font-medium text-gray-700">Days to Achieve *</Label>
              <Input
                id="days_to_achieve_views"
                type="number"
                min="0"
                value={formData.days_to_achieve_views}
                onChange={(e) => setFormData({...formData, days_to_achieve_views: e.target.value})}
                placeholder="e.g., 7"
                className={`rounded-xl border-gray-300 focus:ring-purple-500 focus:border-purple-500 ${errors.days_to_achieve_views ? 'border-blue-500' : ''}`}
              />
              {errors.days_to_achieve_views && <p className="text-sm text-blue-600 flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{errors.days_to_achieve_views}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fee_portion" className="font-medium text-gray-700">Fee Portion (optional)</Label>
            <Input
              id="fee_portion"
              type="number"
              min="0"
              step="0.01"
              value={formData.fee_portion}
              onChange={(e) => setFormData({...formData, fee_portion: e.target.value})}
              placeholder="e.g., 500"
              className="rounded-xl border-gray-300 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="font-medium text-gray-700">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              placeholder="Any specific requirements..."
              className="rounded-xl border-gray-300 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>
          
          <div className="flex flex-col-reverse sm:flex-row gap-4 pt-4">
            <Button type="button" variant="ghost" onClick={handleClose} className="flex-1 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold">Cancel</Button>
            <Button type="submit" disabled={isLoading} className="flex-1 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-full font-semibold shadow-lg hover:shadow-xl transition-all">
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin mr-2" />
                  Adding...
                </div>
              ) : (
                'Add Deliverable'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}