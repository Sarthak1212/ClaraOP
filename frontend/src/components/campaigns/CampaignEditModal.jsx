import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarIcon, Edit3, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "@/components/ui/use-toast";
import { Campaign, Brand } from "@/api/api-client";

export default function CampaignEditModal({ isOpen, onClose, onSuccess, campaign, brands, creators }) {
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (campaign && isOpen) {
      setFormData({
        brand_name: brands.find(b => b.id === campaign.brand_id)?.name || '',
        creator_id: campaign.creator_id || '',
        title: campaign.title || '',
        total_fee_agreed: campaign.total_fee_agreed?.toString() || '0',
        currency: campaign.currency || 'AUD',
        gst_percent: campaign.gst_percent?.toString() || '10',
        kickoff_date: campaign.kickoff_date ? new Date(campaign.kickoff_date) : new Date(),
        due_date: campaign.due_date ? new Date(campaign.due_date) : new Date(),
        auto_block_invoicing_until_proof: campaign.auto_block_invoicing_until_proof ?? true,
        auto_block_invoicing_until_rights: campaign.auto_block_invoicing_until_rights ?? true,
        status: campaign.status || 'Active',
        po_number: campaign.po_number || ''
      });
      setErrors({});
    }
  }, [campaign, isOpen, brands]);

  const validateForm = () => {
    const newErrors = {};
    const fee = parseFloat(formData.total_fee_agreed);
    const gst = parseFloat(formData.gst_percent);
    
    if (!formData.brand_name || formData.brand_name.trim().length < 2) {
      newErrors.brand_name = 'Brand name must be at least 2 characters';
    }
    
    if (!formData.creator_id) {
      newErrors.creator_id = 'Please select a creator';
    }
    
    if (!formData.title || formData.title.length < 3) {
      newErrors.title = 'Title must be at least 3 characters';
    }
    
    if (isNaN(fee) || fee < 0) {
      newErrors.total_fee_agreed = 'Fee must be 0 or greater';
    }
    
    if (isNaN(gst) || gst < 0 || gst > 25) {
      newErrors.gst_percent = 'GST must be between 0 and 25%';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    try {
      // Handle brand name (find existing or create new)
      let brand = brands.find(b => b.name.toLowerCase() === formData.brand_name.trim().toLowerCase());
      
      if (!brand) {
        brand = await Brand.create({
          name: formData.brand_name.trim()
        });
      }
      
      const updateData = {
        brand_id: brand.id,
        creator_id: formData.creator_id,
        title: formData.title,
        total_fee_agreed: parseFloat(formData.total_fee_agreed) || 0,
        currency: formData.currency,
        gst_percent: parseFloat(formData.gst_percent) || 10,
        kickoff_date: format(formData.kickoff_date, 'yyyy-MM-dd'),
        due_date: format(formData.due_date, 'yyyy-MM-dd'),
        auto_block_invoicing_until_proof: formData.auto_block_invoicing_until_proof,
        auto_block_invoicing_until_rights: formData.auto_block_invoicing_until_rights,
        status: formData.status,
        po_number: formData.po_number
      };
      
      await Campaign.update(campaign.id, updateData);
      
      toast({
        title: "Campaign Updated",
        description: `${formData.title} has been updated successfully`,
        className: "bg-green-50 border-green-200"
      });
      
      onSuccess?.();
      onClose();
      
    } catch (error) {
      toast({
        title: "Error Updating Campaign",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] md:max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-0 rounded-3xl shadow-2xl">
        <DialogHeader className="pb-6">
          <DialogTitle className="text-2xl font-sans font-black text-gray-800 flex items-center">
            <Edit3 className="w-6 h-6 mr-3 text-purple-600" />
            Edit Campaign
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Brand Name */}
            <div className="space-y-3">
              <Label htmlFor="brand_name" className="font-sans text-base font-semibold text-gray-700">
                Brand Name *
              </Label>
              <Input
                id="brand_name"
                value={formData.brand_name || ''}
                onChange={(e) => setFormData({...formData, brand_name: e.target.value})}
                placeholder="Enter brand name"
                className={`rounded-xl shadow-sm h-12 font-sans ${errors.brand_name ? 'border-blue-300' : ''}`}
              />
              {errors.brand_name && (
                <p className="font-sans text-sm text-blue-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  {errors.brand_name}
                </p>
              )}
            </div>

            {/* Creator */}
            <div className="space-y-3">
              <Label htmlFor="creator_id" className="font-sans text-base font-semibold text-gray-700">
                Creator *
              </Label>
              <Select 
                value={formData.creator_id || ''} 
                onValueChange={(value) => setFormData({...formData, creator_id: value})}
              >
                <SelectTrigger className={`rounded-xl shadow-sm h-12 font-sans ${errors.creator_id ? 'border-blue-300' : ''}`}>
                  <SelectValue placeholder="Select creator" />
                </SelectTrigger>
                <SelectContent>
                  {creators.map((creator) => (
                    <SelectItem key={creator.id} value={creator.id} className="font-sans">
                      {creator.display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.creator_id && (
                <p className="font-sans text-sm text-blue-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  {errors.creator_id}
                </p>
              )}
            </div>
          </div>

          {/* Campaign Title */}
          <div className="space-y-3">
            <Label htmlFor="title" className="font-sans text-base font-semibold text-gray-700">
              Campaign Title *
            </Label>
            <Input
              id="title"
              value={formData.title || ''}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              placeholder="e.g., Summer Product Launch"
              className={`rounded-xl shadow-sm h-12 font-sans ${errors.title ? 'border-blue-300' : ''}`}
            />
            {errors.title && (
              <p className="font-sans text-sm text-blue-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Total Fee */}
            <div className="space-y-3 md:col-span-1">
              <Label htmlFor="total_fee_agreed" className="font-sans text-base font-semibold text-gray-700">
                Total Fee (ex-GST)
              </Label>
              <Input
                id="total_fee_agreed"
                type="number"
                min="0"
                step="0.01"
                value={formData.total_fee_agreed || ''}
                onChange={(e) => setFormData({...formData, total_fee_agreed: e.target.value})}
                placeholder="0.00"
                className={`rounded-xl shadow-sm h-12 font-sans ${errors.total_fee_agreed ? 'border-blue-300' : ''}`}
              />
              {errors.total_fee_agreed && (
                <p className="font-sans text-sm text-blue-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  {errors.total_fee_agreed}
                </p>
              )}
            </div>

            {/* Currency */}
            <div className="space-y-3">
              <Label htmlFor="currency" className="font-sans text-base font-semibold text-gray-700">
                Currency
              </Label>
              <Select value={formData.currency || 'AUD'} onValueChange={(value) => setFormData({...formData, currency: value})}>
                <SelectTrigger className="rounded-xl shadow-sm h-12 font-sans">
                  <SelectValue placeholder="Currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AUD">AUD ($)</SelectItem>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                  <SelectItem value="GBP">GBP (£)</SelectItem>
                  <SelectItem value="CAD">CAD ($)</SelectItem>
                  <SelectItem value="NZD">NZD ($)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* GST */}
            <div className="space-y-3">
              <Label htmlFor="gst_percent" className="font-sans text-base font-semibold text-gray-700">
                GST %
              </Label>
              <Input
                id="gst_percent"
                type="number"
                min="0"
                max="25"
                step="0.1"
                value={formData.gst_percent || ''}
                onChange={(e) => setFormData({...formData, gst_percent: e.target.value})}
                className={`rounded-xl shadow-sm h-12 font-sans ${errors.gst_percent ? 'border-blue-300' : ''}`}
              />
              {errors.gst_percent && (
                <p className="font-sans text-sm text-blue-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  {errors.gst_percent}
                </p>
              )}
            </div>
          </div>

          {/* Status and PO Number */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label htmlFor="status" className="font-sans text-base font-semibold text-gray-700">
                Status
              </Label>
              <Select value={formData.status || 'Active'} onValueChange={(value) => setFormData({...formData, status: value})}>
                <SelectTrigger className="rounded-xl shadow-sm h-12 font-sans">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Delivered">Delivered</SelectItem>
                  <SelectItem value="Invoiced">Invoiced</SelectItem>
                  <SelectItem value="Paid">Paid</SelectItem>
                  <SelectItem value="Overdue">Overdue</SelectItem>
                  <SelectItem value="Closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label htmlFor="po_number" className="font-sans text-base font-semibold text-gray-700">
                PO Number
              </Label>
              <Input
                id="po_number"
                value={formData.po_number || ''}
                onChange={(e) => setFormData({...formData, po_number: e.target.value})}
                placeholder="Purchase Order Number"
                className="rounded-xl shadow-sm h-12 font-sans"
              />
            </div>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label className="font-sans text-base font-semibold text-gray-700">Kickoff Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start rounded-xl shadow-sm h-12 font-sans">
                    <CalendarIcon className="mr-3 h-5 w-5" />
                    {formData.kickoff_date ? format(formData.kickoff_date, 'PPP') : 'Select date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.kickoff_date}
                    onSelect={(date) => setFormData({...formData, kickoff_date: date})}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-3">
              <Label className="font-sans text-base font-semibold text-gray-700">Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start rounded-xl shadow-sm h-12 font-sans">
                    <CalendarIcon className="mr-3 h-5 w-5" />
                    {formData.due_date ? format(formData.due_date, 'PPP') : 'Select date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.due_date}
                    onSelect={(date) => setFormData({...formData, due_date: date})}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Automation Settings */}
          <div className="space-y-6 p-6 bg-gray-50 rounded-xl shadow-sm">
            <h3 className="font-sans font-bold text-gray-800 text-lg">Automation Settings</h3>
            
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Label className="font-sans text-base font-semibold text-gray-700">Block invoicing until proof</Label>
                <p className="font-sans text-sm text-gray-500">Invoice won't be sent until proof is attached</p>
              </div>
              <Switch
                checked={formData.auto_block_invoicing_until_proof ?? true}
                onCheckedChange={(checked) => setFormData({...formData, auto_block_invoicing_until_proof: checked})}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Label className="font-sans text-base font-semibold text-gray-700">Block invoicing until rights</Label>
                <p className="font-sans text-sm text-gray-500">Invoice won't be sent until usage rights are logged</p>
              </div>
              <Switch
                checked={formData.auto_block_invoicing_until_rights ?? true}
                onCheckedChange={(checked) => setFormData({...formData, auto_block_invoicing_until_rights: checked})}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-4 pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 rounded-xl shadow-sm h-12 font-sans font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-blue-600 hover:scale-[1.02] text-white rounded-xl shadow-sm h-12 font-sans font-bold shadow-lg"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                  Saving...
                </>
              ) : (
                <>
                  <Edit3 className="w-5 h-5 mr-3" />
                  Update Campaign
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}