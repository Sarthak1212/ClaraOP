import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import * as jwt from 'npm:jsonwebtoken@9.0.2';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const url = new URL(req.url);
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        const action = url.searchParams.get('action');

        // Get environment variables
        const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
        const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');
        const OAUTH_REDIRECT_URI = Deno.env.get('OAUTH_REDIRECT_URI');
        const JWT_SECRET = Deno.env.get('JWT_SECRET');

        if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !OAUTH_REDIRECT_URI || !JWT_SECRET) {
            return Response.json({ error: 'OAuth configuration incomplete' }, { status: 500 });
        }

        // Handle OAuth callback
        if (code && state) {
            try {
                // Verify and decode the state JWT
                let decodedState;
                try {
                    decodedState = jwt.verify(state, JWT_SECRET);
                } catch (jwtError) {
                    throw new Error('Invalid state parameter - potential CSRF attack');
                }

                if (decodedState.userId !== user.id) {
                    throw new Error('State user mismatch - potential CSRF attack');
                }

                // Exchange authorization code for tokens
                const tokenRequestBody = new URLSearchParams({
                    client_id: GOOGLE_CLIENT_ID,
                    client_secret: GOOGLE_CLIENT_SECRET,
                    code: code,
                    grant_type: 'authorization_code',
                    redirect_uri: OAUTH_REDIRECT_URI
                });

                const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: tokenRequestBody
                });

                if (!tokenResponse.ok) {
                    const errorData = await tokenResponse.json();
                    throw new Error(`Token exchange failed: ${errorData.error_description || errorData.error}`);
                }

                const tokenData = await tokenResponse.json();

                // Get user's Gmail profile info
                const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
                    headers: {
                        'Authorization': `Bearer ${tokenData.access_token}`
                    }
                });

                if (!profileResponse.ok) {
                    throw new Error('Failed to fetch user profile');
                }

                const profileData = await profileResponse.json();

                // Store/update connected account
                const existingAccounts = await base44.entities.nx_connected_accounts.filter({ 
                    user_id: user.id, 
                    provider: "google" 
                });

                const accountData = {
                    user_id: user.id,
                    provider: "google",
                    email_address: profileData.email,
                    access_token: `encrypted_${tokenData.access_token}`, // In production, encrypt these
                    refresh_token: tokenData.refresh_token ? `encrypted_${tokenData.refresh_token}` : null,
                    token_expiry: new Date(Date.now() + (tokenData.expires_in * 1000)).toISOString(),
                    status: "Connected"
                };

                if (existingAccounts.length > 0) {
                    await base44.entities.nx_connected_accounts.update(existingAccounts[0].id, accountData);
                } else {
                    await base44.entities.nx_connected_accounts.create(accountData);
                }

                // Log the connection
                await base44.entities.nx_app_events.create({
                    user_id: user.id,
                    level: "info",
                    source: "GmailOAuth",
                    message: "Gmail account connected successfully",
                    context_json: JSON.stringify({ 
                        email: profileData.email,
                        mode: "oauth_callback"
                    })
                });

                // Redirect back to Labs page with success
                return Response.redirect(`${OAUTH_REDIRECT_URI.replace('/beta/google/callback', '/labs-beta')}?gmail_connected=true`, 302);

            } catch (error) {
                // Log the error
                await base44.entities.nx_app_events.create({
                    user_id: user.id,
                    level: "error",
                    source: "GmailOAuth",
                    message: "Gmail OAuth failed",
                    context_json: JSON.stringify({ error: error.message })
                });

                const baseUrl = OAUTH_REDIRECT_URI.replace('/beta/google/callback', '');
                return Response.redirect(`${baseUrl}/labs-beta?gmail_error=${encodeURIComponent(error.message)}`, 302);
            }
        }

        // Handle disconnect action
        if (action === 'disconnect') {
            try {
                const accounts = await base44.entities.nx_connected_accounts.filter({ 
                    user_id: user.id, 
                    provider: "google" 
                });

                if (accounts.length > 0) {
                    await base44.entities.nx_connected_accounts.update(accounts[0].id, {
                        status: "Revoked"
                    });
                }

                // Log the disconnection
                await base44.entities.nx_app_events.create({
                    user_id: user.id,
                    level: "info",
                    source: "GmailOAuth",
                    message: "Gmail account disconnected",
                    context_json: JSON.stringify({ 
                        account_id: accounts[0]?.id 
                    })
                });

                return Response.json({ success: true, message: "Gmail disconnected" });

            } catch (error) {
                return Response.json({ error: error.message }, { status: 500 });
            }
        }

        // Start OAuth flow
        // Create a signed JWT for the state parameter (CSRF protection)
        const statePayload = {
            userId: user.id,
            timestamp: Date.now(),
            nonce: crypto.randomUUID()
        };
        const stateToken = jwt.sign(statePayload, JWT_SECRET, { expiresIn: '10m' });

        const googleAuthParams = new URLSearchParams({
            client_id: GOOGLE_CLIENT_ID,
            redirect_uri: OAUTH_REDIRECT_URI,
            response_type: 'code',
            scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email',
            state: stateToken,
            access_type: 'offline',
            prompt: 'consent'
        });

        const googleAuthURL = `https://accounts.google.com/o/oauth2/v2/auth?${googleAuthParams.toString()}`;

        return Response.redirect(googleAuthURL, 302);

    } catch (error) {
        console.error('OAuth function error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});