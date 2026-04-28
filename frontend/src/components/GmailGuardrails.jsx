/**
 * ============================================================================
 * GMAIL INTEGRATION GUARDRAILS - READ BEFORE MODIFYING OAUTH
 * ============================================================================
 * 
 * CRITICAL: DO NOT MODIFY THESE FILES WITHOUT UNDERSTANDING THE FULL OAUTH FLOW
 * 
 * ============================================================================
 * CORE OAUTH FILES (PROTECTED)
 * ============================================================================
 * 
 * 1. pages/OAuthCallback.jsx - Handles Google OAuth redirect
 *    - Stores `code` and `state` in sessionStorage before login redirect
 *    - Retrieves params after login and calls `processGoogleOAuth`
 *    - DO NOT remove sessionStorage logic - prevents param loss on login redirect
 * 
 * 2. functions/processGoogleOAuth.js - Backend token exchange
 *    - Verifies JWT state token
 *    - Exchanges auth code for tokens with Google
 *    - Uses `redirectUri` from state token (NOT hardcoded)
 *    - Stores tokens in `nx_connected_accounts` entity
 * 
 * 3. functions/signStateToken.js - Creates signed JWT state
 *    - Includes userId and redirectUri in JWT payload
 *    - Used to prevent CSRF and track redirect URI
 * 
 * 4. functions/getOAuthConfig.js - Returns Google Client ID to frontend
 *    - Never expose GOOGLE_CLIENT_SECRET to frontend
 * 
 * 5. pages/LabsBeta.jsx - Gmail connection UI
 *    - Constructs OAuth URL with correct redirect_uri
 *    - Uses `window.location.origin + '/OAuthCallback'` for redirect
 * 
 * ============================================================================
 * REQUIRED SECRETS (Environment Variables)
 * ============================================================================
 * - GOOGLE_CLIENT_ID - From Google Cloud Console
 * - GOOGLE_CLIENT_SECRET - From Google Cloud Console  
 * - JWT_SECRET - For signing state tokens
 * 
 * ============================================================================
 * GOOGLE CLOUD CONSOLE CONFIGURATION
 * ============================================================================
 * Authorized redirect URIs MUST include:
 * - https://preview--clara-op-af7e1c97.base44.app/OAuthCallback
 * - https://clara-op-af7e1c97.base44.app/OAuthCallback
 * - Any other deployment URLs with `/OAuthCallback` path
 * 
 * ============================================================================
 * ENTITY SCHEMA (PROTECTED)
 * ============================================================================
 * nx_connected_accounts - Stores OAuth tokens and connection status
 *   - user_id, provider, email_address
 *   - access_token, refresh_token, token_expiry, status
 * 
 * ============================================================================
 * COMMON ISSUES & FIXES
 * ============================================================================
 * 1. redirect_uri_mismatch: Ensure Google Console has exact URI frontend sends
 * 2. Lost OAuth params after login: sessionStorage preserves code/state
 * 3. Token exchange fails: redirectUri in state must match what was sent
 * 
 * ============================================================================
 * DO NOT:
 * ============================================================================
 * - Change the OAuthCallback page path without updating Google Console
 * - Remove sessionStorage logic from OAuthCallback
 * - Hardcode redirect URIs in backend (use state token)
 * - Modify nx_connected_accounts schema without migration plan
 * - Delete or rename any of the core OAuth files listed above
 * 
 * ============================================================================
 */

// This file exists purely for documentation purposes
// It is not rendered anywhere in the app
export default function GmailGuardrails() {
  return null;
}