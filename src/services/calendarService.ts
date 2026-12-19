import { Platform } from "react-native";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";

import type { CalendarEvent, GoogleCalendarInfo } from "@/types/calendar";
import {
  pickCurrentEvent,
  type GoogleCalendarEvent,
  type SourcedEvent,
} from "@/utils/calendar";

/**
 * Google Calendar, read-only.
 *
 * This is NOT app sign-in (that stays Firebase email + password). Google
 * Sign-In is only used to get the user's permission to read their calendar;
 * the native SDK keeps the Google session and refreshes access tokens, so we
 * never store tokens ourselves.
 */

/** Read events on any calendar the user can see. */
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events.readonly";
/** Read the list of the user's calendars (names, colours), so they can pick sub-calendars. */
const CALENDAR_LIST_SCOPE =
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly";
const SCOPES = [CALENDAR_SCOPE, CALENDAR_LIST_SCOPE];

const API = "https://www.googleapis.com/calendar/v3";
const CALENDAR_LIST_URL = `${API}/users/me/calendarList`;
const eventsUrl = (calendarId: string) =>
  `${API}/calendars/${encodeURIComponent(calendarId)}/events`;

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** A Google session FlowState may use, and whether it can read the calendar list. */
export interface CalendarSession {
  email: string;
  /** False for connections made before sub-calendar support: primary calendar only. */
  canListCalendars: boolean;
}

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
    scopes: SCOPES,
    webClientId,
    iosClientId,
  });
  configured = true;
}

function toSession(email: string, scopes: string[]): CalendarSession | null {
  if (!scopes.includes(CALENDAR_SCOPE)) return null;
  return { email, canListCalendars: scopes.includes(CALENDAR_LIST_SCOPE) };
}

/** Interactive consent. Returns the session, or null if the user backed out. */
export async function connect(): Promise<CalendarSession | null> {
  ensureConfigured();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    const { email } = response.data.user;
    // Google can sign in without granting the extra scopes (e.g. the user
    // unticked one, or the account signed in to this app before).
    const missing = SCOPES.filter((s) => !response.data.scopes.includes(s));
    if (missing.length === 0) return toSession(email, response.data.scopes);
    const added = await GoogleSignin.addScopes({ scopes: missing });
    const scopes =
      added && isSuccessResponse(added) ? added.data.scopes : response.data.scopes;
    const session = toSession(email, scopes);
    if (!session) await GoogleSignin.signOut();
    return session;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    throw e;
  }
}

/** Silent restore on launch. Returns the session if calendar access still exists. */
export async function restore(): Promise<CalendarSession | null> {
  ensureConfigured();
  if (!GoogleSignin.hasPreviousSignIn()) return null;
  const response = await GoogleSignin.signInSilently();
  if (response.type !== "success") return null;
  return toSession(response.data.user.email, response.data.scopes);
}

/**
 * Asks for calendar-list access on an existing connection (made before
 * sub-calendar support). Returns true if it was granted.
 */
export async function grantCalendarList(): Promise<boolean> {
  ensureConfigured();
  try {
    const added = await GoogleSignin.addScopes({ scopes: [CALENDAR_LIST_SCOPE] });
    return !!added && isSuccessResponse(added) && added.data.scopes.includes(CALENDAR_LIST_SCOPE);
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return false;
    throw e;
  }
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

async function getJson<T>(url: string): Promise<T> {
  const { accessToken } = await GoogleSignin.getTokens();
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401) {
    // Stale token: drop it so the next call gets a fresh one.
    await GoogleSignin.clearCachedAccessToken(accessToken);
  }
  if (!res.ok) {
    throw new Error(`Google Calendar request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

interface GoogleCalendarListEntry {
  id: string;
  summary?: string;
  summaryOverride?: string;
  backgroundColor?: string;
  primary?: boolean;
  selected?: boolean;
}

/**
 * The user's calendars (hidden ones left out), primary first, then by name.
 * Needs calendar-list access.
 */
export async function listCalendars(): Promise<GoogleCalendarInfo[]> {
  ensureConfigured();
  const items: GoogleCalendarListEntry[] = [];
  let pageToken: string | undefined;
  do {
    const params = new URLSearchParams({
      maxResults: "250",
      fields:
        "nextPageToken,items(id,summary,summaryOverride,backgroundColor,primary,selected)",
    });
    if (pageToken) params.set("pageToken", pageToken);
    const body = await getJson<{
      items?: GoogleCalendarListEntry[];
      nextPageToken?: string;
    }>(`${CALENDAR_LIST_URL}?${params}`);
    items.push(...(body.items ?? []));
    pageToken = body.nextPageToken;
  } while (pageToken);

  return items
    .map(
      (c): GoogleCalendarInfo => ({
        id: c.id,
        name: c.summaryOverride?.trim() || c.summary?.trim() || "(No name)",
        color: c.backgroundColor,
        primary: !!c.primary,
        shownInGoogle: !!c.selected,
      }),
    )
    .sort(
      (a, b) =>
        Number(b.primary) - Number(a.primary) || a.name.localeCompare(b.name),
    );
}

/**
 * The event happening right now on any of the given calendars, or null.
 * One request per calendar, each for events overlapping [now, now + 1 min).
 * A calendar that fails (e.g. it was deleted) is skipped; if all fail, throws.
 */
export async function fetchCurrentEvent(
  calendars: { id: string; color?: string }[],
  now: Date = new Date(),
): Promise<CalendarEvent | null> {
  ensureConfigured();
  if (calendars.length === 0) return null;

  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: new Date(now.getTime() + 60_000).toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "10",
    fields:
      "items(id,summary,start,end,colorId,location,transparency,attendees(self,responseStatus))",
  });

  const results = await Promise.allSettled(
    calendars.map(async ({ id, color }): Promise<SourcedEvent[]> => {
      const body = await getJson<{ items?: GoogleCalendarEvent[] }>(
        `${eventsUrl(id)}?${params}`,
      );
      return (body.items ?? []).map((event) => ({
        event,
        calendarColor: color,
        calendarId: id,
      }));
    }),
  );

  const events = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const failures = results.filter(
    (r): r is PromiseRejectedResult => r.status === "rejected",
  );
  if (failures.length === results.length) throw failures[0].reason;
  return pickCurrentEvent(events, now);
}
