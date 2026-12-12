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
    S->>G: signIn (scopes calendar.events.readonly,<br/>calendar.calendarlist.readonly)
    G-->>U: Google consent screen
    U-->>G: Allow
    G-->>S: Google account email
    Note over G: SDK keeps the session and<br/>refreshes access tokens
    S->>G: getTokens()
    G-->>S: access token
    S->>API: GET calendarList
    API-->>S: calendars (names, colours, shown in Google?)
    S->>API: GET events on each chosen calendar (timeMin=now, timeMax=now+1 min)
    API-->>S: events
    S-->>U: "Connected · now: Design review"
```

## Which calendars

Settings lists the user's Google calendars (hidden ones left out) with a switch
each. Until the user changes one, the calendars turned on in Google Calendar's
own sidebar are on. The Now card asks Google about each calendar that's on, so
every 5 minutes there is one request per chosen calendar. A calendar that
fails (for example, deleted since) is skipped.

Connections made before calendar choice only granted
`calendar.events.readonly`. They keep working on the primary calendar, and
Settings offers "Choose calendars", which asks Google for the calendar-list
permission once.

## Pieces

| Piece | Does |
| --- | --- |
| `services/calendarService.ts` | Google Sign-In (`connect`, silent `restore`, `grantCalendarList`, `disconnect`), `listCalendars` (`calendarList.list`) and `fetchCurrentEvent`: one `events.list` call per chosen calendar for `[now, now + 1 min)`, merged |
| `utils/calendar.ts` | `calendarsToQuery` (which calendars to ask about) and `pickCurrentEvent`: drop all-day, "free" and declined events; if several overlap across calendars, take the one ending soonest. Events without their own colour use their calendar's |
| `stores/calendarStore.ts` | Status, Google email, calendar list, chosen calendars, current event, when it was fetched. Persists the "Show on Home" switch, the calendar list and the chosen calendars |
| `hooks/useCurrentCalendarEvent.ts` | Restores the Google session once per launch; re-fetches when stale (5 min, or the event ended) and on app foreground |
| `components/CalendarNowCard.tsx` | The card |
| `app/(app)/settings.tsx` | Connect / Disconnect, "Show on Home" switch, a switch per calendar |

- **No tokens stored by FlowState.** The native Google Sign-In SDK keeps the
  session and refreshes the access token (`getTokens`).
- **No live listeners.** A request is made only when the cached answer is stale.
- **Signing out of FlowState** revokes Google Calendar access too, so the next
  account on the device starts disconnected.

## Setup (Google Cloud)

1. In a Google Cloud project, enable the **Google Calendar API**.
2. OAuth consent screen: add the scope
   `https://www.googleapis.com/auth/calendar.events.readonly` and
   `https://www.googleapis.com/auth/calendar.calendarlist.readonly`, and add test
   users while the app is in testing.
3. Create OAuth client IDs:
   - **Web** client: its ID goes in `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
   - **iOS** client (bundle ID `app.emergence.flowstate`): its ID goes in
     `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, and its reversed ID
     (`com.googleusercontent.apps.…`) in `GOOGLE_IOS_URL_SCHEME`.
   - **Android** client (package `com.emergence.flowstate` + the signing
     certificate's SHA-1). It isn't referenced in code; Google matches it by
     package and SHA-1.
4. Rebuild the native app (`npx expo prebuild`, then `expo run:ios` /
   `expo run:android`). It doesn't run in Expo Go or on web.

Without these values, Settings shows "Not set up in this build" and Home never
shows the card.

## Release builds

- Release builds (`yarn ios:release`, `yarn android:release`) bundle JS in
  production mode, so they read only `.env.production.local`, `.env.local`,
  `.env.production` and `.env`. Values kept only in `.env.development*` are
  missing from release builds ("Not set up in this build").
- `GOOGLE_IOS_URL_SCHEME` is read by `app.config.js` at prebuild time. After
  changing it, or the iOS bundle ID, run `npx expo prebuild --clean` before
  building again.
- The iOS OAuth client must be for the current bundle ID
  (`app.emergence.flowstate`). A client made for an older bundle ID needs to be
  replaced, with both iOS values updated.
- Android debug and release builds made by `expo run:android` are both signed
  with `android/app/debug.keystore`, so the Android client needs that
  keystore's SHA-1. Check it with
  `npx @react-native-google-signin/config-doctor --apk-path <apk>`.
- If connecting fails, Settings shows the Google error code under the card.
