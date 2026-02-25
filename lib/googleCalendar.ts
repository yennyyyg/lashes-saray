import "server-only";
import { google } from "googleapis";

const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

if (!clientId || !clientSecret || !refreshToken) {
  throw new Error(
    "Missing GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN in env"
  );
}

const CALENDAR_ID: string = process.env.GOOGLE_CALENDAR_ID ?? "";
if (!CALENDAR_ID) {
  throw new Error("Missing GOOGLE_CALENDAR_ID in env");
}

function getAuth() {
  const oauth2 = new google.auth.OAuth2(clientId, clientSecret);
  oauth2.setCredentials({ refresh_token: refreshToken });
  return oauth2;
}

function getCalendarClient() {
  const auth = getAuth();
  return google.calendar({ version: "v3", auth });
}

export type BusyInterval = { start: Date; end: Date };

export async function getBusyIntervals(params: {
  timeMin: Date;
  timeMax: Date;
}): Promise<BusyInterval[]> {
  const calendar = getCalendarClient();

  const resp = await calendar.freebusy.query({
    requestBody: {
      timeMin: params.timeMin.toISOString(),
      timeMax: params.timeMax.toISOString(),
      items: [{ id: CALENDAR_ID }],
    },
  });

  const busy = resp.data.calendars?.[CALENDAR_ID]?.busy ?? [];
  return busy
    .map((b) => ({
      start: new Date(b.start!),
      end: new Date(b.end!),
    }))
    .filter((x) => Number.isFinite(x.start.getTime()) && Number.isFinite(x.end.getTime()));
}

export async function createEvent(input: {
  startUtc: Date;
  endUtc: Date;
  summary: string;
  description?: string;
  timeZone: string;
}) {
  const calendar = getCalendarClient();
  const res = await calendar.events.insert({
    calendarId: CALENDAR_ID,
    requestBody: {
      summary: input.summary,
      description: input.description,
      start: { dateTime: input.startUtc.toISOString(), timeZone: input.timeZone },
      end: { dateTime: input.endUtc.toISOString(), timeZone: input.timeZone },
    },
  });
  return res.data;
}

export async function updateEvent(eventId: string, patch: Record<string, unknown>) {
  const calendar = getCalendarClient();
  const res = await calendar.events.patch({
    calendarId: CALENDAR_ID,
    eventId,
    requestBody: patch,
  });
  return res.data;
}

export async function deleteEvent(eventId: string) {
  const calendar = getCalendarClient();
  await calendar.events.delete({
    calendarId: CALENDAR_ID,
    eventId,
  });
}