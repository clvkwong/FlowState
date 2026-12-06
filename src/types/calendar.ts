/** A Google Calendar event, as shown on the home screen (read-only). */
export interface CalendarEvent {
  id: string;
  title: string;
  /** ISO strings. */
  start: string;
  end: string;
  /** The event's Google Calendar colour. */
  color: string;
  location?: string;
}
