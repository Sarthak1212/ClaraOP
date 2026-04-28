import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Mail, Settings, Zap, Shield } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { AutomationEngine } from "../components/automation/AutomationEngine";
import { User, OrgProfiles, OrgSettings, nx_connected_accounts, getOAuthConfig, signStateToken, nxGmail_fetchEmails } from "@/api/api-client";

export default function LabsBeta() {
  const [user, setUser] = useState(null);
  const [orgProfile, setOrgProfile] = useState(null);
  const [orgSettings, setOrgSettings] = useState(null);
  const [connectedAccount, setConnectedAccount] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState(null); // Add error state

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const oauthError = urlParams.get('gmail_error'); // This will now come from our HTML error page redirect
    const gmailConnected = urlParams.get('gmail_connected');

    if (oauthError) {
        setError(`Connection Error: ${oauthError.replace(/_/g, ' ')}`);
        // Clean the URL to avoid showing the error on refresh
        window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (gmailConnected) {
        toast({
            title: "Gmail Connected Successfully!",
            description: "Your account is now linked.",
            className: "bg-green-50 border-green-200"
        });
        window.history.replaceState({}, document.title, window.location.pathname);
    }
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      
      // Load org profile
      const orgProfiles = await OrgProfiles.list();
      const userOrgProfile = orgProfiles.find(p => p.created_by === currentUser.email);
      setOrgProfile(userOrgProfile);

      if (userOrgProfile) {
        // Load org settings
        const settings = await OrgSettings.filter({ org_id: userOrgProfile.id });
        const orgSetting = settings[0];
        setOrgSettings(orgSetting);

        // Load connected Gmail account
        const accounts = await nx_connected_accounts.filter({ 
          user_id: currentUser.id, 
          provider: "google",
          status: "Connected"
        });
        setConnectedAccount(accounts[0]);

        // Clear stale error banner if Gmail is connected
        if (accounts[0] && orgSetting?.gmail_status_banner?.includes('expired')) {
          await OrgSettings.update(orgSetting.id, { gmail_status_banner: null });
          setOrgSettings({ ...orgSetting, gmail_status_banner: null });
        }
      }
    } catch (error) {
      console.error('Error loading labs data:', error);
    }
    setIsLoading(false);
  };

  const handleToggleBetaIntake = async (enabled) => {
    try {
      if (orgSettings) {
        await OrgSettings.update(orgSettings.id, {
          enable_beta_intake: enabled
        });
      } else {
        await OrgSettings.create({
          org_id: orgProfile.id,
          enable_beta_intake: enabled
        });
      }
      
      toast({
        title: enabled ? "Beta Intake Enabled" : "Beta Intake Disabled",
        description: enabled 
          ? "Beta email simulation is now active"
          : "Beta email simulation has been disabled",
        className: "bg-green-50 border-green-200"
      });
      
      loadData();
    } catch (error) {
      toast({
        title: "Settings Update Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleToggleGmailBackend = async (enabled) => {
    try {
      if (orgSettings) {
        const updateData = {
          enable_gmail_backend: enabled,
        };
        // Auto-adjust intake mode based on backend enablement
        if (enabled) {
          // If enabling Gmail, set to hybrid if beta is also enabled, else gmail_only
          updateData.intake_mode = (orgSettings.enable_beta_intake !== false) ? 'hybrid' : 'gmail_only';
        } else {
          // If disabling Gmail, set to beta_only if beta is enabled, else to default 'beta_only' (as no other option)
          updateData.intake_mode = (orgSettings.enable_beta_intake !== false) ? 'beta_only' : 'beta_only';
        }
        await OrgSettings.update(orgSettings.id, updateData);
      } else {
        await OrgSettings.create({
          org_id: orgProfile.id,
          enable_gmail_backend: enabled,
          enable_beta_intake: true, // Default beta intake to true if no settings exist
          intake_mode: enabled ? 'hybrid' : 'beta_only'
        });
      }
      
      toast({
        title: enabled ? "Gmail Backend Enabled" : "Gmail Backend Disabled",
        description: enabled 
          ? "Real Gmail integration is now active"
          : "Gmail integration has been disabled",
        className: "bg-green-50 border-green-200"
      });
      
      loadData();
    } catch (error) {
      toast({
        title: "Settings Update Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleIntakeModeChange = async (mode) => {
    try {
      if (orgSettings) {
        await OrgSettings.update(orgSettings.id, {
          intake_mode: mode
        });
      } else {
        await OrgSettings.create({
          org_id: orgProfile.id,
          intake_mode: mode,
          enable_beta_intake: mode !== 'gmail_only', // If not gmail_only, enable beta
          enable_gmail_backend: mode !== 'beta_only' // If not beta_only, enable gmail backend
        });
      }
      
      toast({
        title: "Intake Mode Updated",
        description: `Switched to ${mode.replace('_', ' ')} mode`,
        className: "bg-green-50 border-green-200"
      });
      
      loadData();
    } catch (error) {
      toast({
        title: "Mode Update Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleConnectGmail = async () => {
    setIsConnecting(true);
    try {
      const configResponse = await getOAuthConfig({});
      
      if (!configResponse.data || !configResponse.data.client_id) {
        throw new Error('Failed to get OAuth configuration from backend');
      }

      // Dynamically construct redirect_uri from frontend origin - use OAuthCallback page
      const currentOrigin = window.location.origin;
      const redirect_uri = `${currentOrigin}/OAuthCallback`;

      const stateResponse = await signStateToken({ userId: user.id, redirectUri: redirect_uri });

      if (!stateResponse.data || !stateResponse.data.stateToken) {
          throw new Error("Could not generate a secure state token.");
      }
      const state = stateResponse.data.stateToken;
      
      const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      authUrl.search = new URLSearchParams({
        client_id: configResponse.data.client_id,
        redirect_uri: redirect_uri,
        response_type: 'code',
        scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email',
        state: state,
        access_type: 'offline',
        prompt: 'consent',
      }).toString();

      // DEBUG: Log the full auth URL
      console.log('Full Google Auth URL:', authUrl.toString());

      window.top.location.href = authUrl.toString();
      
    } catch (error) {
      console.error('Error initiating OAuth:', error);
      toast({
        title: "Connection Failed",
        description: error.message,
        variant: "destructive"
      });
      setIsConnecting(false);
    }
  };

  const handleDisconnectGmail = async () => {
    try {
      // Update the connected account status directly
      if (connectedAccount) {
        await nx_connected_accounts.update(connectedAccount.id, { status: "Revoked" });
        toast({
          title: "Gmail Disconnected",
          description: "Your Gmail account has been disconnected.",
          className: "bg-orange-50 border-orange-200"
        });
        loadData();
      }
    } catch (error) {
      toast({
        title: "Disconnection Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleManualScan = async (source = 'auto') => {
    setIsScanning(true);
    try {
      const currentIntakeMode = orgSettings?.intake_mode || 'beta_only';
      
      toast({
        title: "Manual Scan Started",
        description: `Scanning ${source === 'auto' ? (currentIntakeMode === 'beta_only' ? 'Beta' : (currentIntakeMode === 'gmail_only' ? 'Gmail' : 'Beta & Gmail')) : source} and processing queue...`,
        className: "bg-blue-50 border-blue-200"
      });

      let scanResults = [];
      
      // Perform Beta scan if applicable
      if (source === 'beta' || (source === 'auto' && (currentIntakeMode === 'beta_only' || currentIntakeMode === 'hybrid'))) {
        try {
          const betaResult = await AutomationEngine.scanBetaForCampaigns(user.id);
          scanResults.push(betaResult);
        } catch (error) {
          console.error('Beta scan error:', error);
        }
      }
      
      // Perform Gmail scan if applicable
      if (source === 'gmail' || (source === 'auto' && (currentIntakeMode === 'gmail_only' || currentIntakeMode === 'hybrid'))) {
        try {
          const response = await nxGmail_fetchEmails({});

          if (response.data && response.data.success) {
            scanResults.push({
              success: true,
              emails_found: response.data.emails_found || 0,
              source: 'gmail'
            });
          } else {
            throw new Error(response.data?.error || 'Gmail scan failed');
          }
        } catch (error) {
          console.error('Gmail scan error:', error);
          toast({
            title: "Gmail Scan Error",
            description: error.message || "Failed to scan Gmail",
            variant: "destructive"
          });
        }
      }

      // Process email queue
      try {
        const processResult = await AutomationEngine.processEmailQueue();
        const totalEmails = scanResults.reduce((sum, r) => sum + (r.emails_found || 0), 0);
        
        toast({
          title: "Manual Scan Complete",
          description: `Found ${totalEmails} emails. ${processResult.drafts_created} drafts created.`,
          className: "bg-green-50 border-green-200"
        });
      } catch (error) {
        console.error('Process queue error:', error);
        toast({
          title: "Manual Scan Completed",
          description: "Scan completed but queue processing had issues",
          className: "bg-yellow-50 border-yellow-200"
        });
      }
      
      loadData();
    } catch (error) {
      console.error('Manual scan error:', error);
      toast({
        title: "Manual Scan Failed",
        description: error.message,
        variant: "destructive"
      });
    }
    setIsScanning(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">Loading Labs settings...</p>
      </div>
    );
  }

  if (!orgProfile) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-6" />
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Setup Required</h2>
        <p className="text-gray-600 mb-6">
          Please complete your business profile setup before accessing Labs features.
        </p>
      </div>
    );
  }

  const isGmailBackendEnabled = orgSettings?.enable_gmail_backend || false;
  const isBetaIntakeEnabled = orgSettings?.enable_beta_intake !== false; // Default true if not explicitly set to false
  const intakeMode = orgSettings?.intake_mode || 'beta_only'; // Default 'beta_only'
  const isGmailConnected = connectedAccount?.status === "Connected";

  return (
    <div className="max-w-4xl mx-auto font-sans">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-5 h-5 text-purple-600" />
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-sans font-black text-gray-800">
            LABS (BETA)
          </h1>
        </div>
        <p className="font-sans text-gray-600 text-xs sm:text-sm font-semibold">
          Experimental features and advanced integrations
        </p>
      </div>

      <div className="space-y-8">
        {/* Gmail Status Banner & OAUTH ERROR*/}
        {error && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl">
                <p className="text-red-800 font-medium capitalize">
                    <AlertTriangle className="inline w-4 h-4 mr-2"/>
                    {error}
                </p>
            </div>
        )}
        {orgSettings?.gmail_status_banner && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl">
            <p className="text-blue-800 font-medium">{orgSettings.gmail_status_banner}</p>
          </div>
        )}

        {/* Master Feature Toggles */}
        <Card className="bg-white shadow-sm border-0 rounded-3xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-xl font-sans font-bold text-gray-800">
              <Settings className="w-6 h-6 text-purple-600" />
              Intake Pipeline Configuration
              <Badge variant="outline" className="bg-purple-100 text-purple-700 font-medium">
                BETA
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Beta Intake Toggle */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-blue-50 rounded-2xl gap-4">
              <div>
                <p className="font-semibold text-gray-800">Enable Beta Intake (Mock Emails)</p>
                <p className="text-sm text-gray-500">
                  Generate AI-powered mock campaign request emails for testing
                </p>
              </div>
              <Switch
                checked={isBetaIntakeEnabled}
                onCheckedChange={handleToggleBetaIntake}
                className="flex-shrink-0"
              />
            </div>

            {/* Gmail Backend Toggle */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-green-50 rounded-2xl gap-4">
              <div>
                <p className="font-semibold text-gray-800">Enable Gmail Backend</p>
                <p className="text-sm text-gray-500">
                  Connect to real Gmail account for automatic email processing
                </p>
              </div>
              <Switch
                checked={isGmailBackendEnabled}
                onCheckedChange={handleToggleGmailBackend}
                className="flex-shrink-0"
              />
            </div>

            {/* Intake Mode Selection */}
            {(isBetaIntakeEnabled || isGmailBackendEnabled) && (
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="font-semibold text-gray-800 mb-3">Intake Mode</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    onClick={() => handleIntakeModeChange('beta_only')}
                    className={`p-3 rounded-xl text-center font-medium transition-all ${
                      intakeMode === 'beta_only'
                        ? 'bg-blue-100 text-blue-800 border-2 border-blue-300'
                        : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
                    }`}
                    disabled={!isBetaIntakeEnabled}
                  >
                    Beta Only
                  </button>
                  <button
                    onClick={() => handleIntakeModeChange('gmail_only')}
                    className={`p-3 rounded-xl text-center font-medium transition-all ${
                      intakeMode === 'gmail_only'
                        ? 'bg-green-100 text-green-800 border-2 border-green-300'
                        : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
                    }`}
                    disabled={!isGmailBackendEnabled}
                  >
                    Gmail Only
                  </button>
                  <button
                    onClick={() => handleIntakeModeChange('hybrid')}
                    className={`p-3 rounded-xl text-center font-medium transition-all ${
                      intakeMode === 'hybrid'
                        ? 'bg-purple-100 text-purple-800 border-2 border-purple-300'
                        : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
                    }`}
                    disabled={!isBetaIntakeEnabled || !isGmailBackendEnabled}
                  >
                    Hybrid
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {intakeMode === 'beta_only' && 'Only mock emails will be generated'}
                  {intakeMode === 'gmail_only' && 'Only real Gmail emails will be processed'}
                  {intakeMode === 'hybrid' && 'Both sources active; Gmail takes priority on conflicts'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gmail Connection Status */}
        {isGmailBackendEnabled && (
          <Card className="bg-white shadow-sm border-0 rounded-3xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-xl font-sans font-bold text-gray-800">
                <Mail className="w-6 h-6 text-blue-600" />
                Gmail Connection
                <Badge variant="outline" className="bg-blue-100 text-blue-700 font-medium">
                  REAL
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-blue-50 rounded-2xl gap-4">
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">Gmail Account Status</p>
                  {isGmailConnected ? (
                    <div className="space-y-2">
                      <p className="text-sm text-green-600">
                        ✓ Connected: {connectedAccount.email_address}
                      </p>
                      {orgSettings?.gmail_last_scan_at && (
                        <p className="text-xs text-gray-500">
                          Last scan: {format(new Date(orgSettings.gmail_last_scan_at), 'PPp')}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      Connect your Gmail account to start processing real emails
                    </p>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                  {isGmailConnected ? (
                    <>
                      <Button
                        variant="outline"
                        onClick={handleDisconnectGmail}
                        className="rounded-full w-full"
                      >
                        Disconnect
                      </Button>
                    </>
                  ) : (
                    <Button
                      onClick={handleConnectGmail}
                      disabled={isConnecting}
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-full w-full"
                    >
                      {isConnecting ? "Connecting..." : "Connect Gmail"}
                    </Button>
                  )}
                </div>
              </div>

              {/* Gmail Scanner Configuration */}
              <div className="p-4 bg-yellow-50 rounded-2xl">
                  <div className="flex items-start gap-3">
                    <Settings className="w-5 h-5 text-yellow-600 mt-1" />
                    <div>
                      <p className="font-semibold text-gray-800">Gmail Scanner Configuration</p>
                      <p className="text-sm text-gray-600 mb-2">
                        The system scans for emails with subject containing "Campaign request" from the last 14 days.
                      </p>
                      <ul className="text-xs text-gray-500 space-y-1">
                        <li>• Runs every 10 minutes when enabled</li>
                        <li>• Only processes new emails (no duplicates)</li>
                        <li>• Extracts: Brand, Campaign title, Amount, Due date, PO number</li>
                        <li>• Creates drafts requiring manual approval</li>
                      </ul>
                    </div>
                  </div>
                </div>
            </CardContent>
          </Card>
        )}

        {/* Manual Scan Controls */}
        {(isBetaIntakeEnabled || (isGmailBackendEnabled && isGmailConnected)) && (
          <Card className="bg-white shadow-sm border-0 rounded-3xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-xl font-sans font-bold text-gray-800">
                <Zap className="w-6 h-6 text-orange-600" />
                Manual Scan Controls
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {intakeMode === 'beta_only' && (
                  <Button
                    onClick={() => handleManualScan('beta')}
                    disabled={isScanning}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-full"
                  >
                    {isScanning ? "Scanning..." : "Run Beta Scan"}
                  </Button>
                )}
                
                {intakeMode === 'gmail_only' && (
                  <Button
                    onClick={() => handleManualScan('gmail')}
                    disabled={isScanning || !isGmailConnected}
                    className="bg-green-600 hover:bg-green-700 text-white rounded-full"
                  >
                    {isScanning ? "Scanning..." : "Run Gmail Scan"}
                  </Button>
                )}
                
                {intakeMode === 'hybrid' && (
                  <>
                    <Button
                      onClick={() => handleManualScan('beta')}
                      disabled={isScanning}
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-full"
                    >
                      {isScanning ? "Scanning Beta..." : "Scan (Beta)"}
                    </Button>
                    <Button
                      onClick={() => handleManualScan('gmail')}
                      disabled={isScanning || !isGmailConnected}
                      className="bg-green-600 hover:bg-green-700 text-white rounded-full"
                    >
                      {isScanning ? "Scanning Gmail..." : "Scan (Gmail)"}
                    </Button>
                    <Button
                      onClick={() => handleManualScan('auto')}
                      disabled={isScanning}
                      className="bg-purple-600 hover:bg-purple-700 text-white rounded-full"
                    >
                      {isScanning ? "Scanning Both..." : "Scan Both"}
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Safety & Configuration Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Security Notice */}
          <div className="p-4 bg-green-50 rounded-2xl">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-green-600 mt-1" />
              <div>
                <p className="font-semibold text-gray-800">Privacy & Security</p>
                <ul className="text-sm text-gray-600 space-y-1 mt-1">
                  <li>• Only email headers and snippets are stored</li>
                  <li>• OAuth tokens are encrypted</li>
                  <li>• Read-only access to Gmail</li>
                  <li>• Independent pipelines with instant rollback</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Kill Switch */}
          <div className="p-4 bg-blue-50 rounded-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-blue-600 mt-1" />
              <div>
                <p className="font-semibold text-gray-800">Emergency Controls</p>
                <p className="text-sm text-gray-600 mt-1 mb-3">
                  Instantly disable all automated processing
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleToggleBetaIntake(false);
                    handleToggleGmailBackend(false);
                  }}
                  className="border-blue-300 text-blue-600 hover:bg-blue-50 rounded-full"
                >
                  Kill Switch (Turn Off All)
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}