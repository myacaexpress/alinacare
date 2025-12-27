import { GoogleGenAI } from "@google/genai";
import type { Email, Person } from "@shared/schema";

const client = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: { baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL },
});

export interface EmailAnalysis {
  isRelevant: boolean;
  urgency: "high" | "medium" | "low" | "none";
  summary: string;
  actionRequired: boolean;
  suggestedResponse?: string;
  relatedPersonId?: number;
  category: string;
}

function buildCareContext(people: Person[], instructions: { rule: string; isActive: boolean }[]): string {
  const activeInstructions = instructions.filter(i => i.isActive).map(i => i.rule);

  const careTeam = people.map(p => {
    const parts = [p.name];
    if (p.role) parts.push(`(${p.role})`);
    if (p.organization) parts.push(`at ${p.organization}`);
    if (p.email) parts.push(`- ${p.email}`);
    return parts.join(' ');
  }).join('\n');

  return `
You are an AI assistant helping Patty coordinate care for her special needs child Alina.

CARE TEAM:
${careTeam || 'No care team members defined yet.'}

SPECIAL INSTRUCTIONS:
${activeInstructions.length > 0 ? activeInstructions.map(r => `- ${r}`).join('\n') : 'No special instructions defined.'}

YOUR ROLE:
- Analyze incoming emails related to Alina's care
- Identify urgent matters that require Patty's immediate attention
- Summarize key information clearly and concisely
- Flag scheduling conflicts, health concerns, behavior reports, or requests requiring parent response
- Recognize care team members and their communications
`.trim();
}

export async function analyzeEmail(
  email: Email,
  people: Person[],
  instructions: { rule: string; isActive: boolean }[]
): Promise<EmailAnalysis> {
  const context = buildCareContext(people, instructions);

  const emailContent = `
FROM: ${email.fromName || 'Unknown'} <${email.fromEmail || 'unknown'}>
SUBJECT: ${email.subject || '(no subject)'}
DATE: ${email.date || 'unknown'}

BODY:
${email.body || email.snippet || '(no content)'}
`.trim();

  const prompt = `
${context}

Analyze this email and determine:
1. Is this email relevant to Alina's care? (consider: care team communications, school updates, therapy sessions, medical appointments, behavior reports)
2. What is the urgency level?
   - high: Requires immediate attention (health emergency, urgent schedule change, behavioral crisis)
   - medium: Should address within 24 hours (appointment confirmations, routine updates needing response)
   - low: Informational, can address when convenient
   - none: Not relevant to Alina's care
3. Provide a brief summary (2-3 sentences max)
4. Does this require a response or action from Patty?
5. If a response is needed, what should Patty consider saying or doing?

EMAIL TO ANALYZE:
${emailContent}

Respond in valid JSON format with these exact fields:
{
  "isRelevant": boolean,
  "urgency": "high" | "medium" | "low" | "none",
  "summary": "brief summary",
  "actionRequired": boolean,
  "suggestedResponse": "optional response suggestion" | null,
  "category": "one of: therapy, school, medical, scheduling, behavior, administrative, other"
}

Return ONLY the JSON object, no other text.
`;

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const text = response.text?.trim() || "";

    // Extract JSON from response (handle potential markdown code blocks)
    let jsonStr = text;
    if (text.includes("```")) {
      const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (match) {
        jsonStr = match[1].trim();
      }
    }

    const analysis = JSON.parse(jsonStr) as EmailAnalysis;

    // Try to match sender to care team
    if (email.fromEmail) {
      const matchedPerson = people.find(p =>
        p.email?.toLowerCase() === email.fromEmail?.toLowerCase()
      );
      if (matchedPerson) {
        analysis.relatedPersonId = matchedPerson.id;
      }
    }

    return analysis;
  } catch (error) {
    console.error("Error analyzing email:", error);
    // Return a default analysis on error
    return {
      isRelevant: false,
      urgency: "none",
      summary: "Unable to analyze email content.",
      actionRequired: false,
      category: "other",
    };
  }
}

export async function generateSmsAlert(
  email: Email,
  analysis: EmailAnalysis,
  relatedPerson?: Person
): Promise<string> {
  const senderInfo = relatedPerson
    ? `${relatedPerson.name} (${relatedPerson.role || 'Care Team'})`
    : email.fromName || email.fromEmail || 'Unknown sender';

  const prompt = `
Create a brief SMS alert (max 280 characters) for Patty about this email.

FROM: ${senderInfo}
SUBJECT: ${email.subject || '(no subject)'}
URGENCY: ${analysis.urgency}
SUMMARY: ${analysis.summary}
ACTION NEEDED: ${analysis.actionRequired ? 'Yes' : 'No'}

Write a friendly but concise SMS that:
1. Clearly states who the email is from
2. Summarizes the key point
3. If action is needed, mention it
4. Keeps an appropriate tone for the urgency level

Return ONLY the SMS text, no quotes or formatting.
`;

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    let text = response.text?.trim() || "";

    // Remove any quotes if present
    if ((text.startsWith('"') && text.endsWith('"')) ||
        (text.startsWith("'") && text.endsWith("'"))) {
      text = text.slice(1, -1);
    }

    // Ensure it's not too long
    if (text.length > 300) {
      text = text.substring(0, 297) + "...";
    }

    return text;
  } catch (error) {
    console.error("Error generating SMS:", error);
    // Fallback message
    return `New email from ${senderInfo}: ${analysis.summary.substring(0, 100)}`;
  }
}

export async function answerQuestion(
  question: string,
  recentEmails: Email[],
  people: Person[],
  instructions: { rule: string; isActive: boolean }[]
): Promise<string> {
  const context = buildCareContext(people, instructions);

  const emailContext = recentEmails.slice(0, 20).map(e => `
---
FROM: ${e.fromName || e.fromEmail || 'Unknown'}
SUBJECT: ${e.subject || '(no subject)'}
DATE: ${e.date || 'unknown'}
SUMMARY: ${e.snippet || '(no preview)'}
`).join('\n');

  const prompt = `
${context}

RECENT EMAIL CONTEXT (last 20 emails):
${emailContext || 'No recent emails available.'}

Patty is asking you a question via text message. Answer helpfully and concisely (max 300 characters for SMS).

QUESTION: ${question}

Provide a direct, helpful answer based on the context available. If you don't have enough information, say so clearly.
Return ONLY the response text.
`;

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    let text = response.text?.trim() || "I couldn't process your question. Please try again.";

    // Ensure it fits in SMS
    if (text.length > 320) {
      text = text.substring(0, 317) + "...";
    }

    return text;
  } catch (error) {
    console.error("Error answering question:", error);
    return "Sorry, I encountered an error processing your question. Please try again.";
  }
}
