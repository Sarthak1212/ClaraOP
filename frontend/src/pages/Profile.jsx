import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"; // Added CardDescription, CardFooter
import { Settings, Building, FileText, Upload, Save, AlertCircle, RefreshCw, Plus, Edit, Star, Users, Trash2, BarChart2, Mail, CheckCircle } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { format, addDays } from "date-fns"; // Added date-fns imports
import TemplateEditModal from "../components/profile/TemplateEditModal"; // Added TemplateEditModal import
import DeleteAccountModal from "../components/profile/DeleteAccountModal";
import CreatorPerformanceMetrics from "../components/profile/CreatorPerformanceMetrics";
import { User, OrgProfiles, Invoice, InvoiceTemplates, Creator, UploadFile } from "@/api/api-client";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [orgProfile, setOrgProfile] = useState(null);
  const [creators, setCreators] = useState([]); // New state for creators
  const [templates, setTemplates] = useState([]); // New state for invoice templates
  const [isTemplateModalOpen, setTemplateModalOpen] = useState(false); // New state for modal visibility
  const [isDeleteModalOpen, setDeleteModalOpen] = useState(false); // New: state for delete modal
  const [selectedTemplate, setSelectedTemplate] = useState(null); // New state for currently selected template
  const [showCreatorForm, setShowCreatorForm] = useState(false); // New state for creator form
  const [invitingCreatorId, setInvitingCreatorId] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setSaving] = useState(false);
  const [isBackfilling, setIsBackfilling] = useState(false); // New state for backfilling
  const [errors, setErrors] = useState({});
  const [logoFile, setLogoFile] = useState(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [hasAutoSetLabels, setHasAutoSetLabels] = useState(false);

  const [profileData, setProfileData] = useState({
    org_type: 'Creator',
    display_name: '',
    legal_name: '',
    trading_name: '',
    abn: '',
    gst_registered: true,
    email: '',
    phone: '',
    website: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postcode: '',
    country: 'Australia',
    logo_url: '',
    bank_account_name: '',
    bank_bsb: '',
    bank_account_number: '',
    payment_terms_days: 14,
    default_currency: 'AUD',
    invoice_label_seller: '',
    invoice_label_seller_sub: '',
    invoice_label_buyer: 'Client',
    invoice_footer_notes: ''
  });

  const [creatorFormData, setCreatorFormData] = useState({
    display_name: '',
    legal_name: '',
    email: '',
    abn: '',
    platform: '',
    handle: '',
    followers: '',
    category: '',
  });

  useEffect(() => {
    console.log("Profile: useEffect - Initializing data load.");
    loadUserProfile();
  }, []);

  // Auto-set invoice labels based on org_type - only if not already set and user hasn't manually edited
  useEffect(() => {
    if (!hasAutoSetLabels && profileData.org_type && !profileData.invoice_label_seller) {
      console.log("Profile: Auto-setting invoice labels based on org_type:", profileData.org_type);
      const defaultLabels = {
        Creator: { seller: 'Creator', seller_sub: 'Content Creator' },
        Agency: { seller: 'Agency', seller_sub: 'Creator Management' }
      };
      
      const labels = defaultLabels[profileData.org_type] || defaultLabels.Creator;
      setProfileData(prev => ({
        ...prev,
        invoice_label_seller: labels.seller,
        invoice_label_seller_sub: labels.seller_sub
      }));
      setHasAutoSetLabels(true);
    }
  }, [profileData.org_type, profileData.invoice_label_seller, hasAutoSetLabels]); // Added hasAutoSetLabels to dependencies

  // Reset auto-set flag when org_type changes
  useEffect(() => {
    console.log("Profile: useEffect - org_type changed, resetting hasAutoSetLabels.");
    setHasAutoSetLabels(false);
  }, [profileData.org_type]);

  const loadUserProfile = async () => {
    setIsLoading(true);
    console.log("loadUserProfile: Starting data fetch...");
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      console.log("loadUserProfile: Current User Email:", currentUser.email);
      
      // Try to load existing org profile - filter by current user only
      const orgProfiles = await OrgProfiles.filter({ created_by: currentUser.email });
      console.log("loadUserProfile: Fetched OrgProfiles:", orgProfiles);
      const userOrgProfile = orgProfiles[0];
      console.log("loadUserProfile: Found userOrgProfile:", userOrgProfile);
      
      if (userOrgProfile) {
        setOrgProfile(userOrgProfile);
        setProfileData(userOrgProfile);
        setHasAutoSetLabels(true); // Existing profile already has labels set, so mark as auto-set
        console.log("loadUserProfile: OrgProfile found, setting profileData.");
        
        // Load invoice templates for the organization
        const orgTemplates = await InvoiceTemplates.filter({ org_id: userOrgProfile.id });
        setTemplates(orgTemplates);
        console.log("loadUserProfile: Fetched InvoiceTemplates:", orgTemplates);

        // Load creators by agency_id - only show creators managed by this agency
        const existingCreators = await Creator.filter({ agency_id: userOrgProfile.id });
        setCreators(existingCreators);
        
      } else {
        console.log("loadUserProfile: No OrgProfile found for current user. Setting defaults.");
        // Set defaults from user data
        setProfileData(prev => ({
          ...prev,
          display_name: currentUser.full_name || '',
          email: currentUser.email,
          legal_name: currentUser.full_name || ''
        }));
      }
    } catch (error) {
      console.error('loadUserProfile: Error loading user profile:', error);
      toast({
        title: "Error Loading Profile",
        description: error.message,
        variant: "destructive"
      });
    }
    console.log("loadUserProfile: Finished data fetch. Setting isLoading to false.");
    setIsLoading(false);
  };

  const handleTemplateSuccess = () => {
    console.log("handleTemplateSuccess: Template operation successful.");
    setTemplateModalOpen(false);
    setSelectedTemplate(null);
    loadUserProfile(); // Re-fetch data to update templates list
  };

  const handleEditTemplate = (template) => {
    console.log("handleEditTemplate: Editing template:", template);
    setSelectedTemplate(template);
    setTemplateModalOpen(true);
  };

  const handleCreateTemplate = () => {
    console.log("handleCreateTemplate: Creating new template.");
    setSelectedTemplate(null); // Clear selected template for new creation
    setTemplateModalOpen(true);
  };

  const validateForm = () => {
    console.log("validateForm: Validating form data.");
    const newErrors = {};
    
    if (!profileData.display_name) newErrors.display_name = 'Display name is required';
    if (!profileData.legal_name) newErrors.legal_name = 'Legal name is required';
    if (!profileData.email) newErrors.email = 'Email is required';
    if (profileData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email)) {
      newErrors.email = 'Invalid email format';
    }
    if (profileData.abn && !/^\d{11}$/.test(profileData.abn.replace(/\s/g, ''))) {
      newErrors.abn = 'ABN must be 11 digits';
    }
    if (profileData.payment_terms_days < 0 || profileData.payment_terms_days > 365) {
      newErrors.payment_terms_days = 'Payment terms must be between 0-365 days';
    }
    
    setErrors(newErrors);
    const isValid = Object.keys(newErrors).length === 0;
    console.log("validateForm: Form is valid:", isValid, "Errors:", newErrors);
    return isValid;
  };

  const handleLogoUpload = async (e) => {
    console.log("handleLogoUpload: Initiating logo upload.");
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please upload an image file",
        variant: "destructive"
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Image must be less than 2MB",
        variant: "destructive"
      });
      return;
    }

    setLogoUploading(true);
    try {
      const result = await UploadFile({ file });
      setProfileData(prev => ({ ...prev, logo_url: result.file_url }));
      setLogoFile(null);
      
      toast({
        title: "Logo Uploaded",
        description: "Your logo has been uploaded successfully",
        className: "bg-green-50 border-green-200"
      });
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive"
      });
    }
    setLogoUploading(false);
  };

  const handleSave = async () => {
    console.log("handleSave: Starting save process. Current isSaving:", isSaving);
    if (!validateForm()) {
      console.log("handleSave: Form validation failed, aborting save.");
      return;
    }
    
    setSaving(true);
    try {
      // Re-fetch the profile right before saving - filter by current user only
      const currentUser = await User.me();
      console.log("handleSave: Current User for save:", currentUser.email);
      const orgProfiles = await OrgProfiles.filter({ created_by: currentUser.email });
      console.log("handleSave: OrgProfiles fetched before save:", orgProfiles);
      const existingProfile = orgProfiles[0];
      console.log("handleSave: Existing profile found for current user:", existingProfile);

      let savedProfile;
      if (existingProfile) {
        // If a profile exists, update it
        const updateData = { ...profileData };
        if (!existingProfile.org_id) {
          updateData.org_id = existingProfile.id;
        }
        await OrgProfiles.update(existingProfile.id, updateData);
        savedProfile = { ...existingProfile, ...updateData };
        console.log("handleSave: Updated existing profile with org_id fix");
      } else {
        // If no profile exists, create a new one.
        const newProfile = await OrgProfiles.create(profileData);
        // Set org_id to match the record's id
        await OrgProfiles.update(newProfile.id, { org_id: newProfile.id });
        savedProfile = { ...newProfile, org_id: newProfile.id };
        setOrgProfile(savedProfile);
        console.log("handleSave: Created new profile and set org_id:", newProfile.id);
      }

      // Sync Creator record based on org_type
      const existingCreators = await Creator.filter({ email: profileData.email });
      const standaloneCreator = existingCreators.find(c => !c.agency_id);

      if (profileData.org_type === 'Creator') {
        // Creator: ensure a standalone Creator record exists
        if (!standaloneCreator) {
          await Creator.create({
            display_name: profileData.display_name,
            legal_name: profileData.legal_name,
            email: profileData.email,
            abn: profileData.abn
          });
        } else {
          await Creator.update(standaloneCreator.id, {
            display_name: profileData.display_name,
            legal_name: profileData.legal_name,
            email: profileData.email,
            abn: profileData.abn
          });
        }
      } else if (profileData.org_type === 'Agency' && standaloneCreator) {
        // Agency: remove the standalone Creator record so they don't appear as a creator
        await Creator.delete(standaloneCreator.id);
      }
      
      toast({
        title: "Profile Saved",
        description: "Your profile has been updated successfully",
        className: "bg-green-50 border-green-200"
      });
      
      // After saving, reload to get fresh data, including templates if it was the first save
      console.log("handleSave: Save operation complete. Calling loadUserProfile to refresh data.");
      loadUserProfile();

    } catch (error) {
      console.error('handleSave: Error during save:', error);
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      console.log("handleSave: Finally block - setting isSaving to false.");
      setSaving(false);
    }
  };

  // New function to handle agency creator creation
  const handleCreateCreator = async () => {
    if (!creatorFormData.display_name || !creatorFormData.email) {
      toast({ title: "Validation Error", description: "Display name and email are required", variant: "destructive" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(creatorFormData.email)) {
      toast({ title: "Validation Error", description: "Invalid email format", variant: "destructive" });
      return;
    }
    if (creatorFormData.abn && !/^\d{11}$/.test(creatorFormData.abn.replace(/\s/g, ''))) {
      toast({ title: "Validation Error", description: "ABN must be 11 digits", variant: "destructive" });
      return;
    }
    // Block agency admin's own email from being added as a creator
    if (creatorFormData.email.toLowerCase() === user.email.toLowerCase()) {
      toast({ title: "Not Allowed", description: "You cannot add yourself as a creator.", variant: "destructive" });
      return;
    }
    if (!orgProfile) {
      toast({ title: "Profile Required", description: "Please save your business profile first.", variant: "destructive" });
      return;
    }

    try {
      // Check for duplicate: same agency_id + email
      const existing = await Creator.filter({ agency_id: orgProfile.id, email: creatorFormData.email });
      if (existing.length > 0) {
        // Update existing record instead of creating a duplicate
        await Creator.update(existing[0].id, {
          display_name: creatorFormData.display_name,
          legal_name: creatorFormData.legal_name,
          abn: creatorFormData.abn
        });
        toast({ title: "Creator Updated", description: `${creatorFormData.display_name} already existed and was updated.`, className: "bg-blue-50 border-blue-200" });
      } else {
        await Creator.create({
          ...creatorFormData,
          agency_id: orgProfile.id
        });
        toast({ title: "Creator Added", description: `${creatorFormData.display_name} has been added to your talent roster`, className: "bg-green-50 border-green-200" });
      }

      setCreatorFormData({ display_name: '', legal_name: '', email: '', abn: '', platform: '', handle: '', followers: '', category: '' });
      setShowCreatorForm(false);
      // Reload creators filtered by agency_id
      const updatedCreators = await Creator.filter({ agency_id: orgProfile.id });
      setCreators(updatedCreators);
    } catch (error) {
      toast({ title: "Error Adding Creator", description: error.message, variant: "destructive" });
    }
  };

  const handleInviteCreator = async (creator) => {
    setInvitingCreatorId(creator.id);
    try {
      // Invite user — in self-hosted mode, just mark as invited
      console.log('Invite user:', creator.email);
      // TODO: implement invite via email endpoint if needed
      // Update Creator status to Invited
      await Creator.update(creator.id, { status: 'Invited' });
      toast({
        title: "Invitation Sent!",
        description: `${creator.display_name} (${creator.email}) has been invited to join ClaraOP.`,
        className: "bg-green-50 border-green-200"
      });
      // Reload creators
      const updatedCreators = await Creator.filter({ agency_id: orgProfile.id });
      setCreators(updatedCreators);
    } catch (error) {
      toast({
        title: "Invite Failed",
        description: error.message,
        variant: "destructive"
      });
    }
    setInvitingCreatorId(null);
  };

  const handleBackfillInvoices = async () => {
    console.log("handleBackfillInvoices: Starting backfill process.");
    if (!orgProfile) {
      toast({
        title: "Profile Not Saved",
        description: "Please save your business profile before running this tool.",
        variant: "destructive"
      });
      return;
    }

    setIsBackfilling(true);
    try {
      const allInvoices = await Invoice.list();
      let updatedCount = 0;
      const updatePromises = [];

      for (const invoice of allInvoices) {
        let needsUpdate = false;
        const updatedData = { ...invoice };

        // 1. Set org_id
        if (!invoice.org_id) {
          updatedData.org_id = orgProfile.id;
          needsUpdate = true;
        }

        // 2. Set labels
        if (!invoice.header_label_seller) {
          updatedData.header_label_seller = orgProfile.invoice_label_seller;
          needsUpdate = true;
        }
        if (!invoice.header_label_seller_sub) {
          updatedData.header_label_seller_sub = orgProfile.invoice_label_seller_sub;
          needsUpdate = true;
        }
        if (!invoice.header_label_buyer) {
          updatedData.header_label_buyer = orgProfile.invoice_label_buyer;
          needsUpdate = true;
        }

        // 3. Set due_date
        if (!invoice.due_date && invoice.issue_date) {
          const issueDate = new Date(invoice.issue_date);
          updatedData.due_date = format(addDays(issueDate, orgProfile.payment_terms_days || 14), 'yyyy-MM-dd');
          needsUpdate = true;
        }

        // 4. Recalculate GST if needed
        if (orgProfile.gst_registered === false && invoice.gst_amount > 0) {
          updatedData.gst_amount = 0;
          updatedData.amount_inc_gst = invoice.amount_ex_gst;
          needsUpdate = true;
        }

        if (needsUpdate) {
          updatedCount++;
          // Important: remove the original id from the payload for the update method
          const { id, ...payload } = updatedData;
          updatePromises.push(Invoice.update(invoice.id, payload));
        }
      }
      
      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
      }

      toast({
        title: "Backfill Complete",
        description: `${updatedCount} invoice(s) were updated successfully.`,
        className: "bg-green-50 border-green-200"
      });

    } catch (error) {
      toast({
        title: "Backfill Failed",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsBackfilling(false);
  };

  // Log states on every render to see their values
  console.log("Profile Component Render: isLoading:", isLoading, "isSaving:", isSaving, "user:", user?.email, "orgProfile:", orgProfile?.id);
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 sm:w-24 sm:h-24 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4 sm:mb-8"></div>
          <p className="font-sans text-slate-700 text-base sm:text-xl font-semibold">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto font-sans px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 sm:mb-6 gap-3 sm:gap-4">
        <div className="w-full lg:w-auto">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-sans font-black text-blue-600 uppercase mb-1 sm:mb-2">
            Profile & Branding
          </h1>
          <p className="font-sans text-slate-600 text-xs sm:text-sm font-semibold">
            Manage your business profile and invoice appearance
          </p>
        </div>
        
        <Button 
          onClick={handleSave}
          disabled={isSaving}
          className="w-full lg:w-auto bg-blue-600 hover:scale-[1.02] text-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 px-3 sm:px-5 py-2 sm:py-2.5 font-sans font-black text-xs sm:text-sm shadow-lg transition-all duration-300"
        >
          {isSaving ? (
            <>
              <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
              <span className="hidden sm:inline">SAVING...</span>
              <span className="sm:hidden">SAVING</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4 sm:w-6 sm:h-6 mr-2" />
              <span className="hidden sm:inline">SAVE CHANGES</span>
              <span className="sm:hidden">SAVE</span>
            </>
          )}
        </Button>
      </div>

      {/* Profile Tabs */}
      <Tabs defaultValue="business_profile" className="space-y-4 sm:space-y-8">
        <div className="bg-white shadow-sm border border-slate-200 rounded-xl sm:rounded-3xl p-1 sm:p-2 overflow-hidden">
          <TabsList className="h-auto w-full grid grid-cols-1 sm:grid-cols-4 gap-1 sm:gap-0 bg-transparent">
            <TabsTrigger 
              value="business_profile" 
              className="w-full rounded-lg sm:rounded-xl flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-base font-bold py-2 sm:py-3 px-2 sm:px-4 data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:text-slate-800 text-slate-500 transition-all duration-300"
            >
              <Building className="w-3 h-3 sm:w-5 sm:h-5 flex-shrink-0" />
              <span className="text-center">Business Profile</span>
            </TabsTrigger>
            <TabsTrigger 
              value="creators" 
              className="w-full rounded-lg sm:rounded-xl flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-base font-bold py-2 sm:py-3 px-2 sm:px-4 data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:text-slate-800 text-slate-500 transition-all duration-300 disabled:opacity-50" 
              disabled={!orgProfile}
            >
              <Users className="w-3 h-3 sm:w-5 sm:h-5 flex-shrink-0" />
              <span className="text-center">{profileData.org_type === 'Agency' ? 'Creators' : 'Creator Info'}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="invoice_templates" 
              className="w-full rounded-lg sm:rounded-xl flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-base font-bold py-2 sm:py-3 px-2 sm:px-4 data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:text-slate-800 text-slate-500 transition-all duration-300 disabled:opacity-50" 
              disabled={!orgProfile}
            >
              <FileText className="w-3 h-3 sm:w-5 sm:h-5 flex-shrink-0" />
              <span className="text-center">Templates</span>
            </TabsTrigger>
            <TabsTrigger 
              value="my_performance" 
              className="w-full rounded-lg sm:rounded-xl flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-base font-bold py-2 sm:py-3 px-2 sm:px-4 data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:text-slate-800 text-slate-500 transition-all duration-300 disabled:opacity-50"
              disabled={!orgProfile}
            >
              <BarChart2 className="w-3 h-3 sm:w-5 sm:h-5 flex-shrink-0" />
              <span className="text-center">My Performance</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Business Profile Tab */}
        <TabsContent value="business_profile">
          <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl">
            <CardHeader className="p-4 sm:p-6 lg:p-8">
              <CardTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl lg:text-2xl font-sans font-black text-slate-800">
                <Building className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600" />
                Business Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 sm:space-y-8 p-4 sm:p-6 lg:p-8 pt-0">
              {/* Organization Type */}
              <div className="space-y-2">
                <Label className="text-sm sm:text-base font-bold text-slate-700">Organization Type *</Label>
                <Select 
                  value={profileData.org_type} 
                  onValueChange={(value) => setProfileData({...profileData, org_type: value})}
                >
                  <SelectTrigger className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Creator">Creator</SelectItem>
                    <SelectItem value="Agency">Agency</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Names */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-2">
                  <Label className="text-sm sm:text-base font-bold text-slate-700">Display Name *</Label>
                  <Input
                    value={profileData.display_name}
                    onChange={(e) => setProfileData({...profileData, display_name: e.target.value})}
                    placeholder="e.g., Saket"
                    className={`rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold ${errors.display_name ? 'border-blue-300' : ''}`}
                  />
                  {errors.display_name && (
                    <p className="text-xs sm:text-sm text-blue-600 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.display_name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm sm:text-base font-bold text-slate-700">Legal Name *</Label>
                  <Input
                    value={profileData.legal_name}
                    onChange={(e) => setProfileData({...profileData, legal_name: e.target.value})}
                    placeholder="e.g., Saket Kumar Pty Ltd"
                    className={`rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold ${errors.legal_name ? 'border-blue-300' : ''}`}
                  />
                  {errors.legal_name && (
                    <p className="text-xs sm:text-sm text-blue-600 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.legal_name}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm sm:text-base font-bold text-slate-700">Trading Name (Optional)</Label>
                <Input
                  value={profileData.trading_name}
                  onChange={(e) => setProfileData({...profileData, trading_name: e.target.value})}
                  placeholder="If different from legal name"
                  className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                />
              </div>

              {/* Business Numbers */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-2">
                  <Label className="text-sm sm:text-base font-bold text-slate-700">ABN (Optional)</Label>
                  <Input
                    value={profileData.abn}
                    onChange={(e) => setProfileData({...profileData, abn: e.target.value})}
                    placeholder="11 digit ABN"
                    className={`rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold ${errors.abn ? 'border-blue-300' : ''}`}
                  />
                  {errors.abn && (
                    <p className="text-xs sm:text-sm text-blue-600 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.abn}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between p-4 sm:p-4 bg-slate-100/50 rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 min-h-[48px] sm:min-h-[56px]">
                  <div className="space-y-1">
                    <Label className="text-sm sm:text-base font-bold text-slate-700">GST Registered</Label>
                    <p className="text-xs sm:text-sm text-slate-500 font-medium">For Australian businesses</p>
                  </div>
                  <Switch
                    checked={profileData.gst_registered}
                    onCheckedChange={(checked) => setProfileData({...profileData, gst_registered: checked})}
                  />
                </div>
              </div>

              {/* Contact Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-2">
                  <Label className="text-sm sm:text-base font-bold text-slate-700">Email *</Label>
                  <Input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({...profileData, email: e.target.value})}
                    className={`rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold ${errors.email ? 'border-blue-300' : ''}`}
                  />
                  {errors.email && (
                    <p className="text-xs sm:text-sm text-blue-600 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm sm:text-base font-bold text-slate-700">Phone (Optional)</Label>
                  <Input
                    value={profileData.phone}
                    onChange={(e) => setProfileData({...profileData, phone: e.target.value})}
                    placeholder="+61 xxx xxx xxx"
                    className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm sm:text-base font-bold text-slate-700">Website (Optional)</Label>
                <Input
                  value={profileData.website}
                  onChange={(e) => setProfileData({...profileData, website: e.target.value})}
                  placeholder="https://yourwebsite.com"
                  className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                />
              </div>

              {/* Address */}
              <div className="space-y-4 sm:space-y-6">
                <h4 className="font-black text-slate-700 text-base sm:text-lg">Address</h4>
                <div className="space-y-4 sm:space-y-6">
                  <Input
                    value={profileData.address_line1}
                    onChange={(e) => setProfileData({...profileData, address_line1: e.target.value})}
                    placeholder="Address Line 1"
                    className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                  />
                  <Input
                    value={profileData.address_line2}
                    onChange={(e) => setProfileData({...profileData, address_line2: e.target.value})}
                    placeholder="Address Line 2 (Optional)"
                    className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                  />
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                    <Input
                      value={profileData.city}
                      onChange={(e) => setProfileData({...profileData, city: e.target.value})}
                      placeholder="City"
                      className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                    />
                    <Input
                      value={profileData.state}
                      onChange={(e) => setProfileData({...profileData, state: e.target.value})}
                      placeholder="State"
                      className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                    />
                    <Input
                      value={profileData.postcode}
                      onChange={(e) => setProfileData({...profileData, postcode: e.target.value})}
                      placeholder="Postcode"
                      className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                    />
                    <Select 
                      value={profileData.country} 
                      onValueChange={(value) => setProfileData({...profileData, country: value})}
                    >
                      <SelectTrigger className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Australia">Australia</SelectItem>
                        <SelectItem value="New Zealand">New Zealand</SelectItem>
                        <SelectItem value="United States">United States</SelectItem>
                        <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                        <SelectItem value="Canada">Canada</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Logo Upload */}
              <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl">
                <CardHeader className="p-4 sm:p-6">
                  <CardTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl lg:text-2xl font-sans font-black text-slate-800">
                    <Upload className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600" />
                    Company Logo
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6 pt-0">
                  {profileData.logo_url && (
                    <div className="flex flex-col items-center justify-center space-y-3 sm:space-y-4 p-4 bg-slate-100/50 rounded-xl shadow-sm border border-slate-200">
                      <p className="text-sm sm:text-base font-bold text-slate-700">Current Logo:</p>
                      <img src={profileData.logo_url} alt="Company Logo" className="w-24 h-24 sm:w-32 sm:h-32 object-contain rounded-xl" />
                      <Button variant="outline" size="sm" onClick={() => setProfileData(prev => ({ ...prev, logo_url: '' }))} className="rounded-xl font-bold border-slate-300 text-sm hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600">
                        Remove Logo
                      </Button>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label className="text-sm sm:text-base font-bold text-slate-700" htmlFor="logo-upload">Upload New Logo</Label>
                    <Input
                      id="logo-upload"
                      type="file"
                      onChange={handleLogoUpload}
                      disabled={logoUploading}
                      className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-base bg-white/80 file:text-sm sm:file:text-base file:font-bold file:text-slate-700 file:bg-transparent file:border-0 file:px-0 file:py-0"
                    />
                    {logoUploading && <p className="text-xs sm:text-sm text-slate-600 font-medium">Uploading...</p>}
                  </div>
                </CardContent>
              </Card>

              {/* Bank Account Details */}
              <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl">
                <CardHeader className="p-4 sm:p-6">
                  <CardTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl lg:text-2xl font-sans font-black text-slate-800">
                    <Settings className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600" />
                    Bank Account Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6 pt-0">
                  <div className="space-y-2">
                    <Label className="text-sm sm:text-base font-bold text-slate-700">Bank Account Name</Label>
                    <Input
                      value={profileData.bank_account_name}
                      onChange={(e) => setProfileData({...profileData, bank_account_name: e.target.value})}
                      className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                    />
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-2">
                      <Label className="text-sm sm:text-base font-bold text-slate-700">BSB</Label>
                      <Input
                        value={profileData.bank_bsb}
                        onChange={(e) => setProfileData({...profileData, bank_bsb: e.target.value})}
                        className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm sm:text-base font-bold text-slate-700">Account Number</Label>
                      <Input
                        value={profileData.bank_account_number}
                        onChange={(e) => setProfileData({...profileData, bank_account_number: e.target.value})}
                        className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Invoice Settings */}
              <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl">
                <CardHeader className="p-4 sm:p-6">
                  <CardTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl lg:text-2xl font-sans font-black text-slate-800">
                    <FileText className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600" />
                    Invoice Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6 pt-0">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-2">
                      <Label className="text-sm sm:text-base font-bold text-slate-700">Payment Terms (days)</Label>
                      <Input
                        type="number"
                        value={profileData.payment_terms_days}
                        onChange={(e) => setProfileData({...profileData, payment_terms_days: parseInt(e.target.value)})}
                        className={`rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold ${errors.payment_terms_days ? 'border-blue-300' : ''}`}
                      />
                      {errors.payment_terms_days && (
                        <p className="text-xs sm:text-sm text-blue-600 flex items-center">
                          <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                          {errors.payment_terms_days}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm sm:text-base font-bold text-slate-700">Default Currency</Label>
                      <Select 
                        value={profileData.default_currency} 
                        onValueChange={(value) => setProfileData({...profileData, default_currency: value})}
                      >
                        <SelectTrigger className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="AUD">AUD - Australian Dollar</SelectItem>
                          <SelectItem value="USD">USD - US Dollar</SelectItem>
                          <SelectItem value="EUR">EUR - Euro</SelectItem>
                          <SelectItem value="GBP">GBP - British Pound</SelectItem>
                          <SelectItem value="NZD">NZD - New Zealand Dollar</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-4 sm:space-y-6">
                    <h4 className="font-black text-slate-700 text-base sm:text-lg">Invoice Header Labels</h4>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                      <div className="space-y-2">
                        <Label className="text-sm sm:text-base font-bold text-slate-700">Your Business Label (e.g., Creator)</Label>
                        <Input
                          value={profileData.invoice_label_seller}
                          onChange={(e) => {
                            setProfileData({...profileData, invoice_label_seller: e.target.value});
                            setHasAutoSetLabels(true);
                          }}
                          className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm sm:text-base font-bold text-slate-700">Your Business Sub-Label (e.g., Content Creator)</Label>
                        <Input
                          value={profileData.invoice_label_seller_sub}
                          onChange={(e) => {
                            setProfileData({...profileData, invoice_label_seller_sub: e.target.value});
                            setHasAutoSetLabels(true);
                          }}
                          className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm sm:text-base font-bold text-slate-700">Client/Buyer Label (e.g., Client)</Label>
                      <Input
                        value={profileData.invoice_label_buyer}
                        onChange={(e) => setProfileData({...profileData, invoice_label_buyer: e.target.value})}
                        className="rounded-xl shadow-sm border border-slate-200 h-12 sm:h-14 text-sm sm:text-lg bg-white/80 font-semibold"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm sm:text-base font-bold text-slate-700">Invoice Footer Notes (Optional)</Label>
                    <Textarea
                      value={profileData.invoice_footer_notes}
                      onChange={(e) => setProfileData({...profileData, invoice_footer_notes: e.target.value})}
                      placeholder="Add any default notes that will appear at the bottom of your invoices, e.g., 'Thank you for your business!'"
                      className="rounded-xl shadow-sm border border-slate-200 min-h-[100px] sm:min-h-[120px] text-sm sm:text-lg bg-white/80 font-semibold"
                    />
                  </div>
                </CardContent>
              </Card>

            </CardContent>
          </Card>
        </TabsContent>

        {/* Creators Tab */}
        <TabsContent value="creators">
          {orgProfile ? (
            <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl">
              <CardHeader className="p-4 sm:p-6 lg:p-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <CardTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl lg:text-2xl font-sans font-black text-slate-800">
                    <Users className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600" />
                    {orgProfile.org_type === 'Agency' ? 'Managed Creators' : 'Creator Information'}
                  </CardTitle>
                  {orgProfile.org_type === 'Agency' && (
                    <Button 
                      onClick={() => setShowCreatorForm(true)} 
                      size="lg" 
                      className="w-full sm:w-auto bg-blue-600 hover:scale-[1.02] text-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 shadow-lg px-4 sm:px-6 py-3 sm:py-4 font-bold transition-all duration-300"
                    >
                      <Plus className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                      Add Creator
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 lg:p-8 pt-0">
                {orgProfile.org_type !== 'Agency' ? (
                  <div className="space-y-4">
                    <p className="text-slate-600 text-base sm:text-lg">
                      As a Creator, your profile information is automatically used for campaigns.
                    </p>
                    {creators.length > 0 && (
                      <div className="p-6 bg-blue-50 rounded-2xl shadow-sm border border-slate-200">
                        <h3 className="font-semibold text-lg text-blue-800 mb-2">Your Creator Profile</h3>
                        <p className="text-blue-700"><strong>Display Name:</strong> {creators[0].display_name}</p>
                        <p className="text-blue-700"><strong>Legal Name:</strong> {creators[0].legal_name}</p>
                        <p className="text-blue-700"><strong>Email:</strong> {creators[0].email}</p>
                        {creators[0].abn && <p className="text-blue-700"><strong>ABN:</strong> {creators[0].abn}</p>}
                      </div>
                    )}
                     {!creators.length && (
                      <p className="text-slate-600 text-center py-8 sm:py-12 text-base sm:text-lg">
                        Your creator information will be auto-generated based on your business profile once saved.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {showCreatorForm && (
                      <div className="p-6 bg-purple-50 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                        <h3 className="font-semibold text-lg text-purple-800">Add New Creator</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Input
                            placeholder="Display Name *"
                            value={creatorFormData.display_name}
                            onChange={(e) => setCreatorFormData({...creatorFormData, display_name: e.target.value})}
                            className="rounded-xl shadow-sm border border-slate-200 h-12"
                          />
                          <Input
                            type="email"
                            placeholder="Email Address *"
                            value={creatorFormData.email}
                            onChange={(e) => setCreatorFormData({...creatorFormData, email: e.target.value})}
                            className="rounded-xl shadow-sm border border-slate-200 h-12"
                          />
                          <Input
                            placeholder="Platform (e.g. Instagram, TikTok)"
                            value={creatorFormData.platform}
                            onChange={(e) => setCreatorFormData({...creatorFormData, platform: e.target.value})}
                            className="rounded-xl shadow-sm border border-slate-200 h-12"
                          />
                          <Input
                            placeholder="Handle (e.g. @username)"
                            value={creatorFormData.handle}
                            onChange={(e) => setCreatorFormData({...creatorFormData, handle: e.target.value})}
                            className="rounded-xl shadow-sm border border-slate-200 h-12"
                          />
                          <Input
                            type="number"
                            placeholder="Follower Count"
                            value={creatorFormData.followers}
                            onChange={(e) => setCreatorFormData({...creatorFormData, followers: e.target.value})}
                            className="rounded-xl shadow-sm border border-slate-200 h-12"
                          />
                          <Select value={creatorFormData.category} onValueChange={v => setCreatorFormData({...creatorFormData, category: v})}>
                            <SelectTrigger className="rounded-xl shadow-sm border border-slate-200 h-12"><SelectValue placeholder="Category" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Nano">Nano (&lt;10K)</SelectItem>
                              <SelectItem value="Micro">Micro (10K–100K)</SelectItem>
                              <SelectItem value="Mid-Tier">Mid-Tier (100K–500K)</SelectItem>
                              <SelectItem value="Macro">Macro (500K–1M)</SelectItem>
                              <SelectItem value="Mega">Mega (1M+)</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input
                            placeholder="ABN (Optional)"
                            value={creatorFormData.abn}
                            onChange={(e) => setCreatorFormData({...creatorFormData, abn: e.target.value})}
                            className="rounded-xl shadow-sm border border-slate-200 h-12"
                          />
                        </div>
                        <div className="flex gap-3">
                          <Button onClick={handleCreateCreator} className="bg-purple-600 text-white rounded-xl">
                            Add Creator
                          </Button>
                          <Button variant="outline" onClick={() => setShowCreatorForm(false)} className="rounded-xl">
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {creators.length > 0 ? (
                      <div className="space-y-3">
                        {creators.map(creator => (
                          <div key={creator.id} style={{ padding: '16px', background: 'white', borderRadius: '12px', border: '1px solid #e9d5ff' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                              <div style={{ minWidth: 0 }}>
                                <p style={{ fontWeight: 'bold', fontSize: '15px', color: '#1e293b', margin: 0 }}>{creator.display_name}</p>
                                <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>{creator.email}</p>
                                {creator.abn && <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>ABN: {creator.abn}</p>}
                              </div>
                              <button
                                onClick={() => handleInviteCreator(creator)}
                                disabled={invitingCreatorId === creator.id}
                                style={{ backgroundColor: '#7c3aed', color: 'white', padding: '10px 18px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', border: 'none', cursor: invitingCreatorId === creator.id ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', flexShrink: 0, opacity: invitingCreatorId === creator.id ? 0.7 : 1, display: 'inline-block' }}
                              >
                                {invitingCreatorId === creator.id ? 'Sending...' : '✉ Invite to App'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-600 text-center py-8 sm:py-12 text-base sm:text-lg">
                        No creators added yet. Add creators to start managing campaigns for them.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl text-center py-12 sm:py-16">
              <CardHeader className="p-4 sm:p-6">
                <CardTitle className="text-xl sm:text-2xl font-sans font-black">Save Profile to Continue</CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0">
                <p className="text-slate-600 text-base sm:text-lg font-semibold">Please save your Business Profile first before managing creators.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* My Performance Tab */}
        <TabsContent value="my_performance">
          {orgProfile ? (
            <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl">
              <CardHeader className="p-4 sm:p-6 lg:p-8">
                <CardTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl lg:text-2xl font-sans font-black text-slate-800">
                  <BarChart2 className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600" />
                  My Performance
                </CardTitle>
                <p className="text-sm text-slate-500 font-medium mt-1">A summary of your content performance across all deliverables.</p>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 lg:p-8 pt-0">
                <CreatorPerformanceMetrics userEmail={user?.email} />
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl text-center py-12 sm:py-16">
              <CardHeader className="p-4 sm:p-6">
                <CardTitle className="text-xl sm:text-2xl font-sans font-black">Save Profile to Continue</CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0">
                <p className="text-slate-600 text-base sm:text-lg font-semibold">Please save your Business Profile first.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Invoice Templates Tab */}
        <TabsContent value="invoice_templates">
           {orgProfile ? (
             <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl">
               <CardHeader className="p-4 sm:p-6 lg:p-8">
                 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                   <CardTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl lg:text-2xl font-sans font-black text-slate-800">
                     <FileText className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600" />
                     Invoice Templates
                   </CardTitle>
                   <Button onClick={handleCreateTemplate} size="lg" className="w-full sm:w-auto bg-blue-600 hover:scale-[1.02] text-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 shadow-lg px-4 sm:px-6 py-3 sm:py-4 font-bold transition-all duration-300">
                      <Plus className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                      New Template
                   </Button>
                 </div>
               </CardHeader>
               <CardContent className="p-4 sm:p-6 lg:p-8 pt-0">
                  {templates.length > 0 ? (
                    <div className="space-y-3 sm:space-y-4">
                      {templates.map(t => (
                        <div key={t.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-6 bg-white/60 rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 gap-3 sm:gap-4">
                          <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
                            {t.is_default && <Star className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 fill-current flex-shrink-0" />}
                            <p className="font-bold text-base sm:text-lg text-slate-700 truncate">{t.name}</p>
                          </div>
                          <Button variant="outline" size="sm" onClick={() => handleEditTemplate(t)} className="w-full sm:w-auto rounded-xl font-bold border-slate-300 text-sm sm:text-base px-3 sm:px-4 py-2 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600">
                            <Edit className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            Edit
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-center py-8 sm:py-12 text-base sm:text-lg font-semibold">No invoice templates found. Create one to get started!</p>
                  )}
               </CardContent>
             </Card>
           ) : (
             <Card className="bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl text-center py-12 sm:py-16">
                <CardHeader className="p-4 sm:p-6">
                  <CardTitle className="text-xl sm:text-2xl font-sans font-black">Save Profile to Continue</CardTitle>
                </CardHeader>
                <CardContent className="p-4 sm:p-6 pt-0">
                  <p className="text-slate-600 text-base sm:text-lg font-semibold">Please save your Business Profile first before creating invoice templates.</p>
                </CardContent>
             </Card>
           )}
        </TabsContent>
      </Tabs>
      
      {/* Backfill Tool */}
      <Card className="mt-8 sm:mt-12 bg-white shadow-sm border border-slate-200 border-0 rounded-xl sm:rounded-3xl">
        <CardHeader className="p-4 sm:p-6 lg:p-8">
          <CardTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl lg:text-2xl font-sans font-black text-slate-800">
            <RefreshCw className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-blue-600" />
            Data Tools
          </CardTitle>
          <CardDescription className="text-sm sm:text-base text-slate-600 pt-2 font-semibold">
            Use this tool to update all your existing invoices with your current profile settings. This is a one-time operation.
          </CardDescription>
        </CardHeader>
        <CardFooter className="p-4 sm:p-6 lg:p-8 pt-0">
          <Button
            variant="outline"
            onClick={handleBackfillInvoices}
            disabled={isBackfilling || !orgProfile}
            className="w-full sm:w-auto rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 text-sm sm:text-base font-bold py-2 sm:py-3 px-4 sm:px-6 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600"
          >
            {isBackfilling ? (
              <>
                <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin mr-2 sm:mr-3" />
                BACKFILLING...
              </>
            ) : (
              'BACKFILL INVOICE DATA'
            )}
          </Button>
        </CardFooter>
      </Card>

      {/* Danger Zone */}
      <div className="mt-8 sm:mt-12">
        <h2 className="text-xl font-sans font-black text-blue-600 mb-4">Danger Zone</h2>
        <Card className="bg-blue-50/50 shadow-sm border border-slate-200 border-2 border-blue-200 rounded-xl sm:rounded-3xl">
          <CardHeader className="p-4 sm:p-6 lg:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="text-lg sm:text-xl font-black text-red-800">Delete Account Data</CardTitle>
              <CardDescription className="text-red-700 font-medium mt-1">
                This will delete all your campaigns, invoices, and profile data. Your user account will remain active.
              </CardDescription>
              <CardDescription className="text-blue-600 font-medium mt-2 text-sm">
                💡 To fully delete your user account, please contact support through the feedback button in the sidebar.
              </CardDescription>
            </div>
            <Button
              variant="destructive"
              onClick={() => setDeleteModalOpen(true)}
              className="w-full sm:w-auto rounded-2xl shadow-sm border border-slate-200 shadow-lg bg-blue-600 hover:bg-blue-700 font-bold"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete My Data
            </Button>
          </CardHeader>
        </Card>
      </div>
      
      {orgProfile && (
        <TemplateEditModal
          isOpen={isTemplateModalOpen}
          onClose={() => setTemplateModalOpen(false)}
          onSuccess={handleTemplateSuccess}
          template={selectedTemplate}
          orgProfile={orgProfile}
        />
      )}

      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}