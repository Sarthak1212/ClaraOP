Deno.serve((req) => {
    return new Response("SUCCESS: The test function at /functions/gmailAuthTest is running correctly!", {
        status: 200,
        headers: { 'Content-Type': 'text/plain' }
    });
});