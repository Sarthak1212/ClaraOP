import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// Brand field uses free text + auto-create
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarIcon, Mail, Plus, AlertCircle } from "lucide-react";
import { format, addDays } from "date-fns";
import { createPageUrl } from "@/utils";
import { toast } from "@/components/ui/use-toast";
import { Campaign, Brand, Creator, nx_parsed_campaign_drafts, nx_email_intake_queue } from "@/api/api-client";

export default function CampaignNewBeta() {
  const [brands, setBrands] = useState([]);
  const [creators, setCreators] = useState([]);
  const [draft, setDraft] = useState(null);
  const [emailIntake, setEmailIntake] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  
  const [brandNameInput, setBrandNameInput] = useState('');

  const [formData, setFormData] = useState({
    brand_id: '',
    creator_id: '',
    title: '',
    total_fee_agreed: '0',
    currency: 'AUD', // Added currency field
    gst_percent: '10',
    kickoff_date: new Date(),
    due_date: addDays(new Date(), 14),
    auto_block_invoicing_until_proof: true,
    auto_block_invoicing_until_rights: true,
    status: 'Active',
    po_number: ''
  });

  useEffect(() => {
    const loadBasicData = async () => {
      setIsLoading(true);
      try {
        const [brandsData, creatorsData] = await Promise.all([
          Brand.list(),
          Creator.list()
        ]);
        setBrands(brandsData);
        setCreators(creatorsData);
      } catch (error) {
        console.error('Error loading basic data:', error);
      }
      setIsLoading(false);
    };

    const loadDraftData = async (draftId) => {
      setIsLoading(true);
      try {
        const [brandsData, creatorsData, draftsData, intakeData] = await Promise.all([
          Brand.list(),
          Creator.list(),
          nx_parsed_campaign_drafts.list(),
          nx_email_intake_queue.list()
        ]);
        
        setBrands(brandsData);
        setCreators(creatorsData);
        
        const targetDraft = draftsData.find(d => d.id === draftId);
        if (targetDraft) {
          setDraft(targetDraft);
          
          // Find the associated email
          const associatedEmail = intakeData.find(e => e.id === targetDraft.intake_id);
          setEmailIntake(associatedEmail);
          
          // Prefill form with draft data
          const matchingBrand = brandsData.find(b => 
            b.name.toLowerCase() === targetDraft.brand_name?.toLowerCase()
          );

          // Pre-fill brand name text input with parsed brand name
          if (targetDraft.brand_name) {
            setBrandNameInput(targetDraft.brand_name);
          }
          
          setFormData(prevFormData => ({
            ...prevFormData,
            brand_id: matchingBrand?.id || '',
            title: targetDraft.campaign_title || '',
            total_fee_agreed: targetDraft.amount_value != null ? targetDraft.amount_value.toString() : '0',
            currency: targetDraft.currency || 'AUD',
            due_date: targetDraft.due_date ? new Date(targetDraft.due_date + 'T00:00:00') : addDays(new Date(), 14),
            po_number: targetDraft.po_number || ''
          }));
        }
      } catch (error) {
        console.error('Error loading draft data:', error);
      }
      setIsLoading(false);
    };

    const urlParams = new URLSearchParams(window.location.search);
    const draftId = urlParams.get('draft_id');
    
    if (draftId) {
      loadDraftData(draftId);
    } else {
      loadBasicData();
    }
  }, []);

  const validateForm = () => {
    const newErrors = {};
    const fee = parseFloat(formData.total_fee_agreed);
    const gst = parseFloat(formData.gst_percent);
    
    if (!formData.brand_id && !brandNameInput.trim()) {
      newErrors.brand_id = 'Please enter a brand name';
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
    
    setIsSaving(true);
    try {
      // Auto-create brand if no brand_id but brandNameInput has value
      let resolvedBrandId = formData.brand_id;
      if (!resolvedBrandId && brandNameInput.trim()) {
        const existingBrand = brands.find(b => b.name.toLowerCase() === brandNameInput.trim().toLowerCase());
        if (existingBrand) {
          resolvedBrandId = existingBrand.id;
        } else {
          const newBrand = await Brand.create({ name: brandNameInput.trim() });
          resolvedBrandId = newBrand.id;
        }
      }

      const campaignData = {
        ...formData,
        brand_id: resolvedBrandId,
        total_fee_agreed: parseFloat(formData.total_fee_agreed) || 0,
        gst_percent: parseFloat(formData.gst_percent) || 10,
        kickoff_date: format(formData.kickoff_date, 'yyyy-MM-dd'),
        due_date: format(formData.due_date, 'yyyy-MM-dd')
      };
      
      const newCampaign = await Campaign.create(campaignData);
      
      toast({
        title: "Campaign Created",
        description: `${formData.title} has been created successfully`,
        className: "bg-green-50 border-green-200"
      });
      
      // Navigate to campaign detail
      window.location.href = `${createPageUrl("Campaign-Detail")}?id=${newCampaign.id}`;
      
    } catch (error) {
      toast({
        title: "Error Creating Campaign",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsSaving(false);
  };

  const handleCreateNewBrand = () => {
    if (draft?.brand_name) {
      const newBrandName = draft.brand_name;
      // In a real implementation, this would open a brand creation modal
      toast({
        title: "Create New Brand",
        description: `Would create brand: ${newBrandName}`,
        className: "bg-blue-50 border-blue-200"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading campaign data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Plus className="w-8 h-8 text-purple-600" />
          <h1 className="text-3xl lg:text-4xl font-sans font-black text-gray-800">
            CREATE CAMPAIGN {draft && "(BETA PREFILL)"}
          </h1>
        </div>
        <p className="font-sans text-gray-600 text-lg font-semibold">
          {draft ? "Creating campaign from parsed email" : "Create a new campaign"}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Brand - Free Text with existing brand suggestion */}
            <div className="space-y-3">
              <Label htmlFor="brand_name" className="font-sans text-base font-semibold text-gray-700">
                Brand *
              </Label>
              <Input
                id="brand_name"
                value={brandNameInput}
                onChange={(e) => {
                  setBrandNameInput(e.target.value);
                  // Try to match existing brand as user types
                  const match = brands.find(b => b.name.toLowerCase() === e.target.value.toLowerCase());
                  setFormData({...formData, brand_id: match?.id || ''});
                }}
                placeholder="Type brand name (existing or new)"
                className={`rounded-2xl shadow-sm h-12 font-sans ${errors.brand_id ? 'border-blue-300' : ''}`}
              />
              {brandNameInput && brands.find(b => b.name.toLowerCase() === brandNameInput.toLowerCase()) && (
                <p className="text-xs text-green-600 font-medium">✓ Existing brand found</p>
              )}
              {brandNameInput && !brands.find(b => b.name.toLowerCase() === brandNameInput.toLowerCase()) && (
                <p className="text-xs text-blue-600 font-medium">+ New brand will be created on save</p>
              )}
              {errors.brand_id && (
                <p className="font-sans text-sm text-blue-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  {errors.brand_id}
                </p>
              )}
            </div>

            {/* Creator Selection */}
            <div className="space-y-3">
              <Label htmlFor="creator_id" className="font-sans text-base font-semibold text-gray-700">
                Creator *
              </Label>
              <Select 
                value={formData.creator_id} 
                onValueChange={(value) => setFormData({...formData, creator_id: value})}
              >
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
              <Label htmlFor="title" className="font-sans text-base font-semibold text-gray-700">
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

            {/* Financial Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-3 md:col-span-2">
                <Label htmlFor="total_fee_agreed" className="font-sans text-base font-semibold text-gray-700">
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
                <Label htmlFor="currency" className="font-sans text-base font-semibold text-gray-700">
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
                <Label htmlFor="gst_percent" className="font-sans text-base font-semibold text-gray-700">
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

            {/* PO Number */}
            <div className="space-y-3">
              <Label htmlFor="po_number" className="font-sans text-base font-semibold text-gray-700">
                PO Number
              </Label>
              <Input
                id="po_number"
                value={formData.po_number}
                onChange={(e) => setFormData({...formData, po_number: e.target.value})}
                placeholder="Purchase Order Number"
                className="rounded-2xl shadow-sm h-12 font-sans"
              />
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label className="font-sans text-base font-semibold text-gray-700">Kickoff Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start rounded-2xl shadow-sm h-12 font-sans">
                      <CalendarIcon className="mr-3 h-5 w-5" />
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
                <Label className="font-sans text-base font-semibold text-gray-700">Due Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start rounded-2xl shadow-sm h-12 font-sans">
                      <CalendarIcon className="mr-3 h-5 w-5" />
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
            <div className="space-y-6 p-6 bg-gray-50 rounded-2xl shadow-sm">
              <h3 className="font-sans font-bold text-gray-800 text-lg">Automation Settings</h3>
              
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Label className="font-sans text-base font-semibold text-gray-700">Block invoicing until proof</Label>
                  <p className="font-sans text-sm text-gray-500">Invoice won't be sent until proof is attached</p>
                </div>
                <Switch
                  checked={formData.auto_block_invoicing_until_proof}
                  onCheckedChange={(checked) => setFormData({...formData, auto_block_invoicing_until_proof: checked})}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Label className="font-sans text-base font-semibold text-gray-700">Block invoicing until rights</Label>
                  <p className="font-sans text-sm text-gray-500">Invoice won't be sent until usage rights are logged</p>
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
                onClick={() => window.history.back()}
                className="flex-1 rounded-2xl shadow-sm h-12 font-sans font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="flex-1 bg-blue-600 hover:scale-[1.02] text-white rounded-2xl shadow-sm h-12 font-sans font-bold shadow-lg"
              >
                {isSaving ? (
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
        </div>

        {/* Email Context Panel (only shown when prefilling from draft) */}
        {draft && emailIntake && (
          <div className="lg:col-span-1">
            <Card className="bg-blue-50 shadow-sm border-0 rounded-3xl sticky top-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg font-sans font-bold text-blue-800">
                  <Mail className="w-5 h-5" />
                  Parsed from Email (Beta)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-blue-600 font-medium mb-1">SUBJECT</p>
                  <p className="text-sm font-semibold text-blue-800">{emailIntake.subject}</p>
                </div>
                
                <div>
                  <p className="text-xs text-blue-600 font-medium mb-1">FROM</p>
                  <p className="text-sm text-blue-800">{emailIntake.from_email}</p>
                </div>
                
                <div>
                  <p className="text-xs text-blue-600 font-medium mb-1">RECEIVED</p>
                  <p className="text-sm text-blue-800">
                    {format(new Date(emailIntake.received_at), 'MMM d, yyyy HH:mm')}
                  </p>
                </div>
                
                <div>
                  <p className="text-xs text-blue-600 font-medium mb-1">PREVIEW</p>
                  <p className="text-sm text-blue-800 leading-relaxed">{emailIntake.snippet}</p>
                </div>

                {draft.notes && (
                  <div>
                    <p className="text-xs text-blue-600 font-medium mb-1">PARSED NOTES</p>
                    <p className="text-sm text-blue-800 leading-relaxed">{draft.notes}</p>
                  </div>
                )}

                <div className="pt-4 border-t border-blue-200">
                  <p className="text-xs text-blue-600 font-medium mb-1">PARSE CONFIDENCE</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-blue-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${draft.parse_confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-blue-800">
                      {Math.round(draft.parse_confidence * 100)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}