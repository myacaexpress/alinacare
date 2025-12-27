import { google } from 'googleapis';
import { db } from '../db';
import { oauthTokens } from '@shared/schema';
import { eq } from 'drizzle-orm';

const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];

function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET1;

  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth credentials not configured');
  }

  // Use env var or default to production domain
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'https://alina-care-assistant.replit.app/api/auth/google/callback';
  console.log('OAuth redirect URI:', redirectUri);

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function getAuthUrl(): string {
  const oauth2Client = getOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });
}

export async function handleAuthCallback(code: string): Promise<void> {
  const oauth2Client = getOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);

  await db
    .insert(oauthTokens)
    .values({
      id: 1,
      accessToken: tokens.access_token || null,
      refreshToken: tokens.refresh_token || null,
      expiryDate: tokens.expiry_date ? Math.floor(tokens.expiry_date) : null,
    })
    .onConflictDoUpdate({
      target: oauthTokens.id,
      set: {
        accessToken: tokens.access_token || null,
        refreshToken: tokens.refresh_token || null,
        expiryDate: tokens.expiry_date ? Math.floor(tokens.expiry_date) : null,
        updatedAt: new Date(),
      },
    });
}

async function getStoredTokens() {
  const [stored] = await db.select().from(oauthTokens).where(eq(oauthTokens.id, 1));
  return stored;
}

async function refreshAccessToken(refreshToken: string): Promise<string> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const { credentials } = await oauth2Client.refreshAccessToken();

  await db
    .update(oauthTokens)
    .set({
      accessToken: credentials.access_token || null,
      expiryDate: credentials.expiry_date ? Math.floor(credentials.expiry_date) : null,
      updatedAt: new Date(),
    })
    .where(eq(oauthTokens.id, 1));

  return credentials.access_token!;
}

async function getValidAccessToken(): Promise<string> {
  const stored = await getStoredTokens();

  if (!stored || !stored.refreshToken) {
    throw new Error('Gmail not connected - please authorize');
  }

  const now = Date.now();
  const expiryDate = stored.expiryDate ? stored.expiryDate * 1000 : 0;

  if (stored.accessToken && expiryDate > now + 60000) {
    return stored.accessToken;
  }

  return refreshAccessToken(stored.refreshToken);
}

async function getGmailClient() {
  const accessToken = await getValidAccessToken();
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ access_token: accessToken });
  return google.gmail({ version: 'v1', auth: oauth2Client });
}

export async function isGmailConnected(): Promise<boolean> {
  try {
    const stored = await getStoredTokens();
    if (!stored || !stored.refreshToken) {
      return false;
    }
    const gmail = await getGmailClient();
    await gmail.users.getProfile({ userId: 'me' });
    return true;
  } catch (error) {
    console.error('Gmail connection check failed:', error);
    return false;
  }
}

export interface GmailMessage {
  id: string;
  threadId: string;
  fromEmail: string | null;
  fromName: string | null;
  toEmail: string | null;
  subject: string | null;
  body: string | null;
  snippet: string | null;
  date: string | null;
}

function decodeBase64Url(data: string): string {
  const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(base64, 'base64').toString('utf-8');
}

function extractBody(payload: any): string | null {
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
    }
    for (const part of payload.parts) {
      if (part.mimeType === 'text/html' && part.body?.data) {
        const html = decodeBase64Url(part.body.data);
        return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      }
    }
    for (const part of payload.parts) {
      if (part.parts) {
        const nestedBody = extractBody(part);
        if (nestedBody) return nestedBody;
      }
    }
  }

  return null;
}

function parseEmailAddress(header: string | null): { email: string | null; name: string | null } {
  if (!header) return { email: null, name: null };

  const match = header.match(/^(.+?)\s*<(.+?)>$/);
  if (match) {
    return { name: match[1].replace(/"/g, '').trim(), email: match[2].trim() };
  }

  if (header.includes('@')) {
    return { email: header.trim(), name: null };
  }

  return { email: null, name: header.trim() };
}

export async function fetchRecentEmails(maxResults: number = 20): Promise<GmailMessage[]> {
  const gmail = await getGmailClient();

  const listResponse = await gmail.users.messages.list({
    userId: 'me',
    maxResults,
    labelIds: ['INBOX'],
  });

  const messages = listResponse.data.messages || [];
  const emails: GmailMessage[] = [];

  for (const msg of messages) {
    try {
      const fullMessage = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id!,
        format: 'full',
      });

      const headers = fullMessage.data.payload?.headers || [];
      const getHeader = (name: string) => headers.find(h => h.name?.toLowerCase() === name.toLowerCase())?.value || null;

      const fromHeader = getHeader('From');
      const { email: fromEmail, name: fromName } = parseEmailAddress(fromHeader);

      emails.push({
        id: msg.id!,
        threadId: fullMessage.data.threadId || msg.id!,
        fromEmail,
        fromName,
        toEmail: getHeader('To'),
        subject: getHeader('Subject'),
        body: extractBody(fullMessage.data.payload),
        snippet: fullMessage.data.snippet || null,
        date: getHeader('Date'),
      });
    } catch (error) {
      console.error(`Error fetching message ${msg.id}:`, error);
    }
  }

  return emails;
}

export async function fetchNewEmailsSince(afterTimestamp: Date, maxResults: number = 50): Promise<GmailMessage[]> {
  const gmail = await getGmailClient();

  const afterSeconds = Math.floor(afterTimestamp.getTime() / 1000);
  const query = `after:${afterSeconds}`;

  const listResponse = await gmail.users.messages.list({
    userId: 'me',
    maxResults,
    labelIds: ['INBOX'],
    q: query,
  });

  const messages = listResponse.data.messages || [];
  const emails: GmailMessage[] = [];

  for (const msg of messages) {
    try {
      const fullMessage = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id!,
        format: 'full',
      });

      const headers = fullMessage.data.payload?.headers || [];
      const getHeader = (name: string) => headers.find(h => h.name?.toLowerCase() === name.toLowerCase())?.value || null;

      const fromHeader = getHeader('From');
      const { email: fromEmail, name: fromName } = parseEmailAddress(fromHeader);

      emails.push({
        id: msg.id!,
        threadId: fullMessage.data.threadId || msg.id!,
        fromEmail,
        fromName,
        toEmail: getHeader('To'),
        subject: getHeader('Subject'),
        body: extractBody(fullMessage.data.payload),
        snippet: fullMessage.data.snippet || null,
        date: getHeader('Date'),
      });
    } catch (error) {
      console.error(`Error fetching message ${msg.id}:`, error);
    }
  }

  return emails;
}
