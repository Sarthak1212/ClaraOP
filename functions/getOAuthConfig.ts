import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');

        if (!GOOGLE_CLIENT_ID) {
            return Response.json({ error: 'OAuth configuration incomplete' }, { status: 500 });
        }

        // Use the configured OAUTH_REDIRECT_URI secret - must exactly match what's in Google Console
        const OAUTH_REDIRECT_URI = Deno.env.get('OAUTH_REDIRECT_URI');
        if (!OAUTH_REDIRECT_URI) {
            return Response.json({ error: 'OAUTH_REDIRECT_URI secret not configured' }, { status: 500 });
        }

        return Response.json({
            client_id: GOOGLE_CLIENT_ID,
            redirect_uri: OAUTH_REDIRECT_URI
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});