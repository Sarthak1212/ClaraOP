import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get org profile
        const orgProfiles = await base44.entities.OrgProfiles.filter({ created_by: user.email });
        const orgProfile = orgProfiles[0];
        if (!orgProfile) {
            return Response.json({ error: 'No organization profile found' }, { status: 404 });
        }

        const orgSettings = await base44.entities.OrgSettings.filter({ org_id: orgProfile.id });
        const settings = orgSettings[0];

        if (!settings?.enable_gmail_backend) {
            return Response.json({ error: 'Gmail backend not enabled' }, { status: 403 });
        }

        if (settings.intake_mode === 'beta_only') {
            return Response.json({ error: 'Intake mode is beta_only' }, { status: 403 });
        }

        // Get connected Gmail account
        const accounts = await base44.entities.nx_connected_accounts.filter({
            user_id: user.id,
            provider: "google",
            status: "Connected"
        });

        if (accounts.length === 0) {
            return Response.json({ error: 'No connected Gmail account' }, { status: 404 });
        }

        let account = accounts[0];
        let accessToken = account.access_token;

        // Auto-refresh token if expired or expiring in next 5 minutes
        const tokenExpiry = new Date(account.token_expiry);
        const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);

        if (tokenExpiry <= fiveMinutesFromNow && account.refresh_token) {
            console.log('Access token expired or expiring soon, refreshing...');
            const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
            const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');

            const refreshResponse = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    client_id: GOOGLE_CLIENT_ID,
                    client_secret: GOOGLE_CLIENT_SECRET,
                    refresh_token: account.refresh_token,
                    grant_type: 'refresh_token'
                })
            });

            if (!refreshResponse.ok) {
                const err = await refreshResponse.json();
                console.error('Token refresh failed:', err);
                // Mark as error so user knows to reconnect
                await base44.entities.nx_connected_accounts.update(account.id, { status: "Error" });
                await base44.entities.OrgSettings.update(settings.id, {
                    gmail_status_banner: "Gmail access token expired. Please reconnect your account."
                });
                return Response.json({ error: 'Token refresh failed. Please reconnect Gmail.' }, { status: 401 });
            }

            const refreshData = await refreshResponse.json();
            accessToken = refreshData.access_token;
            const newExpiry = new Date(Date.now() + (refreshData.expires_in * 1000)).toISOString();

            // Persist refreshed token
            await base44.entities.nx_connected_accounts.update(account.id, {
                access_token: accessToken,
                token_expiry: newExpiry
            });

            console.log('Token refreshed successfully, new expiry:', newExpiry);
        } else if (tokenExpiry <= new Date() && !account.refresh_token) {
            // Expired and no refresh token — user must reconnect
            await base44.entities.nx_connected_accounts.update(account.id, { status: "Error" });
            await base44.entities.OrgSettings.update(settings.id, {
                gmail_status_banner: "Gmail access token expired. Please reconnect your account."
            });
            return Response.json({ error: 'Token expired and no refresh token available.' }, { status: 401 });
        }

        // Broad search — catch real-world campaign/partnership outreach emails
        const searchQuery = `newer_than:14d (subject:campaign OR subject:partnership OR subject:collaboration OR subject:influencer OR subject:sponsored OR subject:brand OR subject:opportunity OR subject:proposal OR subject:deliverables OR subject:contract)`;

        console.log('Gmail scan starting. Query:', searchQuery);

        const gmailResponse = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(searchQuery)}&maxResults=50`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Accept': 'application/json'
                }
            }
        );

        if (!gmailResponse.ok) {
            const errorBody = await gmailResponse.text();
            console.error('Gmail API error:', errorBody);

            // If 401, token is bad — mark for reconnect
            if (gmailResponse.status === 401) {
                await base44.entities.nx_connected_accounts.update(account.id, { status: "Error" });
                await base44.entities.OrgSettings.update(settings.id, {
                    gmail_status_banner: "Gmail authorisation failed. Please reconnect your account."
                });
            }

            throw new Error(`Gmail API error: ${gmailResponse.status} - ${errorBody}`);
        }

        const gmailData = await gmailResponse.json();
        const messages = gmailData.messages || [];

        console.log(`Found ${messages.length} matching messages`);

        let insertedCount = 0;

        for (const message of messages) {
            try {
                // Skip duplicates
                const existing = await base44.entities.nx_email_intake_queue.filter({
                    external_id: message.id
                });
                if (existing.length > 0) continue;

                // Fetch full message
                const messageResponse = await fetch(
                    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}`,
                    {
                        headers: {
                            'Authorization': `Bearer ${accessToken}`,
                            'Accept': 'application/json'
                        }
                    }
                );

                if (!messageResponse.ok) {
                    console.error(`Failed to fetch message ${message.id}`);
                    continue;
                }

                const messageData = await messageResponse.json();
                const headers = messageData.payload?.headers || [];

                const getHeader = (name) => {
                    const h = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
                    return h ? h.value : '';
                };

                const subject = getHeader('Subject');
                const fromRaw = getHeader('From');
                const fromEmail = fromRaw.match(/<(.+)>/) ? fromRaw.match(/<(.+)>/)[1] : fromRaw.trim();
                const toRaw = getHeader('To');
                const toEmail = toRaw.match(/<(.+)>/) ? toRaw.match(/<(.+)>/)[1] : toRaw.trim();
                const dateHeader = getHeader('Date');

                // Safe date parsing
                let receivedAt;
                try {
                    const d = new Date(dateHeader);
                    receivedAt = isNaN(d.getTime())
                        ? new Date(parseInt(messageData.internalDate)).toISOString()
                        : d.toISOString();
                } catch (e) {
                    receivedAt = new Date(parseInt(messageData.internalDate)).toISOString();
                }

                // Extract full plain text body from the email
                const extractBody = (payload) => {
                    if (!payload) return '';
                    if (payload.body?.data) {
                        return atob(payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
                    }
                    if (payload.parts) {
                        for (const part of payload.parts) {
                            if (part.mimeType === 'text/plain' && part.body?.data) {
                                return atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
                            }
                        }
                        // fallback: try html part
                        for (const part of payload.parts) {
                            if (part.mimeType === 'text/html' && part.body?.data) {
                                const html = atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
                                return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                            }
                        }
                    }
                    return '';
                };

                const fullBody = extractBody(messageData.payload);

                await base44.entities.nx_email_intake_queue.create({
                    user_id: user.id,
                    source: "gmail",
                    external_id: message.id,
                    gmail_message_id: message.id,
                    gmail_thread_id: message.threadId,
                    subject: subject,
                    from_email: fromEmail,
                    to_email: toEmail,
                    snippet: messageData.snippet || '',
                    raw_payload_json: JSON.stringify({
                        headers: headers,
                        snippet: messageData.snippet,
                        body: fullBody,
                        internalDate: messageData.internalDate
                    }),
                    received_at: receivedAt,
                    status: "Queued"
                });

                insertedCount++;

            } catch (messageError) {
                console.error(`Error processing message ${message.id}:`, messageError);
                continue;
            }
        }

        // Update last scan time
        await base44.entities.OrgSettings.update(settings.id, {
            gmail_last_scan_at: new Date().toISOString(),
            gmail_status_banner: insertedCount > 0
                ? `Found ${insertedCount} new campaign email(s)`
                : "Gmail scan completed – no new campaign request emails found"
        });

        // Log event
        await base44.entities.nx_app_events.create({
            user_id: user.id,
            level: "info",
            source: "GmailScanner",
            message: `Gmail scan completed: ${insertedCount} new emails found`,
            context_json: JSON.stringify({
                org_id: orgProfile.id,
                mode: settings.intake_mode,
                emails_found: insertedCount,
                total_messages_checked: messages.length
            })
        });

        return Response.json({
            success: true,
            emails_found: insertedCount,
            total_processed: messages.length,
            last_scan_at: new Date().toISOString()
        });

    } catch (error) {
        console.error('Gmail fetch error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});