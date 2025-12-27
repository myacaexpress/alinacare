import {
  type User,
  type InsertUser,
  type Email,
  type InsertEmail,
  type Person,
  type InsertPerson,
  type Context,
  type InsertContext,
  type Instruction,
  type InsertInstruction,
  type Issue,
  type InsertIssue,
  type Sms,
  type InsertSms,
  users,
  emails,
  people,
  context,
  instructions,
  openIssues,
  smsHistory,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Emails
  getAllEmails(): Promise<Email[]>;
  getEmail(id: string): Promise<Email | undefined>;
  createEmail(email: InsertEmail): Promise<Email>;
  updateEmail(id: string, data: Partial<InsertEmail>): Promise<Email | undefined>;
  getEmailCount(): Promise<number>;

  // People
  getAllPeople(): Promise<Person[]>;
  getPerson(id: number): Promise<Person | undefined>;
  createPerson(person: InsertPerson): Promise<Person>;
  updatePerson(id: number, person: Partial<InsertPerson>): Promise<Person | undefined>;
  deletePerson(id: number): Promise<void>;
  getPeopleCount(): Promise<number>;

  // Context
  getAllContext(): Promise<Context[]>;
  getContext(id: number): Promise<Context | undefined>;
  createContext(ctx: InsertContext): Promise<Context>;
  deleteContext(id: number): Promise<void>;

  // Instructions
  getAllInstructions(): Promise<Instruction[]>;
  getActiveInstructions(): Promise<Instruction[]>;
  createInstruction(instruction: InsertInstruction): Promise<Instruction>;
  updateInstruction(id: number, instruction: Partial<InsertInstruction>): Promise<Instruction | undefined>;
  deleteInstruction(id: number): Promise<void>;

  // Issues
  getAllIssues(): Promise<Issue[]>;
  getOpenIssues(): Promise<Issue[]>;
  getIssue(id: number): Promise<Issue | undefined>;
  createIssue(issue: InsertIssue): Promise<Issue>;
  updateIssue(id: number, issue: Partial<InsertIssue>): Promise<Issue | undefined>;

  // SMS
  getAllSms(): Promise<Sms[]>;
  getRecentSms(limit: number): Promise<Sms[]>;
  createSms(sms: InsertSms): Promise<Sms>;
  getSmsCount(): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Emails
  async getAllEmails(): Promise<Email[]> {
    return db.select().from(emails).orderBy(desc(emails.date));
  }

  async getEmail(id: string): Promise<Email | undefined> {
    const [email] = await db.select().from(emails).where(eq(emails.id, id));
    return email || undefined;
  }

  async createEmail(email: InsertEmail): Promise<Email> {
    const [created] = await db.insert(emails).values(email).returning();
    return created;
  }

  async updateEmail(id: string, data: Partial<InsertEmail>): Promise<Email | undefined> {
    const [updated] = await db.update(emails).set(data).where(eq(emails.id, id)).returning();
    return updated || undefined;
  }

  async getEmailCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(emails);
    return Number(result[0]?.count || 0);
  }

  // People
  async getAllPeople(): Promise<Person[]> {
    return db.select().from(people).where(eq(people.isActive, true)).orderBy(people.name);
  }

  async getPerson(id: number): Promise<Person | undefined> {
    const [person] = await db.select().from(people).where(eq(people.id, id));
    return person || undefined;
  }

  async createPerson(person: InsertPerson): Promise<Person> {
    const [created] = await db.insert(people).values(person).returning();
    return created;
  }

  async updatePerson(id: number, person: Partial<InsertPerson>): Promise<Person | undefined> {
    const [updated] = await db
      .update(people)
      .set({ ...person, updatedAt: new Date() })
      .where(eq(people.id, id))
      .returning();
    return updated || undefined;
  }

  async deletePerson(id: number): Promise<void> {
    await db.update(people).set({ isActive: false }).where(eq(people.id, id));
  }

  async getPeopleCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(people)
      .where(eq(people.isActive, true));
    return Number(result[0]?.count || 0);
  }

  // Context
  async getAllContext(): Promise<Context[]> {
    return db.select().from(context).where(eq(context.isCurrent, true)).orderBy(context.category);
  }

  async getContext(id: number): Promise<Context | undefined> {
    const [ctx] = await db.select().from(context).where(eq(context.id, id));
    return ctx || undefined;
  }

  async createContext(ctx: InsertContext): Promise<Context> {
    const [created] = await db.insert(context).values(ctx).returning();
    return created;
  }

  async deleteContext(id: number): Promise<void> {
    await db.update(context).set({ isCurrent: false }).where(eq(context.id, id));
  }

  // Instructions
  async getAllInstructions(): Promise<Instruction[]> {
    return db.select().from(instructions).orderBy(desc(instructions.createdAt));
  }

  async getActiveInstructions(): Promise<Instruction[]> {
    return db.select().from(instructions).where(eq(instructions.isActive, true));
  }

  async createInstruction(instruction: InsertInstruction): Promise<Instruction> {
    const [created] = await db.insert(instructions).values(instruction).returning();
    return created;
  }

  async updateInstruction(id: number, instruction: Partial<InsertInstruction>): Promise<Instruction | undefined> {
    const [updated] = await db
      .update(instructions)
      .set(instruction)
      .where(eq(instructions.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteInstruction(id: number): Promise<void> {
    await db.delete(instructions).where(eq(instructions.id, id));
  }

  // Issues
  async getAllIssues(): Promise<Issue[]> {
    return db.select().from(openIssues).orderBy(desc(openIssues.openedAt));
  }

  async getOpenIssues(): Promise<Issue[]> {
    return db.select().from(openIssues).where(eq(openIssues.status, "open")).orderBy(desc(openIssues.openedAt));
  }

  async getIssue(id: number): Promise<Issue | undefined> {
    const [issue] = await db.select().from(openIssues).where(eq(openIssues.id, id));
    return issue || undefined;
  }

  async createIssue(issue: InsertIssue): Promise<Issue> {
    const [created] = await db.insert(openIssues).values(issue).returning();
    return created;
  }

  async updateIssue(id: number, issue: Partial<InsertIssue>): Promise<Issue | undefined> {
    const updates: Record<string, unknown> = { ...issue, lastUpdateAt: new Date() };
    if (issue.status === "resolved") {
      updates.resolvedAt = new Date();
    }
    const [updated] = await db
      .update(openIssues)
      .set(updates)
      .where(eq(openIssues.id, id))
      .returning();
    return updated || undefined;
  }

  // SMS
  async getAllSms(): Promise<Sms[]> {
    return db.select().from(smsHistory).orderBy(smsHistory.createdAt);
  }

  async getRecentSms(limit: number): Promise<Sms[]> {
    return db.select().from(smsHistory).orderBy(desc(smsHistory.createdAt)).limit(limit);
  }

  async createSms(sms: InsertSms): Promise<Sms> {
    const [created] = await db.insert(smsHistory).values(sms).returning();
    return created;
  }

  async getSmsCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(smsHistory);
    return Number(result[0]?.count || 0);
  }
}

export const storage = new DatabaseStorage();
