import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import * as jwt from 'npm:jsonwebtoken@9.0.2';

Deno.serve(async (req) => {
    const appBaseUrl = new URL(req.url).origin;
    const labsUrl = new URL("/LabsBeta", appBaseUrl);

    try {
        const url = new URL(req.url);
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        const errorParam = url.searchParams.get('error');

        const JWT_SECRET = Deno.env.get('JWT_SECRET');
        if (!JWT_SECRET) {
            throw new Error("Server configuration error: JWT_SECRET is not set.");
        }

        if (errorParam) {
            throw new Error(`Google OAuth error: ${errorParam}`);
        }

        if (!code || !state) {
            throw new Error("Missing authorization code or state from Google.");
        }

        // Verify the state token to prevent CSRF
        let decodedState;
        try {
            decodedState = jwt.verify(state, JWT_SECRET);
        } catch (jwtError) {
            throw new Error("Invalid state parameter. Potential CSRF attack.");
        }
        
        // Exchange authorization code for tokens
        const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
        const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');
        const OAUTH_REDIRECT_URI = Deno.env.get('OAUTH_REDIRECT_URI');

        if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !OAUTH_REDIRECT_URI) {
            throw new Error("Server OAuth configuration is incomplete.");
        }

        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                client_id: GOOGLE_CLIENT_ID,
                client_secret: GOOGLE_CLIENT_SECRET,
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: OAUTH_REDIRECT_URI
            })
        });

        if (!tokenResponse.ok) {
            const errorData = await tokenResponse.json();
            throw new Error(`Token exchange failed: ${errorData.error_description || 'Unknown error'}`);
        }
        const tokenData = await tokenResponse.json();

        // Get user's profile info from Google
        const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { 'Authorization': `Bearer ${tokenData.access_token}` }
        });

        if (!profileResponse.ok) {
            throw new Error("Failed to fetch user profile from Google.");
        }
        const profileData = await profileResponse.json();

        // Save data to Base44 database
        const base44 = createClientFromRequest(req);
        const accountData = {
            user_id: decodedState.userId,
            provider: "google",
            email_address: profileData.email,
            access_token: `encrypted_${tokenData.access_token}`,
            refresh_token: tokenData.refresh_token ? `encrypted_${tokenData.refresh_token}` : null,
            token_expiry: new Date(Date.now() + (tokenData.expires_in * 1000)).toISOString(),
            status: "Connected"
        };
        
        const existing = await base44.asServiceRole.entities.nx_connected_accounts.filter({ user_id: decodedState.userId, provider: "google" });
        if (existing.length > 0) {
            await base44.asServiceRole.entities.nx_connected_accounts.update(existing[0].id, accountData);
        } else {
            await base44.asServiceRole.entities.nx_connected_accounts.create(accountData);
        }

        // Redirect to success page
        labsUrl.searchParams.set("gmail_connected", "true");
        return Response.redirect(labsUrl.toString(), 302);

    } catch (error) {
        // --- THIS IS THE SAFETY NET ---
        // If any error occurs above, it will be caught here and redirected
        console.error('OAuth Callback Error:', error);
        labsUrl.searchParams.set("gmail_error", error.message || "An unknown error occurred during callback.");
        return Response.redirect(labsUrl.toString(), 302);
    }
});