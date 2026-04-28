Deno.serve((req) => {
    return new Response("Hello from startGmailOAuth - this means the function is running!", {
        status: 200,
        headers: { 'Content-Type': 'text/plain' }
    });
});