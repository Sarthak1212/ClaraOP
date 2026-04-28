Deno.serve((req) => {
    try {
        const timestamp = new Date().toISOString();
        const responseBody = `pong ${timestamp}`;
        
        return new Response(responseBody, {
            status: 200,
            headers: {
                'Content-Type': 'text/plain',
            },
        });
    } catch (error) {
        console.error('Ping route error:', error);
        return new Response('Internal Server Error', {
            status: 500,
            headers: {
                'Content-Type': 'text/plain',
            },
        });
    }
});