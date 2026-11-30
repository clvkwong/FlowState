import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@react-native-vector-icons/ionicons";

import { borderRadius, colors, withOpacity } from "@/constants/theme";
import type { CalendarEvent } from "@/types/calendar";
import {
  formatClock,
  formatMinutes,
  getCalendarNow,
  getRemainingEvents,
} from "@/utils/calendar";

interface CalendarNowCardProps {
  events: CalendarEvent[];
  now: Date;
}

/**
 * Home-screen strip showing what's on the user's Google Calendar right now.
 * Kept to ~76px so habits stay above the fold; tap to expand the rest of
 * today's agenda. Only rendered when the calendar is connected and
 * "Show on Home" is on (both set in Settings).
 */
export function CalendarNowCard({ events, now }: CalendarNowCardProps) {
  const [expanded, setExpanded] = useState(false);

  const state = getCalendarNow(events, now);
  const remaining = getRemainingEvents(events, now);
  // In the expanded list, skip whatever the card already headlines.
  const headline = state.kind === "busy" ? state.event.id : undefined;
  const later = remaining.filter((e) => e.id !== headline);

  const stripe =
    state.kind === "busy" ? state.event.color : colors.check;

  let label: string;
  let title: string;
  let time: string | null = null;
  let nextLine: string | null = null;
  if (state.kind === "busy") {
    label = `NOW · ${formatMinutes(state.minutesLeft)} left`;
    title = state.event.title;
    time = `${formatClock(state.event.start)} – ${formatClock(state.event.end)}`;
    nextLine = state.next
      ? `Next ${formatClock(state.next.start)} · ${state.next.title}`
      : "Nothing after this";
  } else if (state.kind === "free") {
    label = `FREE · ${formatMinutes(state.minutesFree)}`;
    title = "Open window — knock out a habit";
    nextLine = `Next ${formatClock(state.next.start)} · ${state.next.title}`;
  } else {
    label = "CALENDAR CLEAR";
    title = "No more events today";
  }

  return (
    <Pressable
      onPress={() => setExpanded((v) => !v)}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={`${label}. ${title}${time ? `, ${time}` : ""}${
        nextLine ? `. ${nextLine}` : ""
      }`}
      accessibilityHint={expanded ? "Hides today's agenda" : "Shows the rest of today's agenda"}
      style={({ pressed }) => [
        styles.card,
        { borderColor: withOpacity(stripe, 0.55) },
        pressed && styles.pressedSoft,
      ]}
    >
      <View style={[styles.stripe, { backgroundColor: stripe }]} />
      <View style={styles.body}>
        <View style={styles.topRow}>
          {state.kind === "busy" ? <View style={styles.liveDot} /> : null}
          <Text
            style={[
              styles.label,
              { color: state.kind === "free" ? colors.check : colors.textPrimary },
            ]}
          >
            {label.toUpperCase()}
          </Text>
          <View style={styles.source}>
            <Ionicons name="logo-google" size={11} color={colors.textSecondary} />
            <Ionicons
              name={expanded ? "chevron-up" : "chevron-down"}
              size={14}
              color={colors.textSecondary}
            />
          </View>
        </View>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {time ? <Text style={styles.time}>{time}</Text> : null}
        </View>
        {state.kind === "busy" ? (
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.round(state.progress * 100)}%`,
                  backgroundColor: state.event.color,
                },
              ]}
            />
          </View>
        ) : null}
        {nextLine && !expanded ? (
          <Text style={styles.next} numberOfLines={1}>
            {nextLine}
          </Text>
        ) : null}

        {expanded ? (
          <View style={styles.agenda}>
            {later.length === 0 ? (
              <Text style={styles.next}>Nothing else on today.</Text>
            ) : (
              later.map((e) => (
                <View key={e.id} style={styles.agendaRow}>
                  <View style={[styles.agendaDot, { backgroundColor: e.color }]} />
                  <Text style={styles.agendaTime}>{formatClock(e.start)}</Text>
                  <Text style={styles.agendaTitle} numberOfLines={1}>
                    {e.title}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 2,
    overflow: "hidden",
  },
  stripe: {
    width: 6,
  },
  body: {
    flex: 1,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 14,
    gap: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.danger,
  },
  label: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  source: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  time: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  track: {
    height: 5,
    borderRadius: borderRadius.pill,
    backgroundColor: withOpacity(colors.textSecondary, 0.18),
    overflow: "hidden",
    marginTop: 2,
  },
  fill: {
    height: "100%",
    borderRadius: borderRadius.pill,
  },
  next: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  agenda: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: withOpacity(colors.textSecondary, 0.2),
    gap: 8,
  },
  agendaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  agendaDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.pill,
  },
  agendaTime: {
    width: 64,
    fontSize: 13,
    fontWeight: "800",
    color: colors.textSecondary,
  },
  agendaTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  pressedSoft: {
    opacity: 0.85,
  },
});
