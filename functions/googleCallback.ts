import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import * as jwt from 'npm:jsonwebtoken@9.0.2';

// Helper function to render an HTML error page
const renderError = (message, dashboardUrl) => {
    const html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>OAuth Error</title>
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background-color: #f8f9fa; color: #343a40; margin: 0; }
                .container { text-align: center; padding: 40px; border: 1px solid #dee2e6; border-radius: 12px; background-color: #ffffff; box-shadow: 0 4px 20px rgba(0,0,0,0.05); max-width: 500px; }
                h1 { color: #dc3545; margin-bottom: 16px; }
                p { font-size: 18px; line-height: 1.6; margin-bottom: 24px; }
                a { display: inline-block; padding: 12px 24px; background-color: #28a745; color: white; text-decoration: none; border-radius: 8px; font-weight: 500; transition: background-color 0.2s; }
                a:hover { background-color: #218838; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>Authentication Error</h1>
                <p>${message}</p>
                <a href="${dashboardUrl}">Back to ClaraOP</a>
            </div>
        </body>
        </html>
    `;
    return new Response(html, {
        status: 500,
        headers: { 'Content-Type': 'text/html' },
    });
};

Deno.serve(async (req) => {
    const appBaseUrl = new URL(req.url).origin;
    const dashboardUrl = new URL('/Dashboard', appBaseUrl).toString();

    // This function must handle GET requests for the OAuth callback
    if (req.method !== 'GET') {
        return renderError('Invalid request method. This endpoint only accepts GET.', dashboardUrl);
    }

    try {
        const url = new URL(req.url);
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        const errorParam = url.searchParams.get('error');

        // 1. Handle error param from Google
        if (errorParam) {
            return renderError(`Google returned an error: ${errorParam.replace(/_/g, ' ')}`, dashboardUrl);
        }

        if (!code || !state) {
            return renderError('Missing authorization code or state from Google.', dashboardUrl);
        }

        // 2. Verify state JWT
        const JWT_SECRET = Deno.env.get('JWT_SECRET');
        if (!JWT_SECRET) {
            return renderError('Server configuration error: JWT_SECRET is not set.', dashboardUrl);
        }

        let decodedState;
        try {
            decodedState = jwt.verify(state, JWT_SECRET);
            if (!decodedState.userId || !decodedState.redirectUri) {
                throw new Error("State is missing userId or redirectUri");
            }
        } catch (jwtError) {
            return renderError('Invalid or expired authentication session. Please try connecting again.', dashboardUrl);
        }

        // 3. Exchange code for tokens - use redirectUri from state (matches what frontend sent to Google)
        const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
        const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');
        const OAUTH_REDIRECT_URI = decodedState.redirectUri;

        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                client_id: GOOGLE_CLIENT_ID,
                client_secret: GOOGLE_CLIENT_SECRET,
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: OAUTH_REDIRECT_URI,
            })
        });

        if (!tokenResponse.ok) {
            const errorData = await tokenResponse.json();
            return renderError(`Failed to get token from Google: ${errorData.error_description || 'Unknown error'}`, dashboardUrl);
        }
        const tokenData = await tokenResponse.json();

        // 4. Fetch user info
        const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { 'Authorization': `Bearer ${tokenData.access_token}` }
        });

        if (!profileResponse.ok) {
            return renderError('Failed to fetch user profile from Google.', dashboardUrl);
        }
        const profileData = await profileResponse.json();

        // 5. Upsert nx_connected_accounts row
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

        // 6. Redirect to dashboard on success
        const successUrl = new URL('/Dashboard?gmail_connected=true', appBaseUrl);
        return Response.redirect(successUrl.toString(), 302);

    } catch (error) {
        // 7. Render error on any exception
        console.error('OAuth Callback Error:', error);
        return renderError(error.message || 'An unknown error occurred during callback processing.', dashboardUrl);
    }
});