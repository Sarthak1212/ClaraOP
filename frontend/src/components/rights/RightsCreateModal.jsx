import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarIcon, Plus, AlertCircle, Shield } from "lucide-react";
import { format, addDays } from "date-fns";
import { RightsLedger } from "@/api/api-client";

const GEOGRAPHY_OPTIONS = [
  { value: 'AU', label: 'Australia' },
  { value: 'NZ', label: 'New Zealand' },
  { value: 'US', label: 'United States' },
  { value: 'EU', label: 'Europe' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'CA', label: 'Canada' },
  { value: 'Global', label: 'Global' }
];

const SCOPE_OPTIONS = [
  'Organic only',
  'Paid ads', 
  'Whitelisting',
  'Cross-posting',
  'All media',
  'Custom'
];

export default function RightsCreateModal({ isOpen, onClose, onSuccess, campaigns = [], deliverables = [], brands = [] }) {
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [userEditedTitle, setUserEditedTitle] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    campaign_id: '',
    deliverable_id: '',
    scope_of_use: 'Organic only',
    scope_custom_text: '',
    geography: ['AU'],
    start_date: new Date(),
    end_date: addDays(new Date(), 90),
    reminder_enabled: true,
    rights_fee: '',
    invoice_id: '',
    notes: ''
  });

  console.log('RightsCreateModal: Rendering with isOpen:', isOpen);

  // Automatically select the campaign if only one is provided (from campaign detail page)
  useEffect(() => {
    if (isOpen && campaigns.length === 1 && !formData.campaign_id) {
      setFormData(prev => ({ ...prev, campaign_id: campaigns[0].id }));
    }
  }, [isOpen, campaigns, formData.campaign_id]);

  // Auto-suggest title based on selections
  useEffect(() => {
    if (!userEditedTitle && (formData.campaign_id || formData.deliverable_id || formData.scope_of_use)) {
      const campaign = campaigns?.find(c => c.id === formData.campaign_id);
      const brand = brands?.find(b => b.id === campaign?.brand_id);
      const deliverable = deliverables?.find(d => d.id === formData.deliverable_id);
      
      let suggestedTitle = '';
      if (brand && deliverable) {
        suggestedTitle = `${brand.name} ${deliverable.type} ${formData.scope_of_use} Rights`;
      } else if (brand) {
        suggestedTitle = `${brand.name} ${formData.scope_of_use} Rights`;
      } else {
        suggestedTitle = `${formData.scope_of_use} Rights — ${formData.geography.join(', ')}`;
      }
      
      setFormData(prev => ({ ...prev, title: suggestedTitle }));
    }
  }, [formData.campaign_id, formData.deliverable_id, formData.scope_of_use, formData.geography, brands, campaigns, deliverables, userEditedTitle]);

  const filteredDeliverables = deliverables?.filter(d => 
    !formData.campaign_id || d.campaign_id === formData.campaign_id
  ) || [];

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title) newErrors.title = 'Title is required';
    if (!formData.start_date) newErrors.start_date = 'Start date is required';
    if (!formData.end_date) newErrors.end_date = 'End date is required';
    if (formData.end_date && formData.start_date && formData.end_date <= formData.start_date) {
      newErrors.end_date = 'End date must be after start date';
    }
    if (formData.scope_of_use === 'Custom' && !formData.scope_custom_text) {
      newErrors.scope_custom_text = 'Custom scope text is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsLoading(true);
    
    try {
      const rightsData = {
        ...formData,
        rights_fee: formData.rights_fee ? parseFloat(formData.rights_fee) : null,
        start_date: format(formData.start_date, 'yyyy-MM-dd'),
        end_date: format(formData.end_date, 'yyyy-MM-dd'),
        campaign_id: formData.campaign_id || null,
        deliverable_id: formData.deliverable_id || null,
        invoice_id: formData.invoice_id || null
      };
      
      console.log('RightsCreateModal: Creating rights with data:', rightsData);
      
      const newRights = await RightsLedger.create(rightsData);
      
      console.log('RightsCreateModal: Rights created successfully:', newRights);
      
      // Success feedback without toast
      console.log(`Rights record "${newRights.title}" created successfully`);
      
      onSuccess?.(newRights);
      handleClose();
      
    } catch (error) {
      console.error('RightsCreateModal: Error creating rights:', error);
      alert(`Error creating rights record: ${error.message}`);
    }
    
    setIsLoading(false);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      campaign_id: '',
      deliverable_id: '',
      scope_of_use: 'Organic only',
      scope_custom_text: '',
      geography: ['AU'],
      start_date: new Date(),
      end_date: addDays(new Date(), 90),
      reminder_enabled: true,
      rights_fee: '',
      invoice_id: '',
      notes: ''
    });
    setErrors({});
    setUserEditedTitle(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleGeographyChange = (value) => {
    setFormData(prev => ({
      ...prev,
      geography: prev.geography.includes(value)
        ? prev.geography.filter(g => g !== value)
        : [...prev.geography, value]
    }));
  };

  const handleTitleChange = (e) => {
    setFormData({...formData, title: e.target.value});
    setUserEditedTitle(true);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] md:max-w-3xl max-h-[90vh] overflow-y-auto bg-white border-0 rounded-3xl shadow-2xl font-sans">
        <DialogHeader className="pb-4 md:pb-6 pt-2">
          <DialogTitle className="text-xl md:text-2xl font-sans font-black text-blue-600 flex items-center">
            <Shield className="w-6 h-6 mr-2 text-blue-600" />
            Add New Rights Record
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm font-bold text-slate-700">Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={handleTitleChange}
              placeholder="e.g., Nike TikTok Ad Rights"
              className={`rounded-xl shadow-sm border border-slate-200 h-12 bg-white/80 font-semibold border-0 ${errors.title ? 'ring-2 ring-red-300' : ''}`}
            />
            {errors.title && (
              <p className="text-sm text-blue-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.title}
              </p>
            )}
          </div>

          {/* Campaign & Deliverable Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="campaign_id" className="text-sm font-bold text-slate-700">Campaign (Optional)</Label>
              <Select 
                value={formData.campaign_id} 
                onValueChange={(value) => setFormData({...formData, campaign_id: value, deliverable_id: ''})}
                disabled={campaigns.length === 1 && formData.campaign_id === campaigns[0].id}
              >
                <SelectTrigger className="rounded-xl shadow-sm border border-slate-200 h-12 bg-white/80 font-semibold border-0">
                  <SelectValue placeholder="Select campaign" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>No campaign</SelectItem>
                  {campaigns?.map((campaign) => {
                    const brand = brands?.find(b => b.id === campaign.brand_id);
                    return (
                      <SelectItem key={campaign.id} value={campaign.id}>
                        {brand?.name} - {campaign.title}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="deliverable_id" className="text-sm font-bold text-slate-700">Deliverable (Optional)</Label>
              <Select 
                value={formData.deliverable_id} 
                onValueChange={(value) => setFormData({...formData, deliverable_id: value})}
                disabled={filteredDeliverables.length === 0}
              >
                <SelectTrigger className="rounded-xl shadow-sm border border-slate-200 h-12 bg-white/80 font-semibold border-0">
                  <SelectValue placeholder={filteredDeliverables.length === 0 ? "No deliverables available" : "Select deliverable"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>No deliverable</SelectItem>
                  {filteredDeliverables.map((deliverable) => {
                    const campaign = campaigns?.find(c => c.id === deliverable.campaign_id);
                    const brand = brands?.find(b => b.id === campaign?.brand_id);
                    return (
                      <SelectItem key={deliverable.id} value={deliverable.id}>
                        {deliverable.type} {!formData.campaign_id && brand && `(${brand.name})`}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Scope of Use */}
          <div className="space-y-2">
            <Label htmlFor="scope_of_use" className="text-sm font-bold text-slate-700">Scope of Use *</Label>
            <Select value={formData.scope_of_use} onValueChange={(value) => setFormData({...formData, scope_of_use: value})}>
              <SelectTrigger className="rounded-xl shadow-sm border border-slate-200 h-12 bg-white/80 font-semibold border-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCOPE_OPTIONS.map(scope => (
                  <SelectItem key={scope} value={scope}>{scope}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custom Scope Text */}
          {formData.scope_of_use === 'Custom' && (
            <div className="space-y-2">
              <Label htmlFor="scope_custom_text" className="text-sm font-bold text-slate-700">Custom Scope Description *</Label>
              <Input
                id="scope_custom_text"
                value={formData.scope_custom_text}
                onChange={(e) => setFormData({...formData, scope_custom_text: e.target.value})}
                placeholder="Describe the custom usage rights"
                className={`rounded-xl shadow-sm border border-slate-200 h-12 bg-white/80 font-semibold border-0 ${errors.scope_custom_text ? 'ring-2 ring-red-300' : ''}`}
              />
              {errors.scope_custom_text && (
                <p className="text-sm text-blue-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {errors.scope_custom_text}
                </p>
              )}
            </div>
          )}

          {/* Geography Multi-Select */}
          <div className="space-y-2">
            <Label className="text-sm font-bold text-slate-700">Geography *</Label>
            <div className="flex flex-wrap gap-2 p-3 bg-white/60 shadow-sm border border-slate-200 rounded-xl">
              {GEOGRAPHY_OPTIONS.map(geo => (
                <button
                  key={geo.value}
                  type="button"
                  onClick={() => handleGeographyChange(geo.value)}
                  className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${
                    formData.geography.includes(geo.value)
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {geo.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-700">Start Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start rounded-xl shadow-sm border border-slate-200 h-12 bg-white/80 font-semibold border-0">
                    <CalendarIcon className="mr-2 h-4 w-4 text-slate-500" />
                    {format(formData.start_date, 'PPP')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={formData.start_date} onSelect={(date) => setFormData({...formData, start_date: date})} />
                </PopoverContent>
              </Popover>
              {errors.start_date && <p className="text-sm text-blue-600">{errors.start_date}</p>}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-bold text-slate-700">End Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start rounded-xl shadow-sm border border-slate-200 h-12 bg-white/80 font-semibold border-0">
                    <CalendarIcon className="mr-2 h-4 w-4 text-slate-500" />
                    {format(formData.end_date, 'PPP')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={formData.end_date} onSelect={(date) => setFormData({...formData, end_date: date})} />
                </PopoverContent>
              </Popover>
              {errors.end_date && <p className="text-sm text-blue-600">{errors.end_date}</p>}
            </div>
          </div>

          {/* Rights Fee */}
          <div className="space-y-2">
            <Label htmlFor="rights_fee" className="text-sm font-bold text-slate-700">Rights Fee (Optional)</Label>
            <Input
              id="rights_fee"
              type="number"
              min="0"
              step="0.01"
              value={formData.rights_fee}
              onChange={(e) => setFormData({...formData, rights_fee: e.target.value})}
              placeholder="0.00"
              className="rounded-xl shadow-sm border border-slate-200 h-12 bg-white/80 font-semibold border-0"
            />
          </div>

          {/* Reminder Toggle */}
          <div className="flex items-center justify-between p-4 bg-slate-100/50 rounded-xl shadow-sm border border-slate-200">
            <div className="space-y-1">
              <Label className="text-sm font-bold text-slate-700">Enable Reminders</Label>
              <p className="text-xs text-slate-500 font-medium">Get notified before rights expire</p>
            </div>
            <Switch
              checked={formData.reminder_enabled}
              onCheckedChange={(checked) => setFormData({...formData, reminder_enabled: checked})}
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes" className="text-sm font-bold text-slate-700">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              placeholder="Additional details about this rights agreement..."
              className="rounded-xl shadow-sm border border-slate-200 bg-white/80 font-semibold border-0 h-20"
            />
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1 rounded-xl font-bold border-slate-300"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-blue-600 text-white rounded-xl font-bold shadow-lg"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Rights Record
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}