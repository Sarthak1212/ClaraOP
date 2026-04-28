import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import * as jwt from 'npm:jsonwebtoken@9.0.2';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        const { code, state } = await req.json();

        if (!code || !state) {
            return Response.json({ error: 'Missing code or state' }, { status: 400 });
        }

        // Verify state JWT
        const JWT_SECRET = Deno.env.get('JWT_SECRET');
        if (!JWT_SECRET) {
            return Response.json({ error: 'Server configuration error' }, { status: 500 });
        }

        let decodedState;
        try {
            decodedState = jwt.verify(state, JWT_SECRET);
            if (!decodedState.userId || !decodedState.redirectUri) {
                throw new Error("Invalid state token");
            }
        } catch (jwtError) {
            return Response.json({ error: 'Invalid or expired session. Please try connecting again.' }, { status: 401 });
        }

        const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
        const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');
        const OAUTH_REDIRECT_URI = decodedState.redirectUri;

        console.log('Exchanging code with redirect_uri:', OAUTH_REDIRECT_URI);

        // Exchange authorisation code for tokens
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
            console.error('Token exchange failed:', errorData);
            return Response.json({
                error: `Token exchange failed: ${errorData.error_description || errorData.error || 'Unknown error'}`
            }, { status: 400 });
        }

        const tokenData = await tokenResponse.json();

        // Fetch Google user profile
        const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { 'Authorization': `Bearer ${tokenData.access_token}` }
        });

        if (!profileResponse.ok) {
            return Response.json({ error: 'Failed to fetch user profile from Google' }, { status: 400 });
        }

        const profileData = await profileResponse.json();

        const tokenExpiry = new Date(Date.now() + (tokenData.expires_in * 1000)).toISOString();

        const accountData = {
            user_id: decodedState.userId,
            provider: "google",
            email_address: profileData.email,
            access_token: tokenData.access_token,
            refresh_token: tokenData.refresh_token || null,
            token_expiry: tokenExpiry,
            status: "Connected"
        };

        // Upsert - update existing or create new
        const existing = await base44.asServiceRole.entities.nx_connected_accounts.filter({
            user_id: decodedState.userId,
            provider: "google"
        });

        if (existing.length > 0) {
            await base44.asServiceRole.entities.nx_connected_accounts.update(existing[0].id, accountData);
        } else {
            await base44.asServiceRole.entities.nx_connected_accounts.create(accountData);
        }

        console.log(`Gmail connected for user ${decodedState.userId}: ${profileData.email}`);

        return Response.json({
            success: true,
            email: profileData.email
        });

    } catch (error) {
        console.error('OAuth processing error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});