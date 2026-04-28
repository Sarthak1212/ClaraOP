import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import * as jwt from 'npm:jsonwebtoken@9.0.2';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }
        
        const { userId, redirectUri } = await req.json();

        if (user.id !== userId) {
            return Response.json({ error: 'User ID mismatch' }, { status: 403 });
        }

        if (!redirectUri) {
            return Response.json({ error: 'redirectUri is required' }, { status: 400 });
        }

        const JWT_SECRET = Deno.env.get('JWT_SECRET');
        if (!JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured on the server.");
        }

        const statePayload = {
            userId: userId,
            redirectUri: redirectUri,
            // Add iat (issued at) and exp (expires) for security
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + (10 * 60) // 10 minutes
        };

        const stateToken = jwt.sign(statePayload, JWT_SECRET);

        return Response.json({ stateToken });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});