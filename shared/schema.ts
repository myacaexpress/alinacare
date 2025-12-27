import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table (for basic auth if needed)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Emails: Store complete email content
export const emails = pgTable("emails", {
  id: text("id").primaryKey(),
  threadId: text("thread_id").notNull(),
  fromEmail: text("from_email"),
  fromName: text("from_name"),
  toEmail: text("to_email"),
  subject: text("subject"),
  body: text("body"),
  snippet: text("snippet"),
  date: text("date"),
  isRelevant: boolean("is_relevant").default(true),
  aiSummary: text("ai_summary"),
  aiCategory: text("ai_category"),
  aiUrgency: text("ai_urgency"),
  processedAt: timestamp("processed_at").default(sql`CURRENT_TIMESTAMP`),
  smsSent: boolean("sms_sent").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertEmailSchema = createInsertSchema(emails).omit({
  processedAt: true,
  createdAt: true,
});

export type InsertEmail = z.infer<typeof insertEmailSchema>;
export type Email = typeof emails.$inferSelect;

// People: Known contacts in Alina's care network
export const people = pgTable("people", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  emailDomain: text("email_domain"),
  role: text("role"),
  organization: text("organization"),
  phone: text("phone"),
  notes: text("notes"),
  priority: text("priority").default("normal"),
  isActive: boolean("is_active").default(true),
  createdVia: text("created_via").default("system"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertPersonSchema = createInsertSchema(people).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPerson = z.infer<typeof insertPersonSchema>;
export type Person = typeof people.$inferSelect;

// Context: Facts about Alina's care situation
export const context = pgTable("context", {
  id: serial("id").primaryKey(),
  category: text("category"),
  fact: text("fact").notNull(),
  source: text("source"),
  isCurrent: boolean("is_current").default(true),
  createdVia: text("created_via").default("system"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertContextSchema = createInsertSchema(context).omit({
  id: true,
  createdAt: true,
});

export type InsertContext = z.infer<typeof insertContextSchema>;
export type Context = typeof context.$inferSelect;

// Instructions: Standing rules for the AI
export const instructions = pgTable("instructions", {
  id: serial("id").primaryKey(),
  rule: text("rule").notNull(),
  reason: text("reason"),
  isActive: boolean("is_active").default(true),
  createdVia: text("created_via").default("system"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertInstructionSchema = createInsertSchema(instructions).omit({
  id: true,
  createdAt: true,
});

export type InsertInstruction = z.infer<typeof insertInstructionSchema>;
export type Instruction = typeof instructions.$inferSelect;

// Open Issues: Ongoing matters being tracked
export const openIssues = pgTable("open_issues", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"),
  status: text("status").default("open"),
  openedAt: timestamp("opened_at").default(sql`CURRENT_TIMESTAMP`),
  lastUpdateAt: timestamp("last_update_at"),
  resolvedAt: timestamp("resolved_at"),
  aiNotes: text("ai_notes"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertIssueSchema = createInsertSchema(openIssues).omit({
  id: true,
  openedAt: true,
  createdAt: true,
});

export type InsertIssue = z.infer<typeof insertIssueSchema>;
export type Issue = typeof openIssues.$inferSelect;

// SMS History: Conversation with Patty
export const smsHistory = pgTable("sms_history", {
  id: serial("id").primaryKey(),
  direction: text("direction").notNull(),
  phone: text("phone").notNull(),
  body: text("body").notNull(),
  relatedEmailId: text("related_email_id"),
  intent: text("intent"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertSmsSchema = createInsertSchema(smsHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertSms = z.infer<typeof insertSmsSchema>;
export type Sms = typeof smsHistory.$inferSelect;

// OAuth Tokens: Gmail authentication
export const oauthTokens = pgTable("oauth_tokens", {
  id: integer("id").primaryKey().default(1),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  expiryDate: integer("expiry_date"),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertOauthTokenSchema = createInsertSchema(oauthTokens).omit({
  updatedAt: true,
});

export type InsertOauthToken = z.infer<typeof insertOauthTokenSchema>;
export type OauthToken = typeof oauthTokens.$inferSelect;

// Conversations and Messages for AI chat (from integration)
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
