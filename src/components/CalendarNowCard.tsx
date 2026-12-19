import { StyleSheet, Text, View } from "react-native";
import Ionicons from "@react-native-vector-icons/ionicons";

import { borderRadius, colors, withOpacity } from "@/constants/theme";
import type { CalendarEvent } from "@/types/calendar";
import {
  eventProgress,
  formatClock,
  formatMinutes,
  minutesLeft,
} from "@/utils/calendar";

interface CalendarNowCardProps {
  event: CalendarEvent;
  now: Date;
}

/**
 * Home-screen strip for the Google Calendar event happening right now.
 * Only rendered when there is one. Kept to ~76px so habits stay above the fold.
 */
export function CalendarNowCard({ event, now }: CalendarNowCardProps) {
  const label = `NOW · ${formatMinutes(minutesLeft(event, now))} left`;
  const time = `${formatClock(event.start)} – ${formatClock(event.end)}`;
  const progress = eventProgress(event, now);

  return (
    <View
      style={[styles.card, { borderColor: withOpacity(event.color, 0.55) }]}
      accessible
      accessibilityLabel={`On your calendar now: ${event.title}, ${time}, ${label.toLowerCase()}`}
    >
      <View style={[styles.stripe, { backgroundColor: event.color }]} />
      <View style={styles.body}>
        <View style={styles.topRow}>
          <View style={styles.liveDot} />
          <Text style={styles.label}>{label.toUpperCase()}</Text>
          <Ionicons
            name="logo-google"
            size={11}
            color={colors.textSecondary}
            style={styles.source}
          />
        </View>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {event.title}
          </Text>
          <Text style={styles.time}>{time}</Text>
        </View>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.round(progress * 100)}%`,
                backgroundColor: event.color,
              },
            ]}
          />
        </View>
        {event.location ? (
          <Text style={styles.location} numberOfLines={1}>
            {event.location}
          </Text>
        ) : null}
      </View>
    </View>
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
    color: colors.textPrimary,
  },
  source: {
    marginLeft: "auto",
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
  location: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
});
