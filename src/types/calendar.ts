/** A Google Calendar event, as shown on the home screen (read-only). */
export interface CalendarEvent {
  id: string;
  title: string;
  /** ISO strings. */
  start: string;
  end: string;
  /** The event's Google Calendar colour (or its calendar's colour). */
  color: string;
  location?: string;
}

/** One calendar in the user's Google Calendar list. */
export interface GoogleCalendarInfo {
  id: string;
  /** The user's own name for it if they renamed it, else its title. */
  name: string;
  /** The calendar's colour in Google Calendar. */
  color?: string;
  primary: boolean;
  /** Turned on (checked) in Google Calendar's own sidebar. */
  shownInGoogle: boolean;
}
