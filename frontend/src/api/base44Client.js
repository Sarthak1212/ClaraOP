// This file replaces the original Base44 SDK client.
// It re-exports everything from api-client so existing `import { base44 } from "@/api/base44Client"` still works.

import apiClient, * as allExports from './api-client';

export const base44 = apiClient;
export default apiClient;

// Re-export all named exports
export const {
  User, Campaign, Deliverable, Invoice, InvoiceTemplates,
  Brand, Payment, Creator, Contract, RightsLedger, ProofPacket,
  OrgProfiles, OrgSettings, nx_connected_accounts, nx_email_intake_queue,
  nx_parsed_campaign_drafts, nx_app_events, MarketplaceInterest,
  UploadFile, InvokeLLM, SendEmail,
  getOAuthConfig, signStateToken, processGoogleOAuth, nxGmail_fetchEmails,
  auth
} = allExports;
