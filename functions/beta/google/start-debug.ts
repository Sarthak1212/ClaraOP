import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const currentUrl = new URL(req.url);
        const origin = currentUrl.origin;
        
        // Read environment variables
        const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
        const OAUTH_REDIRECT_URI = Deno.env.get('OAUTH_REDIRECT_URI');
        
        // Compute redirect URI
        let computedRedirectUri;
        if (origin.endsWith('.base44.app')) {
            computedRedirectUri = `${origin}/beta/google/callback`;
        } else {
            computedRedirectUri = 'https://claraop.com/beta/google/callback';
        }
        
        // Generate a random state for testing
        const cryptoRandomString = crypto.randomUUID();
        
        let googleUrl = '';
        let canProceed = true;
        let errorMessage = '';
        
        if (!GOOGLE_CLIENT_ID) {
            canProceed = false;
            errorMessage = 'GOOGLE_CLIENT_ID environment variable is missing';
        } else {
            // Build the Google OAuth URL
            const params = new URLSearchParams({
                client_id: GOOGLE_CLIENT_ID,
                redirect_uri: computedRedirectUri,
                response_type: 'code',
                scope: 'https://www.googleapis.com/auth/gmail.readonly openid email profile',
                access_type: 'offline',
                prompt: 'consent',
                state: cryptoRandomString
            });
            
            googleUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
        }
        
        // Log the debug access
        try {
            const user = await base44.auth.me();
            await base44.entities.nx_app_events.create({
                user_id: user?.id,
                source: "GmailOAuth",
                level: "info",
                message: "start-debug opened",
                context_json: JSON.stringify({
                    origin,
                    redirect_uri: computedRedirectUri,
                    has_client_id: !!GOOGLE_CLIENT_ID
                })
            });
        } catch (logError) {
            console.error('Failed to log debug access:', logError);
        }
        
        // Render HTML page
        const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gmail OAuth Debug</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
            max-width: 800px;
            margin: 2rem auto;
            padding: 2rem;
            background: #f8fafc;
            color: #334155;
        }
        .container {
            background: white;
            padding: 2rem;
            border-radius: 12px;
            box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
        }
        .header {
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 1rem;
            margin-bottom: 2rem;
        }
        .status-item {
            display: flex;
            align-items: center;
            padding: 0.75rem;
            margin: 0.5rem 0;
            border-radius: 8px;
            font-family: 'SF Mono', Monaco, monospace;
            font-size: 14px;
        }
        .status-ok {
            background: #dcfce7;
            color: #166534;
        }
        .status-error {
            background: #fee2e2;
            color: #991b1b;
        }
        .status-info {
            background: #dbeafe;
            color: #1e40af;
        }
        .icon {
            margin-right: 0.5rem;
            font-weight: bold;
        }
        .google-link {
            display: inline-block;
            background: #4285f4;
            color: white;
            padding: 1rem 2rem;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            margin: 1rem 0;
            transition: background 0.2s;
        }
        .google-link:hover {
            background: #3367d6;
        }
        .google-link:disabled {
            background: #9ca3af;
            cursor: not-allowed;
        }
        .error-message {
            background: #fef2f2;
            border: 1px solid #fecaca;
            color: #991b1b;
            padding: 1rem;
            border-radius: 8px;
            margin: 1rem 0;
        }
        .url-display {
            background: #f1f5f9;
            padding: 1rem;
            border-radius: 8px;
            font-family: 'SF Mono', Monaco, monospace;
            font-size: 12px;
            word-break: break-all;
            border: 1px solid #e2e8f0;
            margin: 1rem 0;
        }
        .back-link {
            color: #6366f1;
            text-decoration: none;
            font-weight: 500;
        }
        .back-link:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Gmail OAuth Debug</h1>
            <p>Diagnostic tool for Gmail connection issues</p>
        </div>
        
        <h2>Environment Status</h2>
        <div class="status-item ${GOOGLE_CLIENT_ID ? 'status-ok' : 'status-error'}">
            <span class="icon">${GOOGLE_CLIENT_ID ? '✓' : '✖'}</span>
            GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID ? 'Present' : 'Missing'}
        </div>
        
        <h2>Configuration</h2>
        <div class="status-item status-info">
            <span class="icon">ℹ</span>
            Current Origin: ${origin}
        </div>
        <div class="status-item status-info">
            <span class="icon">ℹ</span>
            Computed Redirect URI: ${computedRedirectUri}
        </div>
        
        ${!canProceed ? `
        <div class="error-message">
            <strong>⚠️ Cannot proceed:</strong> ${errorMessage}
        </div>
        ` : `
        <h2>OAuth URL</h2>
        <div class="url-display">${googleUrl}</div>
        
        <h2>Test Connection</h2>
        <p>Click the button below to test the OAuth flow manually:</p>
        <a href="${googleUrl}" class="google-link">Continue to Google</a>
        <p><small>This will take you to Google's consent screen. After approval, you'll be redirected back to the callback URL.</small></p>
        `}
        
        <div style="margin-top: 2rem; padding-top: 2rem; border-top: 1px solid #e2e8f0;">
            <a href="/LabsBeta" class="back-link">← Back to Labs</a>
        </div>
    </div>
</body>
</html>`;
        
        return new Response(html, {
            headers: { 'Content-Type': 'text/html' }
        });
        
    } catch (error) {
        console.error('Debug route error:', error);
        
        const errorHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>Debug Error</title>
    <style>body { font-family: system-ui; padding: 2rem; background: #fef2f2; color: #991b1b; }</style>
</head>
<body>
    <h1>Debug Route Error</h1>
    <p>An error occurred while loading the debug page:</p>
    <pre>${error.message}</pre>
    <a href="/LabsBeta">← Back to Labs</a>
</body>
</html>`;
        
        return new Response(errorHtml, {
            status: 500,
            headers: { 'Content-Type': 'text/html' }
        });
    }
});