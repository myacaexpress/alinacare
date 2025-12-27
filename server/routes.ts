import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertPersonSchema, insertContextSchema, insertInstructionSchema, insertIssueSchema } from "@shared/schema";
import { sendSmsToPatty, isTwilioConfigured, getPattyPhoneNumber } from "./services/sms";
import { isGmailConnected, fetchRecentEmails, getAuthUrl, handleAuthCallback } from "./services/gmail";
import { analyzeEmail, generateSmsAlert, answerQuestion } from "./services/ai";

const updatePersonSchema = insertPersonSchema.partial().omit({ createdVia: true });
const updateInstructionSchema = insertInstructionSchema.partial().omit({ createdVia: true });
const updateIssueSchema = insertIssueSchema.partial();

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Dashboard stats
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const [emailCount, peopleCount, openIssuesCount, smsCount, recentEmails, recentIssues] = await Promise.all([
        storage.getEmailCount(),
        storage.getPeopleCount(),
        storage.getOpenIssues().then(issues => issues.length),
        storage.getSmsCount(),
        storage.getAllEmails().then(emails => emails.slice(0, 5)),
        storage.getOpenIssues().then(issues => issues.slice(0, 5)),
      ]);

      res.json({
        emailCount,
        peopleCount,
        openIssuesCount,
        smsCount,
        recentEmails,
        recentIssues,
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ error: "Failed to fetch dashboard stats" });
    }
  });

  // System status
  app.get("/api/status", async (req, res) => {
    try {
      const [emailCount, peopleCount, gmailConnected] = await Promise.all([
        storage.getEmailCount(),
        storage.getPeopleCount(),
        isGmailConnected().catch(() => false),
      ]);

      res.json({
        gmailConnected,
        twilioConnected: isTwilioConfigured(),
        emailCount,
        peopleCount,
      });
    } catch (error) {
      console.error("Error fetching status:", error);
      res.status(500).json({ error: "Failed to fetch status" });
    }
  });

  // Emails
  app.get("/api/emails", async (req, res) => {
    try {
      const emails = await storage.getAllEmails();
      res.json(emails);
    } catch (error) {
      console.error("Error fetching emails:", error);
      res.status(500).json({ error: "Failed to fetch emails" });
    }
  });

  app.get("/api/emails/:id", async (req, res) => {
    try {
      const email = await storage.getEmail(req.params.id);
      if (!email) {
        return res.status(404).json({ error: "Email not found" });
      }
      res.json(email);
    } catch (error) {
      console.error("Error fetching email:", error);
      res.status(500).json({ error: "Failed to fetch email" });
    }
  });

  // People
  app.get("/api/people", async (req, res) => {
    try {
      const people = await storage.getAllPeople();
      res.json(people);
    } catch (error) {
      console.error("Error fetching people:", error);
      res.status(500).json({ error: "Failed to fetch people" });
    }
  });

  app.post("/api/people", async (req, res) => {
    try {
      const parsed = insertPersonSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid person data", details: parsed.error.issues });
      }
      const person = await storage.createPerson(parsed.data);
      res.status(201).json(person);
    } catch (error) {
      console.error("Error creating person:", error);
      res.status(500).json({ error: "Failed to create person" });
    }
  });

  app.patch("/api/people/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid ID" });
      }
      const parsed = updatePersonSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid update data", details: parsed.error.issues });
      }
      const person = await storage.updatePerson(id, parsed.data);
      if (!person) {
        return res.status(404).json({ error: "Person not found" });
      }
      res.json(person);
    } catch (error) {
      console.error("Error updating person:", error);
      res.status(500).json({ error: "Failed to update person" });
    }
  });

  app.delete("/api/people/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid ID" });
      }
      await storage.deletePerson(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting person:", error);
      res.status(500).json({ error: "Failed to delete person" });
    }
  });

  // Context
  app.get("/api/context", async (req, res) => {
    try {
      const contextItems = await storage.getAllContext();
      res.json(contextItems);
    } catch (error) {
      console.error("Error fetching context:", error);
      res.status(500).json({ error: "Failed to fetch context" });
    }
  });

  app.post("/api/context", async (req, res) => {
    try {
      const parsed = insertContextSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid context data", details: parsed.error.issues });
      }
      const ctx = await storage.createContext(parsed.data);
      res.status(201).json(ctx);
    } catch (error) {
      console.error("Error creating context:", error);
      res.status(500).json({ error: "Failed to create context" });
    }
  });

  app.delete("/api/context/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid ID" });
      }
      await storage.deleteContext(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting context:", error);
      res.status(500).json({ error: "Failed to delete context" });
    }
  });

  // Instructions
  app.get("/api/instructions", async (req, res) => {
    try {
      const instructionsList = await storage.getAllInstructions();
      res.json(instructionsList);
    } catch (error) {
      console.error("Error fetching instructions:", error);
      res.status(500).json({ error: "Failed to fetch instructions" });
    }
  });

  app.post("/api/instructions", async (req, res) => {
    try {
      const parsed = insertInstructionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid instruction data", details: parsed.error.issues });
      }
      const instruction = await storage.createInstruction(parsed.data);
      res.status(201).json(instruction);
    } catch (error) {
      console.error("Error creating instruction:", error);
      res.status(500).json({ error: "Failed to create instruction" });
    }
  });

  app.patch("/api/instructions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid ID" });
      }
      const parsed = updateInstructionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid update data", details: parsed.error.issues });
      }
      const instruction = await storage.updateInstruction(id, parsed.data);
      if (!instruction) {
        return res.status(404).json({ error: "Instruction not found" });
      }
      res.json(instruction);
    } catch (error) {
      console.error("Error updating instruction:", error);
      res.status(500).json({ error: "Failed to update instruction" });
    }
  });

  app.delete("/api/instructions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid ID" });
      }
      await storage.deleteInstruction(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting instruction:", error);
      res.status(500).json({ error: "Failed to delete instruction" });
    }
  });

  // Issues
  app.get("/api/issues", async (req, res) => {
    try {
      const issues = await storage.getAllIssues();
      res.json(issues);
    } catch (error) {
      console.error("Error fetching issues:", error);
      res.status(500).json({ error: "Failed to fetch issues" });
    }
  });

  app.post("/api/issues", async (req, res) => {
    try {
      const parsed = insertIssueSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid issue data", details: parsed.error.issues });
      }
      const issue = await storage.createIssue(parsed.data);
      res.status(201).json(issue);
    } catch (error) {
      console.error("Error creating issue:", error);
      res.status(500).json({ error: "Failed to create issue" });
    }
  });

  app.patch("/api/issues/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid ID" });
      }
      const parsed = updateIssueSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid update data", details: parsed.error.issues });
      }
      const issue = await storage.updateIssue(id, parsed.data);
      if (!issue) {
        return res.status(404).json({ error: "Issue not found" });
      }
      res.json(issue);
    } catch (error) {
      console.error("Error updating issue:", error);
      res.status(500).json({ error: "Failed to update issue" });
    }
  });

  // SMS History
  app.get("/api/sms", async (req, res) => {
    try {
      const messages = await storage.getAllSms();
      res.json(messages);
    } catch (error) {
      console.error("Error fetching SMS:", error);
      res.status(500).json({ error: "Failed to fetch SMS" });
    }
  });

  // Send test SMS to Patty
  app.post("/api/sms/test", async (req, res) => {
    try {
      if (!isTwilioConfigured()) {
        return res.status(400).json({ error: "Twilio not configured" });
      }

      const message = req.body.message || "Test message from Alina Care Assistant";
      const result = await sendSmsToPatty(message);

      if (result.success) {
        await storage.createSms({
          direction: "outbound",
          phone: getPattyPhoneNumber(),
          body: message,
          intent: "test",
        });
        res.json({ success: true, messageId: result.messageId });
      } else {
        res.status(500).json({ success: false, error: result.error });
      }
    } catch (error) {
      console.error("Error sending test SMS:", error);
      res.status(500).json({ error: "Failed to send test SMS" });
    }
  });

  // Twilio webhook for incoming SMS
  app.post("/api/sms/webhook", async (req, res) => {
    try {
      const { From, Body } = req.body;
      console.log(`Received SMS from ${From}: ${Body}`);

      await storage.createSms({
        direction: "inbound",
        phone: From,
        body: Body,
        intent: "question",
      });

      // Use AI to answer the question
      if (Body && Body.trim()) {
        const [emails, people, instructions] = await Promise.all([
          storage.getAllEmails(),
          storage.getAllPeople(),
          storage.getAllInstructions(),
        ]);

        const answer = await answerQuestion(Body.trim(), emails, people, instructions);

        // Send the response back
        const smsResult = await sendSmsToPatty(answer);
        if (smsResult.success) {
          await storage.createSms({
            direction: "outbound",
            phone: From,
            body: answer,
            intent: "response",
          });
        }
      }

      res.type("text/xml").send("<Response></Response>");
    } catch (error) {
      console.error("Error handling incoming SMS:", error);
      res.type("text/xml").send("<Response></Response>");
    }
  });

  // Gmail OAuth routes
  app.get("/api/auth/google", (req, res) => {
    try {
      const authUrl = getAuthUrl();
      res.redirect(authUrl);
    } catch (error) {
      console.error("Error generating auth URL:", error);
      res.status(500).json({ error: "Failed to start OAuth flow" });
    }
  });

  app.get("/api/auth/google/callback", async (req, res) => {
    try {
      const code = req.query.code as string;
      if (!code) {
        return res.status(400).send("Authorization code missing");
      }
      await handleAuthCallback(code);
      res.redirect("/settings?gmail=connected");
    } catch (error) {
      console.error("OAuth callback error:", error);
      res.status(500).send("Failed to complete authorization. Please try again.");
    }
  });

  app.get("/api/auth/google/url", (req, res) => {
    try {
      const authUrl = getAuthUrl();
      res.json({ url: authUrl });
    } catch (error) {
      console.error("Error generating auth URL:", error);
      res.status(500).json({ error: "Failed to generate auth URL" });
    }
  });

  // Process emails with AI and send SMS alerts for urgent ones
  app.post("/api/emails/process", async (req, res) => {
    try {
      const [emails, people, instructions] = await Promise.all([
        storage.getAllEmails(),
        storage.getAllPeople(),
        storage.getAllInstructions(),
      ]);

      // Find emails that haven't been processed yet (no SMS sent and no analysis)
      const unprocessedEmails = emails.filter(e => !e.smsSent && !e.aiSummary);

      let processedCount = 0;
      let alertsSent = 0;

      for (const email of unprocessedEmails.slice(0, 10)) {
        try {
          const analysis = await analyzeEmail(email, people, instructions);

          // Update email with analysis
          await storage.updateEmail(email.id, {
            isRelevant: analysis.isRelevant,
            aiSummary: analysis.summary,
          });

          // Send SMS for high/medium urgency emails
          if (analysis.isRelevant && (analysis.urgency === "high" || analysis.urgency === "medium")) {
            const relatedPerson = analysis.relatedPersonId
              ? people.find(p => p.id === analysis.relatedPersonId)
              : undefined;

            const smsText = await generateSmsAlert(email, analysis, relatedPerson);
            const result = await sendSmsToPatty(smsText);

            if (result.success) {
              await storage.updateEmail(email.id, { smsSent: true });
              await storage.createSms({
                direction: "outbound",
                phone: getPattyPhoneNumber(),
                body: smsText,
                intent: "alert",
                relatedEmailId: email.id,
              });
              alertsSent++;
            }
          }

          processedCount++;
        } catch (err) {
          console.error(`Error processing email ${email.id}:`, err);
        }
      }

      res.json({
        success: true,
        processed: processedCount,
        alertsSent,
        remaining: unprocessedEmails.length - processedCount,
      });
    } catch (error) {
      console.error("Error processing emails:", error);
      res.status(500).json({ error: "Failed to process emails" });
    }
  });

  // Fetch emails from Gmail and store them
  app.post("/api/emails/fetch", async (req, res) => {
    try {
      const gmailConnected = await isGmailConnected().catch(() => false);
      if (!gmailConnected) {
        return res.status(400).json({ error: "Gmail not connected" });
      }

      const maxResults = req.body.maxResults || 20;
      const gmailEmails = await fetchRecentEmails(maxResults);

      let newCount = 0;
      let skippedCount = 0;

      for (const email of gmailEmails) {
        const existing = await storage.getEmail(email.id);
        if (!existing) {
          await storage.createEmail({
            id: email.id,
            threadId: email.threadId,
            fromEmail: email.fromEmail,
            fromName: email.fromName,
            toEmail: email.toEmail,
            subject: email.subject,
            body: email.body,
            snippet: email.snippet,
            date: email.date,
            isRelevant: true,
            smsSent: false,
          });
          newCount++;
        } else {
          skippedCount++;
        }
      }

      res.json({
        success: true,
        fetched: gmailEmails.length,
        new: newCount,
        skipped: skippedCount,
      });
    } catch (error) {
      console.error("Error fetching emails:", error);
      res.status(500).json({ error: "Failed to fetch emails from Gmail" });
    }
  });

  return httpServer;
}
