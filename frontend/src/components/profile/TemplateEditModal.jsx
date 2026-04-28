import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import { Save, AlertCircle, Image, FileText, CreditCard } from 'lucide-react';
import { InvoiceTemplates, UploadFile } from "@/api/api-client";

export default function TemplateEditModal({ template, orgProfile, isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: 'Default Template',
    is_default: false
  });
  
  // Header Settings
  const [headerSettings, setHeaderSettings] = useState({
    show_logo: true,
    logo_url: '',
    logo_position: 'left', // left, center, right
    show_company_name: true,
    company_name_style: 'large', // large, medium, small
    show_company_details: true,
    layout_style: 'side-by-side' // side-by-side, stacked
  });

  // Body Settings  
  const [bodySettings, setBodySettings] = useState({
    show_line_items: true,
    show_descriptions: true,
    show_quantities: true,
    summary_style: 'detailed' // detailed, summary-only
  });

  // Footer Settings
  const [footerSettings, setFooterSettings] = useState({
    show_bank_details: true,
    show_payment_link: true,
    show_notes: true,
    show_terms: false,
    custom_footer_text: ''
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errors, setErrors] = useState({}); // Initialize errors as an empty object

  useEffect(() => {
    if (isOpen) {
      if (template) {
        // Load existing template
        setFormData({
          name: template.name || 'Default Template',
          is_default: template.is_default || false
        });

        // Parse existing layouts
        try {
          if (template.header_layout) {
            const headerLayout = JSON.parse(template.header_layout);
            setHeaderSettings({
              show_logo: headerLayout.show_logo !== false,
              logo_url: headerLayout.logo_url || orgProfile?.logo_url || '',
              logo_position: headerLayout.logo_position || 'left',
              show_company_name: headerLayout.show_company_name !== false,
              company_name_style: headerLayout.company_name_style || 'large',
              show_company_details: headerLayout.show_company_details !== false,
              layout_style: headerLayout.layout_style || 'side-by-side'
            });
          }

          if (template.body_layout) {
            const bodyLayout = JSON.parse(template.body_layout);
            setBodySettings({
              show_line_items: bodyLayout.show_line_items !== false,
              show_descriptions: bodyLayout.show_descriptions !== false,
              show_quantities: bodyLayout.show_quantities !== false,
              summary_style: bodyLayout.summary_style || 'detailed'
            });
          }

          if (template.footer_layout) {
            const footerLayout = JSON.parse(template.footer_layout);
            setFooterSettings({
              show_bank_details: footerLayout.show_bank !== false,
              show_payment_link: footerLayout.show_pay_link !== false,
              show_notes: footerLayout.show_notes !== false,
              show_terms: footerLayout.show_terms || false,
              custom_footer_text: footerLayout.custom_footer_text || ''
            });
          }
        } catch (e) {
          console.error('Error parsing template layouts:', e);
        }
      } else {
        // Reset for new template
        setFormData({
          name: 'New Template',
          is_default: false
        });
        setHeaderSettings({
          show_logo: true,
          logo_url: orgProfile?.logo_url || '',
          logo_position: 'left',
          show_company_name: true,
          company_name_style: 'large',
          show_company_details: true,
          layout_style: 'side-by-side'
        });
        setBodySettings({
          show_line_items: true,
          show_descriptions: true,
          show_quantities: true,
          summary_style: 'detailed'
        });
        setFooterSettings({
          show_bank_details: true,
          show_payment_link: true,
          show_notes: true,
          show_terms: false,
          custom_footer_text: ''
        });
      }
      setErrors({}); // Clear any existing errors
    }
  }, [template, isOpen, orgProfile, setErrors]);

  const handleLogoUpload = async (e) => {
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
        description: "Logo must be less than 2MB",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    try {
      const result = await UploadFile({ file });
      setHeaderSettings(prev => ({ ...prev, logo_url: result.file_url }));
      
      toast({
        title: "Logo Uploaded",
        description: "Logo uploaded successfully",
        className: "bg-green-50 border-green-200"
      });
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsUploading(false);
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name) {
      newErrors.name = "Template name is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    setIsSaving(true);
    try {
      // Convert visual settings to JSON layouts
      const headerLayoutJson = JSON.stringify({
        show_logo: headerSettings.show_logo,
        logo_url: headerSettings.logo_url,
        logo_position: headerSettings.logo_position,
        show_company_name: headerSettings.show_company_name,
        company_name_style: headerSettings.company_name_style,
        show_company_details: headerSettings.show_company_details,
        layout_style: headerSettings.layout_style
      });

      const bodyLayoutJson = JSON.stringify({
        show_line_items: bodySettings.show_line_items,
        show_descriptions: bodySettings.show_descriptions,
        show_quantities: bodySettings.show_quantities,
        summary_style: bodySettings.summary_style
      });

      const footerLayoutJson = JSON.stringify({
        show_bank: footerSettings.show_bank_details,
        show_pay_link: footerSettings.show_payment_link,
        show_notes: footerSettings.show_notes,
        show_terms: footerSettings.show_terms,
        custom_footer_text: footerSettings.custom_footer_text
      });

      const payload = {
        ...formData,
        org_id: orgProfile.id,
        header_layout: headerLayoutJson,
        body_layout: bodyLayoutJson,
        footer_layout: footerLayoutJson
      };

      if (template) {
        await InvoiceTemplates.update(template.id, payload);
        toast({
          title: "Template Updated",
          description: "Invoice template updated successfully",
          className: "bg-green-50 border-green-200"
        });
      } else {
        await InvoiceTemplates.create(payload);
        toast({
          title: "Template Created", 
          description: "New invoice template created successfully",
          className: "bg-green-50 border-green-200"
        });
      }
      
      onSuccess?.();

    } catch (error) {
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsSaving(false);
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] bg-white flex flex-col p-0 rounded-2xl overflow-hidden border-0 shadow-2xl">
        {/* Gradient Header */}
        <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 p-5 text-white flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-sans font-black text-xl">{template ? 'Edit Invoice Template' : 'Create New Template'}</h2>
              <p className="text-purple-100 text-xs font-sans">Customize how your invoices look with an easy visual editor</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {/* Template Name & Settings */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="font-sans font-bold text-slate-700 text-sm">Template Name</Label>
                <Input 
                  id="name" 
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})} 
                  className="rounded-xl h-11" 
                  placeholder="Enter template name"
                />
                {errors.name && <p className="text-sm text-blue-600 flex items-center"><AlertCircle className="w-4 h-4 mr-1" />{errors.name}</p>}
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <Label htmlFor="is_default" className="font-sans font-bold text-slate-700 text-sm">Set as Default Template</Label>
                <Switch id="is_default" checked={formData.is_default} onCheckedChange={(checked) => setFormData({...formData, is_default: checked})} />
              </div>
            </div>

            {/* Visual Editor Tabs */}
            <Tabs defaultValue="header" className="space-y-4">
              <TabsList className="grid w-full grid-cols-3 bg-slate-100 rounded-xl p-1">
                <TabsTrigger value="header" className="rounded-lg flex items-center gap-2 font-sans font-bold text-sm">
                  <Image className="w-4 h-4" />
                  Header
                </TabsTrigger>
                <TabsTrigger value="body" className="rounded-lg flex items-center gap-2 font-sans font-bold text-sm">
                  <FileText className="w-4 h-4" />
                  Body
                </TabsTrigger>
                <TabsTrigger value="footer" className="rounded-lg flex items-center gap-2 font-sans font-bold text-sm">
                  <CreditCard className="w-4 h-4" />
                  Footer
                </TabsTrigger>
              </TabsList>

              {/* Header Tab */}
              <TabsContent value="header">
                <Card className="bg-white border border-slate-100 shadow-sm rounded-xl">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-sans font-black text-slate-800">Header Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Logo Settings */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Show Logo</Label>
                        <Switch 
                          checked={headerSettings.show_logo} 
                          onCheckedChange={(checked) => setHeaderSettings({...headerSettings, show_logo: checked})} 
                        />
                      </div>

                      {headerSettings.show_logo && (
                        <div className="space-y-4 pl-4 border-l-2 border-blue-200">
                          <div className="space-y-2">
                            <Label>Logo Image</Label>
                            <div className="flex items-center gap-4">
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={handleLogoUpload}
                                disabled={isUploading}
                                className="rounded-xl"
                              />
                              {isUploading && (
                                <div className="w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                              )}
                            </div>
                            {headerSettings.logo_url && (
                              <div className="mt-2">
                                <img 
                                  src={headerSettings.logo_url} 
                                  alt="Logo preview" 
                                  className="h-12 w-auto rounded border"
                                />
                              </div>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label>Logo Position</Label>
                            <Select 
                              value={headerSettings.logo_position} 
                              onValueChange={(value) => setHeaderSettings({...headerSettings, logo_position: value})}
                            >
                              <SelectTrigger className="rounded-xl">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="left">Left</SelectItem>
                                <SelectItem value="center">Center</SelectItem>
                                <SelectItem value="right">Right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Company Name Settings */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Show Company Name</Label>
                        <Switch 
                          checked={headerSettings.show_company_name} 
                          onCheckedChange={(checked) => setHeaderSettings({...headerSettings, show_company_name: checked})} 
                        />
                      </div>

                      {headerSettings.show_company_name && (
                        <div className="pl-4 border-l-2 border-blue-200">
                          <div className="space-y-2">
                            <Label>Company Name Style</Label>
                            <Select 
                              value={headerSettings.company_name_style} 
                              onValueChange={(value) => setHeaderSettings({...headerSettings, company_name_style: value})}
                            >
                              <SelectTrigger className="rounded-xl">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="large">Large & Bold</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="small">Small</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Company Details */}
                    <div className="flex items-center justify-between">
                      <Label>Show Company Details (Address, Phone, etc.)</Label>
                      <Switch 
                        checked={headerSettings.show_company_details} 
                        onCheckedChange={(checked) => setHeaderSettings({...headerSettings, show_company_details: checked})} 
                      />
                    </div>

                    {/* Layout Style */}
                    <div className="space-y-2">
                      <Label>Header Layout Style</Label>
                      <Select 
                        value={headerSettings.layout_style} 
                        onValueChange={(value) => setHeaderSettings({...headerSettings, layout_style: value})}
                      >
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="side-by-side">Side by Side</SelectItem>
                          <SelectItem value="stacked">Stacked</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Body Tab */}
              <TabsContent value="body">
                <Card className="bg-white border border-slate-100 shadow-sm rounded-xl">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-sans font-black text-slate-800">Invoice Body Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Show Line Items</Label>
                      <Switch 
                        checked={bodySettings.show_line_items} 
                        onCheckedChange={(checked) => setBodySettings({...bodySettings, show_line_items: checked})} 
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label>Show Item Descriptions</Label>
                      <Switch 
                        checked={bodySettings.show_descriptions} 
                        onCheckedChange={(checked) => setBodySettings({...bodySettings, show_descriptions: checked})} 
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label>Show Quantities</Label>
                      <Switch 
                        checked={bodySettings.show_quantities} 
                        onCheckedChange={(checked) => setBodySettings({...bodySettings, show_quantities: checked})} 
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Invoice Style</Label>
                      <Select 
                        value={bodySettings.summary_style} 
                        onValueChange={(value) => setBodySettings({...bodySettings, summary_style: value})}
                      >
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="detailed">Detailed (Show all line items)</SelectItem>
                          <SelectItem value="summary-only">Summary Only (Total amounts only)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Footer Tab */}
              <TabsContent value="footer">
                <Card className="bg-white border border-slate-100 shadow-sm rounded-xl">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-sans font-black text-slate-800">Footer Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Show Bank Details</Label>
                      <Switch 
                        checked={footerSettings.show_bank_details} 
                        onCheckedChange={(checked) => setFooterSettings({...footerSettings, show_bank_details: checked})} 
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label>Show Payment Link</Label>
                      <Switch 
                        checked={footerSettings.show_payment_link} 
                        onCheckedChange={(checked) => setFooterSettings({...footerSettings, show_payment_link: checked})} 
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label>Show Notes</Label>
                      <Switch 
                        checked={footerSettings.show_notes} 
                        onCheckedChange={(checked) => setFooterSettings({...footerSettings, show_notes: checked})} 
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label>Show Terms & Conditions</Label>
                      <Switch 
                        checked={footerSettings.show_terms} 
                        onCheckedChange={(checked) => setFooterSettings({...footerSettings, show_terms: checked})} 
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Custom Footer Text</Label>
                      <Textarea
                        value={footerSettings.custom_footer_text}
                        onChange={(e) => setFooterSettings({...footerSettings, custom_footer_text: e.target.value})}
                        placeholder="Add any custom text to appear at the bottom of invoices..."
                        className="rounded-xl h-20"
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        <div className="flex-shrink-0 p-5 border-t border-slate-100 flex justify-end gap-3">
          <Button variant="outline" onClick={handleClose} className="rounded-xl font-sans font-bold h-11 px-5">Cancel</Button>
          <Button onClick={handleSave} disabled={isSaving} className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-xl font-sans font-black h-11 px-5 hover:opacity-90 transition-opacity">
             {isSaving ? (
               <>
                 <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                 Saving...
               </>
             ) : (
               <>
                 <Save className="w-4 h-4 mr-2" />
                 {template ? 'Update Template' : 'Create Template'}
               </>
             )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}