import React, { useEffect, useState } from "react";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { processGoogleOAuth } from "@/api/api-client";

export default function OAuthCallback() {
  const [status, setStatus] = useState("processing"); // processing, success, error
  const [message, setMessage] = useState("Processing authentication...");
  const [error, setError] = useState(null);

  useEffect(() => {
    // Immediately capture URL params before any redirects
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const errorParam = urlParams.get('error');
    
    // Store in sessionStorage so we don't lose them after login
    if (code && state) {
      sessionStorage.setItem('oauth_code', code);
      sessionStorage.setItem('oauth_state', state);
    }
    
    handleOAuthCallback(code, state, errorParam);
  }, []);

  const handleOAuthCallback = async (codeParam, stateParam, errorParam) => {
    try {
      // Try to get from params first, then from sessionStorage
      let code = codeParam || sessionStorage.getItem('oauth_code');
      let state = stateParam || sessionStorage.getItem('oauth_state');

      // Handle Google error
      if (errorParam) {
        setStatus("error");
        setError(`Google returned an error: ${errorParam.replace(/_/g, ' ')}`);
        sessionStorage.removeItem('oauth_code');
        sessionStorage.removeItem('oauth_state');
        return;
      }

      if (!code || !state) {
        setStatus("error");
        setError("Missing authorization code or state from Google. The OAuth parameters may have been lost during login redirect.");
        return;
      }

      setMessage("Exchanging authorization code...");

      // Call backend function to exchange code for tokens
      const response = await processGoogleOAuth({ 
        code, 
        state,
        currentOrigin: window.location.origin 
      });

      // Clear stored params after use
      sessionStorage.removeItem('oauth_code');
      sessionStorage.removeItem('oauth_state');

      if (response.data && response.data.success) {
        setStatus("success");
        setMessage("Gmail connected successfully!");
        
        // Redirect to Labs after a short delay
        setTimeout(() => {
          window.location.href = createPageUrl("LabsBeta") + "?gmail_connected=true";
        }, 1500);
      } else {
        throw new Error(response.data?.error || "Failed to complete OAuth");
      }

    } catch (err) {
      console.error("OAuth callback error:", err);
      setStatus("error");
      setError(err.message || "An unexpected error occurred");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="bg-white rounded-3xl shadow-xl p-8 max-w-md w-full mx-4 text-center">
        {status === "processing" && (
          <>
            <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Connecting Gmail</h1>
            <p className="text-gray-600">{message}</p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Success!</h1>
            <p className="text-gray-600 mb-4">{message}</p>
            <p className="text-sm text-gray-500">Redirecting to Labs...</p>
          </>
        )}

        {status === "error" && (
          <>
            <XCircle className="w-16 h-16 text-blue-600 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Connection Failed</h1>
            <p className="text-blue-600 mb-6">{error}</p>
            <Link to={createPageUrl("LabsBeta")}>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6">
                Back to Labs
              </Button>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}