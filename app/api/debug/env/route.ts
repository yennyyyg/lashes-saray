import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    nodeEnv: process.env.NODE_ENV,
    hasClientId: Boolean(process.env.GOOGLE_OAUTH_CLIENT_ID),
    hasClientSecret: Boolean(process.env.GOOGLE_OAUTH_CLIENT_SECRET),
    hasRefreshToken: Boolean(process.env.GOOGLE_REFRESH_TOKEN),
    hasCalendarId: Boolean(process.env.GOOGLE_CALENDAR_ID),
  });
}