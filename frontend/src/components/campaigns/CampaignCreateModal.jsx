import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarIcon, Plus, AlertCircle } from "lucide-react";
import { format, addDays } from "date-fns";
import { toast } from "@/components/ui/use-toast";
import { createPageUrl } from "@/utils";
import { Campaign, Brand, Creator, OrgProfiles, User } from "@/api/api-client";

export default function CampaignCreateModal({ isOpen, onClose, onSuccess }) {
  const [creators, setCreators] = useState([]);
  const [orgProfile, setOrgProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  
  const [formData, setFormData] = useState({
    brand_name: '', // Changed from brand_id to brand_name
    creator_id: '',
    title: '',
    total_fee_agreed: '0',
    currency: 'AUD', // Added currency field
    gst_percent: '10',
    kickoff_date: new Date(),
    due_date: addDays(new Date(), 14),
    auto_block_invoicing_until_proof: true,
    auto_block_invoicing_until_rights: true,
    status: 'Active'
  });

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    try {
      const currentUser = await User.me();
      if (!currentUser) throw new Error("User not found");
      const orgProfiles = await OrgProfiles.filter({ created_by: currentUser.email });
      const userOrgProfile = orgProfiles[0];
      setOrgProfile(userOrgProfile);
      // Load only creators managed by this agency
      const creatorsData = userOrgProfile
        ? await Creator.filter({ agency_id: userOrgProfile.id })
        : [];
      setCreators(creatorsData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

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
      // First, check if brand exists or create new one
      const brands = await Brand.list();
      let brand = brands.find(b => b.name.toLowerCase() === formData.brand_name.trim().toLowerCase());
      
      if (!brand) {
        // Create new brand
        brand = await Brand.create({
          name: formData.brand_name.trim()
        });
      }
      
      // Find the selected creator to get their user_id
      const selectedCreator = creators.find(c => c.id === formData.creator_id);

      const campaignData = {
        brand_id: brand.id,
        creator_id: formData.creator_id,
        agency_id: orgProfile?.id || null,
        assigned_creator_user_id: selectedCreator?.user_id || null,
        title: formData.title,
        total_fee_agreed: parseFloat(formData.total_fee_agreed) || 0,
        currency: formData.currency,
        gst_percent: parseFloat(formData.gst_percent) || 10,
        kickoff_date: format(formData.kickoff_date, 'yyyy-MM-dd'),
        due_date: format(formData.due_date, 'yyyy-MM-dd'),
        auto_block_invoicing_until_proof: formData.auto_block_invoicing_until_proof,
        auto_block_invoicing_until_rights: formData.auto_block_invoicing_until_rights,
        status: formData.status
      };
      
      const newCampaign = await Campaign.create(campaignData);
      
      toast({
        title: "Campaign Created",
        description: `${formData.title} has been created successfully`,
        className: "bg-green-50 border-green-200"
      });
      
      onSuccess?.(newCampaign);
      handleClose();
      
      // Use proper navigation with createPageUrl
      setTimeout(() => {
        window.location.href = `${createPageUrl("Campaign-Detail")}?id=${newCampaign.id}`;
      }, 500);
      
    } catch (error) {
      toast({
        title: "Error Creating Campaign",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const resetForm = () => {
    setFormData({
      brand_name: '',
      creator_id: '',
      title: '',
      total_fee_agreed: '0',
      currency: 'AUD',
      gst_percent: '10',
      kickoff_date: new Date(),
      due_date: addDays(new Date(), 14),
      auto_block_invoicing_until_proof: true,
      auto_block_invoicing_until_rights: true,
      status: 'Active'
    });
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] md:max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-0 rounded-3xl shadow-2xl">
        <DialogHeader className="pb-6 md:pb-8 pt-2">
          <DialogTitle className="text-2xl md:text-3xl font-sans font-bold text-blue-600 flex items-center">
            <Plus className="w-7 h-7 mr-3 text-slate-700" />
            Create New Campaign
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
          {/* Brand Name - Now a text input */}
          <div className="space-y-3">
            <Label htmlFor="brand_name" className="font-sans text-base font-semibold text-slate-700">
              Brand Name *
            </Label>
            <Input
              id="brand_name"
              value={formData.brand_name}
              onChange={(e) => setFormData({...formData, brand_name: e.target.value})}
              placeholder="e.g., Nike, Apple, Coca-Cola"
              className={`rounded-2xl shadow-sm h-12 font-sans ${errors.brand_name ? 'border-blue-300' : ''}`}
            />
            {errors.brand_name && (
              <p className="font-sans text-sm text-blue-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                {errors.brand_name}
              </p>
            )}
          </div>

          {/* Creator Selection */}
          <div className="space-y-3">
            <Label htmlFor="creator_id" className="font-sans text-base font-semibold text-slate-700">
              Creator *
            </Label>
            <Select value={formData.creator_id} onValueChange={(value) => setFormData({...formData, creator_id: value})}>
              <SelectTrigger className={`rounded-2xl shadow-sm h-12 font-sans ${errors.creator_id ? 'border-blue-300' : ''}`}>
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

          {/* Campaign Title */}
          <div className="space-y-3">
            <Label htmlFor="title" className="font-sans text-base font-semibold text-slate-700">
              Campaign Title *
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              placeholder="e.g., Summer Product Launch"
              className={`rounded-2xl shadow-sm h-12 font-sans ${errors.title ? 'border-blue-300' : ''}`}
            />
            {errors.title && (
              <p className="font-sans text-sm text-blue-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                {errors.title}
              </p>
            )}
          </div>

          {/* Financial Details with Currency */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-3 md:col-span-2">
              <Label htmlFor="total_fee_agreed" className="font-sans text-base font-semibold text-slate-700">
                Total Fee (ex-GST)
              </Label>
              <Input
                id="total_fee_agreed"
                type="number"
                min="0"
                step="0.01"
                value={formData.total_fee_agreed}
                onChange={(e) => setFormData({...formData, total_fee_agreed: e.target.value})}
                placeholder="0.00"
                className={`rounded-2xl shadow-sm h-12 font-sans ${errors.total_fee_agreed ? 'border-blue-300' : ''}`}
              />
              {errors.total_fee_agreed && (
                <p className="font-sans text-sm text-blue-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  {errors.total_fee_agreed}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <Label htmlFor="currency" className="font-sans text-base font-semibold text-slate-700">
                Currency
              </Label>
              <Select value={formData.currency} onValueChange={(value) => setFormData({...formData, currency: value})}>
                <SelectTrigger className="rounded-2xl shadow-sm h-12 font-sans">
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
          </div>

          <div className="space-y-3">
            <Label htmlFor="gst_percent" className="font-sans text-base font-semibold text-slate-700">
              GST %
            </Label>
            <Input
              id="gst_percent"
              type="number"
              min="0"
              max="25"
              step="0.1"
              value={formData.gst_percent}
              onChange={(e) => setFormData({...formData, gst_percent: e.target.value})}
              className={`rounded-2xl shadow-sm h-12 font-sans ${errors.gst_percent ? 'border-blue-300' : ''}`}
            />
            {errors.gst_percent && (
              <p className="font-sans text-sm text-blue-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                {errors.gst_percent}
              </p>
            )}
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label className="font-sans text-base font-semibold text-slate-700">Kickoff Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start rounded-2xl shadow-sm h-12 font-sans">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(formData.kickoff_date, 'PPP')}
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
              <Label className="font-sans text-base font-semibold text-slate-700">Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start rounded-2xl shadow-sm h-12 font-sans">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(formData.due_date, 'PPP')}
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
          <div className="space-y-6 p-6 bg-gradient-to-br from-slate-50/50 to-slate-100/50 rounded-2xl shadow-sm">
            <h3 className="font-sans font-bold text-slate-800 text-lg">Automation Settings</h3>
            
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Label className="font-sans text-base font-semibold text-slate-700">Block invoicing until proof</Label>
                <p className="font-sans text-sm text-slate-500">Invoice won't be sent until proof is attached</p>
              </div>
              <Switch
                checked={formData.auto_block_invoicing_until_proof}
                onCheckedChange={(checked) => setFormData({...formData, auto_block_invoicing_until_proof: checked})}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Label className="font-sans text-base font-semibold text-slate-700">Block invoicing until rights</Label>
                <p className="font-sans text-sm text-slate-500">Invoice won't be sent until usage rights are logged</p>
              </div>
              <Switch
                checked={formData.auto_block_invoicing_until_rights}
                onCheckedChange={(checked) => setFormData({...formData, auto_block_invoicing_until_rights: checked})}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-4 pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1 rounded-2xl shadow-sm h-12 font-sans font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 hover:scale-[1.02] text-white rounded-2xl shadow-sm h-12 font-sans font-bold shadow-lg transition-all duration-300"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5 mr-3" />
                  Create Campaign
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}