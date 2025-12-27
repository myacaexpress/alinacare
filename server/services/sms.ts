import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
const pattyPhoneNumber = process.env.PATTY_PHONE_NUMBER || "+19165484445";

let client: twilio.Twilio | null = null;

function getClient(): twilio.Twilio {
  if (!client) {
    if (!accountSid || !authToken) {
      throw new Error("Twilio credentials not configured");
    }
    client = twilio(accountSid, authToken);
  }
  return client;
}

export function isTwilioConfigured(): boolean {
  return !!(accountSid && authToken && twilioPhoneNumber);
}

export async function sendSmsToPatty(message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (!isTwilioConfigured()) {
    console.warn("Twilio not configured, skipping SMS");
    return { success: false, error: "Twilio not configured" };
  }

  try {
    const twilioClient = getClient();
    const result = await twilioClient.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: pattyPhoneNumber,
    });

    console.log(`SMS sent to Patty: ${result.sid}`);
    return { success: true, messageId: result.sid };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Failed to send SMS:", errorMessage);
    return { success: false, error: errorMessage };
  }
}

export async function sendSms(to: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (!isTwilioConfigured()) {
    console.warn("Twilio not configured, skipping SMS");
    return { success: false, error: "Twilio not configured" };
  }

  try {
    const twilioClient = getClient();
    const result = await twilioClient.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: to,
    });

    console.log(`SMS sent to ${to}: ${result.sid}`);
    return { success: true, messageId: result.sid };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Failed to send SMS:", errorMessage);
    return { success: false, error: errorMessage };
  }
}

export function getPattyPhoneNumber(): string {
  return pattyPhoneNumber;
}
