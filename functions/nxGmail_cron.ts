import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// This function is called by the scheduler to scan Gmail for all users with Gmail backend enabled.
// It fetches tokens directly from the database and calls the Gmail API per-user.
Deno.serve(async (req) => {
    const base44 = createClientFromRequest(req);

    try {
        const GOOGLE_CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID');
        const GOOGLE_CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET');

        // Get all orgs with Gmail backend enabled and not beta_only
        const enabledOrgs = await base44.asServiceRole.entities.OrgSettings.filter({
            enable_gmail_backend: true
        });

        let processedCount = 0;
        const results = [];

        for (const orgSetting of enabledOrgs) {
            try {
                if (orgSetting.intake_mode === 'beta_only') continue;

                // Throttle: skip if scanned in the last 10 minutes
                if (orgSetting.gmail_last_scan_at) {
                    const lastScan = new Date(orgSetting.gmail_last_scan_at);
                    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
                    if (lastScan > tenMinutesAgo) continue;
                }

                // Get the org profile to find the owning user
                const orgProfiles = await base44.asServiceRole.entities.OrgProfiles.filter({ id: orgSetting.org_id });
                if (orgProfiles.length === 0) continue;

                const orgProfile = orgProfiles[0];

                // Get the owner user
                const users = await base44.asServiceRole.entities.User.filter({ email: orgProfile.created_by });
                if (users.length === 0) continue;

                const user = users[0];

                // Get connected Gmail account for this user
                const accounts = await base44.asServiceRole.entities.nx_connected_accounts.filter({
                    user_id: user.id,
                    provider: "google",
                    status: "Connected"
                });

                if (accounts.length === 0) continue;

                let account = accounts[0];
                let accessToken = account.access_token;

                // Auto-refresh if token expiring within 5 minutes
                const tokenExpiry = new Date(account.token_expiry);
                const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);

                if (tokenExpiry <= fiveMinutesFromNow) {
                    if (!account.refresh_token) {
                        await base44.asServiceRole.entities.nx_connected_accounts.update(account.id, { status: "Error" });
                        await base44.asServiceRole.entities.OrgSettings.update(orgSetting.id, {
                            gmail_status_banner: "Gmail access token expired. Please reconnect your account."
                        });
                        results.push({ org_id: orgSetting.org_id, success: false, error: 'Token expired, no refresh token' });
                        continue;
                    }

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
                        await base44.asServiceRole.entities.nx_connected_accounts.update(account.id, { status: "Error" });
                        await base44.asServiceRole.entities.OrgSettings.update(orgSetting.id, {
                            gmail_status_banner: "Gmail token refresh failed. Please reconnect your account."
                        });
                        results.push({ org_id: orgSetting.org_id, success: false, error: 'Token refresh failed' });
                        continue;
                    }

                    const refreshData = await refreshResponse.json();
                    accessToken = refreshData.access_token;
                    const newExpiry = new Date(Date.now() + (refreshData.expires_in * 1000)).toISOString();

                    await base44.asServiceRole.entities.nx_connected_accounts.update(account.id, {
                        access_token: accessToken,
                        token_expiry: newExpiry
                    });

                    console.log(`Token refreshed for user ${user.email}`);
                }

                // Scan Gmail for "campaign request" emails
                const searchQuery = `newer_than:14d subject:"campaign request"`;
                const gmailResponse = await fetch(
                    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(searchQuery)}&maxResults=50`,
                    { headers: { 'Authorization': `Bearer ${accessToken}`, 'Accept': 'application/json' } }
                );

                if (!gmailResponse.ok) {
                    if (gmailResponse.status === 401) {
                        await base44.asServiceRole.entities.nx_connected_accounts.update(account.id, { status: "Error" });
                        await base44.asServiceRole.entities.OrgSettings.update(orgSetting.id, {
                            gmail_status_banner: "Gmail authorisation failed. Please reconnect your account."
                        });
                    }
                    results.push({ org_id: orgSetting.org_id, success: false, error: `Gmail API ${gmailResponse.status}` });
                    continue;
                }

                const gmailData = await gmailResponse.json();
                const messages = gmailData.messages || [];

                let insertedCount = 0;

                for (const message of messages) {
                    try {
                        const existing = await base44.asServiceRole.entities.nx_email_intake_queue.filter({ external_id: message.id });
                        if (existing.length > 0) continue;

                        const msgResponse = await fetch(
                            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}`,
                            { headers: { 'Authorization': `Bearer ${accessToken}`, 'Accept': 'application/json' } }
                        );

                        if (!msgResponse.ok) continue;

                        const msgData = await msgResponse.json();
                        const headers = msgData.payload?.headers || [];

                        const getHeader = (name) => {
                            const h = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
                            return h ? h.value : '';
                        };

                        const fromRaw = getHeader('From');
                        const fromEmail = fromRaw.match(/<(.+)>/) ? fromRaw.match(/<(.+)>/)[1] : fromRaw.trim();
                        const toRaw = getHeader('To');
                        const toEmail = toRaw.match(/<(.+)>/) ? toRaw.match(/<(.+)>/)[1] : toRaw.trim();
                        const dateHeader = getHeader('Date');

                        let receivedAt;
                        try {
                            const d = new Date(dateHeader);
                            receivedAt = isNaN(d.getTime())
                                ? new Date(parseInt(msgData.internalDate)).toISOString()
                                : d.toISOString();
                        } catch (e) {
                            receivedAt = new Date(parseInt(msgData.internalDate)).toISOString();
                        }

                        await base44.asServiceRole.entities.nx_email_intake_queue.create({
                            user_id: user.id,
                            source: "gmail",
                            external_id: message.id,
                            gmail_message_id: message.id,
                            gmail_thread_id: message.threadId,
                            subject: getHeader('Subject'),
                            from_email: fromEmail,
                            to_email: toEmail,
                            snippet: msgData.snippet || '',
                            raw_payload_json: JSON.stringify({
                                headers: headers,
                                snippet: msgData.snippet,
                                internalDate: msgData.internalDate
                            }),
                            received_at: receivedAt,
                            status: "Queued"
                        });

                        insertedCount++;

                    } catch (msgError) {
                        console.error(`Error processing message ${message.id}:`, msgError);
                    }
                }

                // Update scan time
                await base44.asServiceRole.entities.OrgSettings.update(orgSetting.id, {
                    gmail_last_scan_at: new Date().toISOString(),
                    gmail_status_banner: insertedCount > 0
                        ? `Found ${insertedCount} new campaign email(s)`
                        : "Gmail scan completed – no new campaign request emails found"
                });

                // Log event
                await base44.asServiceRole.entities.nx_app_events.create({
                    user_id: user.id,
                    level: "info",
                    source: "GmailScanner",
                    message: `Cron Gmail scan: ${insertedCount} new emails for ${user.email}`,
                    context_json: JSON.stringify({ org_id: orgSetting.org_id, emails_found: insertedCount })
                });

                results.push({ org_id: orgSetting.org_id, success: true, emails_found: insertedCount });
                processedCount++;

            } catch (orgError) {
                console.error(`Error processing org ${orgSetting.org_id}:`, orgError);
                results.push({ org_id: orgSetting.org_id, success: false, error: orgError.message });
            }
        }

        await base44.asServiceRole.entities.nx_app_events.create({
            level: "info",
            source: "GmailScanner",
            message: `Cron job completed: ${processedCount}/${enabledOrgs.length} orgs processed`,
            context_json: JSON.stringify({ enabled_orgs: enabledOrgs.length, processed: processedCount, results })
        });

        return Response.json({
            success: true,
            enabled_orgs: enabledOrgs.length,
            processed_orgs: processedCount,
            results
        });

    } catch (error) {
        console.error('Cron job failed:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});