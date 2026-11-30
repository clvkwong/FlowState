import { Platform } from "react-native";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";

import type { CalendarEvent } from "@/types/calendar";
import { pickCurrentEvent, type GoogleCalendarEvent } from "@/utils/calendar";

/**
 * Google Calendar, read-only.
 *
 * This is NOT app sign-in (that stays Firebase email + password). Google
 * Sign-In is only used to get the user's permission to read their calendar;
 * the native SDK keeps the Google session and refreshes access tokens, so we
 * never store tokens ourselves.
 */

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events.readonly";
const EVENTS_URL =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** False when this build has no Google client IDs (Settings shows why). */
export function isCalendarConfigured(): boolean {
  if (Platform.OS === "web") return false;
  if (Platform.OS === "ios") return !!iosClientId;
  return !!webClientId;
}

let configured = false;
function ensureConfigured() {
  if (configured) return;
  GoogleSignin.configure({
    scopes: [CALENDAR_SCOPE],
    webClientId,
    iosClientId,
  });
  configured = true;
}

/** Interactive consent. Returns the Google account email, or null if the user backed out. */
export async function connect(): Promise<string | null> {
  ensureConfigured();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    // Older Google accounts can sign in without granting the extra scope.
    if (!response.data.scopes.includes(CALENDAR_SCOPE)) {
      const added = await GoogleSignin.addScopes({ scopes: [CALENDAR_SCOPE] });
      if (!added || !isSuccessResponse(added)) {
        await GoogleSignin.signOut();
        return null;
      }
    }
    return response.data.user.email;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    throw e;
  }
}

/** Silent restore on launch. Returns the email if a calendar session still exists. */
export async function restore(): Promise<string | null> {
  ensureConfigured();
  if (!GoogleSignin.hasPreviousSignIn()) return null;
  const response = await GoogleSignin.signInSilently();
  if (response.type !== "success") return null;
  if (!response.data.scopes.includes(CALENDAR_SCOPE)) return null;
  return response.data.user.email;
}

/** Revokes FlowState's calendar access and forgets the Google session. */
export async function disconnect(): Promise<void> {
  ensureConfigured();
  if (!GoogleSignin.hasPreviousSignIn()) return;
  try {
    await GoogleSignin.revokeAccess();
  } finally {
    await GoogleSignin.signOut();
  }
}

/**
 * The event happening right now on the primary calendar, or null.
 * Asks Google for events overlapping [now, now + 1 min).
 */
export async function fetchCurrentEvent(now: Date = new Date()): Promise<CalendarEvent | null> {
  ensureConfigured();
  const { accessToken } = await GoogleSignin.getTokens();

  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: new Date(now.getTime() + 60_000).toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "10",
    fields:
      "items(id,summary,start,end,colorId,location,transparency,attendees(self,responseStatus))",
  });
  const res = await fetch(`${EVENTS_URL}?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401) {
    // Stale token: drop it so the next call gets a fresh one.
    await GoogleSignin.clearCachedAccessToken(accessToken);
  }
  if (!res.ok) {
    throw new Error(`Google Calendar request failed (${res.status})`);
  }
  const body = (await res.json()) as { items?: GoogleCalendarEvent[] };
  return pickCurrentEvent(body.items ?? [], now);
}
