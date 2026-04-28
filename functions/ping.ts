import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const timestamp = new Date().toISOString();
        const responseBody = `pong ${timestamp}`;
        
        // Log the ping event
        try {
            const base44 = createClientFromRequest(req);
            await base44.asServiceRole.entities.nx_app_events.create({
                source: "Ping",
                level: "info",
                message: "pong"
            });
        } catch (logError) {
            console.error('Failed to log ping event:', logError);
            // Continue anyway - don't fail the ping because of logging issues
        }
        
        return new Response(responseBody, {
            status: 200,
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
            },
        });
    } catch (error) {
        console.error('Ping route error:', error);
        return new Response('Internal Server Error', {
            status: 500,
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
            },
        });
    }
});