import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, ArrowRight, FastForward, Building, Users, Star, Shield, ExternalLink } from "lucide-react";
import { createPageUrl } from "@/utils";
import FeatureSlider from './FeatureSlider'; // Import the new slider component
import { User, OrgProfiles, Creator } from "@/api/api-client";

export default function OnboardingFlow({ onComplete }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    org_type: 'Creator',
    display_name: '',
    legal_name: '',
    email: '',
    abn: '',
    gst_registered: true,
    default_currency: 'AUD',
    payment_terms_days: 14,
    invoice_label_seller: 'Creator',
    invoice_label_seller_sub: 'Content Creator',
    invoice_label_buyer: 'Client'
  });
  const [completedSteps, setCompletedSteps] = useState([]);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const totalSteps = 5; // Increased total steps to 5
  const progress = ((currentStep - 1) / (totalSteps - 1)) * 100;

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      setFormData(prev => ({
        ...prev,
        display_name: currentUser.full_name || '',
        email: currentUser.email,
        legal_name: currentUser.full_name || ''
      }));

      // If OrgProfile already exists (e.g. browser closed mid-onboarding after Step 3),
      // skip onboarding entirely so user doesn't get stuck.
      const existingProfiles = await OrgProfiles.filter({ created_by: currentUser.email });
      if (existingProfiles.length > 0) {
        onComplete();
      }
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const handleNext = async () => {
    if (currentStep === 3) { // Mandatory step is now step 3
      await createProfile();
    }
    
    setCompletedSteps([...completedSteps, currentStep]);
    
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    if (currentStep === 3) { // Cannot skip mandatory step 3
      return;
    }
    
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const createProfile = async () => {
    setIsLoading(true);
    try {
      const profileData = {
        org_type: formData.org_type,
        display_name: formData.display_name,
        legal_name: formData.legal_name,
        email: formData.email,
        abn: formData.abn,
        gst_registered: formData.gst_registered,
        default_currency: formData.default_currency,
        payment_terms_days: formData.payment_terms_days,
        invoice_label_seller: formData.invoice_label_seller,
        invoice_label_seller_sub: formData.invoice_label_seller_sub,
        invoice_label_buyer: formData.invoice_label_buyer
      };

      const newProfile = await OrgProfiles.create(profileData);
      await OrgProfiles.update(newProfile.id, { org_id: newProfile.id });

      // Only create a Creator record for Creator org_type, not for Agency
      if (formData.org_type === 'Creator') {
        await Creator.create({
          display_name: formData.display_name,
          legal_name: formData.legal_name,
          email: formData.email,
          abn: formData.abn
        });
      }

    } catch (error) {
      console.error('Error creating profile:', error);
    }
    setIsLoading(false);
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1: // New Hero Page
        return (
          <div className="space-y-5 text-center">
            <h1 className="text-xl sm:text-2xl font-sans font-black text-slate-800 max-w-3xl mx-auto leading-tight">
              I am <span className="text-blue-600">Clara</span> 😎 I do the boring stuff: campaigns, rights, invoices, so you don't have to.{' '}
              You focus on going viral, I will focus on getting you paid.
            </h1>
            <FeatureSlider />
            <div className="max-w-xl mx-auto">
              <div className={`flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all duration-200 ${termsAccepted ? 'bg-green-50 border-green-400' : 'bg-slate-50 border-slate-200 hover:border-slate-300'}`}
                onClick={() => setTermsAccepted(!termsAccepted)}
              >
                <div className={`w-5 h-5 rounded flex-shrink-0 mt-0.5 flex items-center justify-center border-2 transition-all ${termsAccepted ? 'bg-green-500 border-green-500' : 'border-slate-400'}`}>
                  {termsAccepted && <CheckCircle2 className="w-4 h-4 text-white" />}
                </div>
                <p className="text-sm text-slate-700 text-left leading-relaxed">
                  I agree to ClaraOP's{" "}
                  <a
                   href="#terms"
                   onClick={(e) => { e.stopPropagation(); window.open(createPageUrl('Info'), '_blank'); }}
                   className="text-blue-600 underline hover:text-blue-700 font-semibold"
                  >
                   Terms and Conditions
                  </a>{" "}
                  and{" "}
                  <a
                   href="#privacy"
                   onClick={(e) => { e.stopPropagation(); window.open(createPageUrl('Info'), '_blank'); }}
                   className="text-blue-600 underline hover:text-blue-700 font-semibold"
                  >
                   Privacy Policy
                  </a>
                  , including the use of my data as described therein.
                </p>
              </div>
              {!termsAccepted && (
                <p className="text-xs text-slate-400 mt-2 flex items-center justify-center gap-1">
                  <Shield className="w-3 h-3" />
                  You must accept the terms to continue
                </p>
              )}
            </div>
          </div>
        );

      case 2: // Old Step 1
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <img 
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68b2feb827137ce8af7e1c97/75306ff6f_ClaraOPv2.png"
                alt="ClaraOP Logo"
                className="w-20 h-20 rounded-3xl shadow-sm border border-slate-200 mx-auto"
              />
              <h2 className="text-3xl font-sans font-black text-blue-600">Welcome to ClaraOP!</h2>
              <p className="text-slate-600 font-sans text-lg max-w-md mx-auto">
                Let's get you set up in just a few quick steps. We'll help you create your creator profile and get ready to manage your campaigns.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
              <div className="p-6 bg-blue-50 rounded-2xl shadow-sm border border-slate-200 text-center">
                <Building className="w-8 h-8 text-blue-600 mx-auto mb-3" />
                <h3 className="font-bold text-blue-800 mb-2">Business Profile</h3>
                <p className="text-sm text-blue-600">Set up your business details and invoice settings</p>
              </div>
              <div className="p-6 bg-purple-50 rounded-2xl shadow-sm border border-slate-200 text-center">
                <Users className="w-8 h-8 text-purple-600 mx-auto mb-3" />
                <h3 className="font-bold text-purple-800 mb-2">Creator Profile</h3>
                <p className="text-sm text-purple-600">Create your creator identity for campaigns</p>
              </div>
            </div>
          </div>
        );

      case 3: // Old Step 2 (Mandatory)
        return (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-sans font-black text-slate-800">Create Your Profile</h2>
              <p className="text-slate-500 font-sans text-base sm:text-lg max-w-md mx-auto">This is a mandatory step to set up your business identity.</p>
            </div>

            {/* Org Type Selection */}
            <div className="space-y-2">
              <Label className="font-bold text-slate-700">I am a... *</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({...formData, org_type: 'Creator', invoice_label_seller: 'Creator', invoice_label_seller_sub: 'Content Creator'})}
                  className={`p-4 rounded-2xl border-2 transition-all text-left ${formData.org_type === 'Creator' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                >
                  <Users className={`w-6 h-6 mb-2 ${formData.org_type === 'Creator' ? 'text-blue-600' : 'text-slate-400'}`} />
                  <p className={`font-bold text-sm ${formData.org_type === 'Creator' ? 'text-blue-700' : 'text-slate-600'}`}>Creator</p>
                  <p className="text-xs text-slate-500 mt-1">Manage my own campaigns & invoices</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, org_type: 'Agency', invoice_label_seller: 'Agency', invoice_label_seller_sub: 'Creator Management'})}
                  className={`p-4 rounded-2xl border-2 transition-all text-left ${formData.org_type === 'Agency' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                >
                  <Building className={`w-6 h-6 mb-2 ${formData.org_type === 'Agency' ? 'text-blue-600' : 'text-slate-400'}`} />
                  <p className={`font-bold text-sm ${formData.org_type === 'Agency' ? 'text-blue-700' : 'text-slate-600'}`}>Agency</p>
                  <p className="text-xs text-slate-500 mt-1">Manage campaigns for multiple creators</p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-2">
                <Label htmlFor="display_name" className="font-bold text-slate-700">Display Name *</Label>
                <Input
                  id="display_name"
                  value={formData.display_name}
                  onChange={(e) => setFormData({...formData, display_name: e.target.value})}
                  placeholder={formData.org_type === 'Agency' ? 'e.g., Talent Agency Name' : 'e.g., Your Creator Name'}
                  className="rounded-xl h-12 shadow-sm border border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="legal_name" className="font-bold text-slate-700">Legal Name *</Label>
                <Input
                  id="legal_name"
                  value={formData.legal_name}
                  onChange={(e) => setFormData({...formData, legal_name: e.target.value})}
                  placeholder="e.g., Your Full Legal Name"
                  className="rounded-xl h-12 shadow-sm border border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="font-bold text-slate-700">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="your.email@example.com"
                  className="rounded-xl h-12 shadow-sm border border-slate-200"
                  disabled
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="abn" className="font-bold text-slate-700">ABN (Optional)</Label>
                <Input
                  id="abn"
                  value={formData.abn}
                  onChange={(e) => setFormData({...formData, abn: e.target.value})}
                  placeholder="Your Australian Business Number"
                  className="rounded-xl h-12 shadow-sm border border-slate-200"
                />
              </div>
            </div>
          </div>
        );

      case 4: // Old Step 3
        return (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto" />
              <h2 className="text-2xl font-sans font-black text-slate-800">Profile Created!</h2>
              <p className="text-slate-600 font-sans">Your creator profile is ready. Let's set up advanced features.</p>
            </div>

            <div className="max-w-2xl mx-auto space-y-4">
              <div className="p-6 bg-gradient-to-br from-purple-50 to-blue-50 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-purple-800 mb-3 flex items-center">
                  <Star className="w-5 h-5 mr-2" />
                  Gmail Campaign Intake (Beta)
                </h3>
                <p className="text-purple-600 text-sm mb-4">
                  Automatically detect campaign requests from your Gmail inbox and convert them into draft campaigns.
                </p>
                <p className="text-xs text-purple-500">
                  ✨ This is an optional feature you can enable later in Labs
                </p>
              </div>

              <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-green-800 mb-3">What's Next?</h3>
                <ul className="text-green-600 text-sm space-y-2">
                  <li>• Create your first campaign</li>
                  <li>• Add deliverables and track progress</li>
                  <li>• Generate professional invoices</li>
                  <li>• Log usage rights for your content</li>
                </ul>
              </div>
            </div>
          </div>
        );

      case 5: // Old Step 4
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-3xl flex items-center justify-center mx-auto shadow-sm border border-slate-200">
                <CheckCircle2 className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-2xl font-sans font-black text-blue-600">You're All Set!</h2>
              <p className="text-slate-600 font-sans text-base max-w-md mx-auto">
                Welcome to ClaraOP! You're ready to start managing your creator partnerships with clarity and confidence.
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const canProceed = () => {
    if (currentStep === 1) return termsAccepted;
    if (currentStep === 3) return formData.display_name && formData.legal_name && formData.email;
    return true;
  };

  return (
    <div className="fixed inset-0 bg-slate-50 z-50 flex flex-col p-4">
      <div className="flex-1 flex items-center justify-center overflow-y-auto py-4">
      <Card className="w-full max-w-4xl bg-white shadow-sm border border-slate-200 border-0 rounded-3xl">
        <CardHeader className="text-center p-4 sm:p-6">
          <Progress value={progress} className="w-full max-w-sm mx-auto mb-4 h-2" />
          <p className="font-bold text-sm text-slate-500">
            Step {currentStep} of {totalSteps}
          </p>
        </CardHeader>
        
        <CardContent className="p-4 sm:p-6 pt-0">
          {renderStep()}
          
          <div className="flex flex-col-reverse sm:flex-row sm:justify-between items-center mt-6 pt-4 border-t border-slate-200 gap-3">
            {currentStep > 1 && currentStep < totalSteps ? (
              <Button
                variant="outline"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="rounded-xl font-bold w-full sm:w-auto"
              >
                Back
              </Button>
            ) : (
              <div className="hidden sm:block"></div>
            )}
            
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              {currentStep > 1 && currentStep !== 3 && currentStep < totalSteps && (
                <Button
                  variant="ghost"
                  onClick={handleSkip}
                  className="rounded-xl font-bold text-slate-600 hover:text-slate-800 flex items-center justify-center w-full sm:w-auto"
                >
                  <FastForward className="w-4 h-4 mr-2" />
                  Skip for now
                </Button>
              )}
              
              {currentStep < totalSteps ? (
                <Button
                  onClick={handleNext}
                  disabled={!canProceed() || isLoading}
                  className="bg-blue-600 hover:scale-[1.02] text-white rounded-xl px-6 py-3 font-bold shadow-lg transition-all duration-300 w-full sm:w-auto"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <span>{currentStep === 3 ? 'Create Profile' : 'Continue'}</span>
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  onClick={onComplete}
                  className="bg-blue-600 hover:scale-[1.02] text-white rounded-xl px-6 py-3 font-bold shadow-lg transition-all duration-300 w-full sm:w-auto"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}