import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const timestamp = new Date().toISOString();
        const responseBody = `ok ${timestamp}`;

        // Log the health check event
        try {
            const base44 = createClientFromRequest(req);
            await base44.asServiceRole.entities.nx_app_events.create({
                source: "Health",
                level: "info",
                message: "ok"
            });
        } catch (logError) {
            console.error('Failed to log health check event:', logError);
            // Do not fail the health check if logging fails
        }

        return new Response(responseBody, {
            status: 200,
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
            },
        });
    } catch (error) {
        console.error('Health check route error:', error);
        return new Response('Internal Server Error', {
            status: 500,
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
            },
        });
    }
});