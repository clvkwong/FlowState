# Google Calendar: "Now" card

If the user has connected Google Calendar, Home shows the event they're in
right now. If there's no event right now, nothing is shown.

Read-only. Separate from FlowState sign-in, which stays Firebase email +
password: Google Sign-In is only used to get permission to read the calendar.

## How it works

```mermaid
flowchart TD
    A[Home opens / minute ticks / app returns to foreground] --> B{Google Calendar<br/>connected?}
    B -- No --> X[Show nothing]
    B -- Yes --> C{Cached answer fresh?<br/>under 5 min old and<br/>event not ended}
    C -- Yes --> E
    C -- No --> D[Ask Google: events overlapping right now]
    D --> E{Is there a current event?}
    E -- No --> X
    E -- Yes --> F[Show Now card:<br/>title, time, minutes left]
```

### Connecting (Settings)

```mermaid
sequenceDiagram
    actor U as User
    participant S as Settings
    participant G as Google Sign-In SDK
    participant API as Google Calendar API

    U->>S: Connect Google Calendar
    S->>G: signIn (scope calendar.events.readonly)
    G-->>U: Google consent screen
    U-->>G: Allow
    G-->>S: Google account email
    Note over G: SDK keeps the session and<br/>refreshes access tokens
    S->>G: getTokens()
    G-->>S: access token
    S->>API: GET events (timeMin=now, timeMax=now+1 min)
    API-->>S: events
    S-->>U: "Connected · now: Design review"
```

## Pieces

| Piece | Does |
| --- | --- |
| `services/calendarService.ts` | Google Sign-In (`connect`, silent `restore`, `disconnect`) and `fetchCurrentEvent`: one `events.list` call on the primary calendar for `[now, now + 1 min)` |
| `utils/calendar.ts` | `pickCurrentEvent`: drop all-day, "free" and declined events; if several overlap, take the one ending soonest |
| `stores/calendarStore.ts` | Status, Google email, current event, when it was fetched. Persists only the "Show on Home" switch |
| `hooks/useCurrentCalendarEvent.ts` | Restores the Google session once per launch; re-fetches when stale (5 min, or the event ended) and on app foreground |
| `components/CalendarNowCard.tsx` | The card |
| `app/(app)/settings.tsx` | Connect / Disconnect, "Show on Home" switch |

- **No tokens stored by FlowState.** The native Google Sign-In SDK keeps the
  session and refreshes the access token (`getTokens`).
- **No live listeners.** A request is made only when the cached answer is stale.
- **Signing out of FlowState** revokes Google Calendar access too, so the next
  account on the device starts disconnected.

## Setup (Google Cloud)

1. In a Google Cloud project, enable the **Google Calendar API**.
2. OAuth consent screen: add the scope
   `https://www.googleapis.com/auth/calendar.events.readonly`, and add test
   users while the app is in testing.
3. Create OAuth client IDs:
   - **Web** client: its ID goes in `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
   - **iOS** client (bundle ID `com.emergence.flowstate`): its ID goes in
     `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, and its reversed ID
     (`com.googleusercontent.apps.…`) in `GOOGLE_IOS_URL_SCHEME`.
   - **Android** client (package `com.emergence.flowstate` + the signing
     certificate's SHA-1). It isn't referenced in code; Google matches it by
     package and SHA-1.
4. Rebuild the native app (`npx expo prebuild`, then `expo run:ios` /
   `expo run:android`). It doesn't run in Expo Go or on web.

Without these values, Settings shows "Not set up in this build" and Home never
shows the card.
