import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@react-native-vector-icons/ionicons";

import { borderRadius, colors, spacing, withOpacity } from "@/constants/theme";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuthStore } from "@/stores/authStore";
import { useCalendarStore } from "@/stores/calendarStore";
import { useNow } from "@/hooks/useNow";
import { useCurrentCalendarEvent } from "@/hooks/useCurrentCalendarEvent";
import { isCalendarSelected } from "@/utils/calendar";

/** App settings: account (email, sign out) and the Google Calendar integration. */
export default function SettingsScreen() {
  const router = useRouter();
  const now = useNow();
  const email = useAuthStore((s) => s.user?.email);
  const signOut = useAuthStore((s) => s.signOut);
  const initial = email?.trim().charAt(0).toUpperCase() || "?";
  const calendarStatus = useCalendarStore((s) => s.status);
  const calendarEmail = useCalendarStore((s) => s.email);
  const calendarError = useCalendarStore((s) => s.error);
  const showOnHome = useCalendarStore((s) => s.showOnHome);
  const connect = useCalendarStore((s) => s.connect);
  const disconnect = useCalendarStore((s) => s.disconnect);
  const setShowOnHome = useCalendarStore((s) => s.setShowOnHome);
  const canListCalendars = useCalendarStore((s) => s.canListCalendars);
  const calendars = useCalendarStore((s) => s.calendars);
  const selectedCalendarIds = useCalendarStore((s) => s.selectedCalendarIds);
  const loadCalendars = useCalendarStore((s) => s.loadCalendars);
  const grantCalendarList = useCalendarStore((s) => s.grantCalendarList);
  const setCalendarSelected = useCalendarStore((s) => s.setCalendarSelected);

  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  // Same hook as Home: restores the Google session and fetches what's on now.
  const currentEvent = useCurrentCalendarEvent(now);
  const configured = useCalendarStore((s) => s.configured);
  const connected = calendarStatus === "connected";
  const connecting = calendarStatus === "connecting";

  // Pick up calendars added or renamed in Google since last time.
  useEffect(() => {
    if (connected && canListCalendars) loadCalendars().catch(console.error);
  }, [connected, canListCalendars, loadCalendars]);

  const status = !configured
    ? "Not set up in this build"
    : connected
      ? currentEvent
        ? `${calendarEmail} · now: ${currentEvent.title}`
        : `${calendarEmail} · nothing on right now`
      : calendarStatus === "unknown"
        ? "Checking…"
        : "Not connected";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [styles.round, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          Settings
        </Text>

        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={[styles.card, styles.identity]}>
          <View style={styles.avatar} accessibilityElementsHidden>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.identityLabel}>SIGNED IN AS</Text>
            <Text style={styles.email} numberOfLines={1} ellipsizeMode="middle">
              {email ?? "Unknown account"}
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, styles.sectionGap]}>INTEGRATIONS</Text>

        <View
          style={[
            styles.card,
            connected && { borderColor: withOpacity(colors.count, 0.55) },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.logo}>
              <Ionicons name="calendar" size={24} color={colors.count} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Google Calendar</Text>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: connected
                        ? colors.check
                        : withOpacity(colors.textSecondary, 0.5),
                    },
                  ]}
                />
                <Text style={styles.status} numberOfLines={1}>
                  {status}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.body}>
            Shows the event you're in right now at the top of Home.
            Read-only: FlowState never changes your calendar, and this is
            separate from your FlowState sign-in.
          </Text>

          {connected ? (
            <>
              <View style={styles.divider} />
              <View style={styles.toggleRow}>
                <View style={styles.flex}>
                  <Text style={styles.toggleTitle}>Show on Home</Text>
                  <Text style={styles.toggleBody}>
                    Current event card above your habits
                  </Text>
                </View>
                <Switch
                  value={showOnHome}
                  onValueChange={setShowOnHome}
                  trackColor={{
                    false: colors.surfaceRaised,
                    true: colors.primary,
                  }}
                  thumbColor={colors.textPrimary}
                  ios_backgroundColor={colors.surfaceRaised}
                  accessibilityLabel="Show current event on Home"
                />
              </View>
              <View style={styles.divider} />
              <View style={styles.calendars}>
                <Text style={styles.toggleTitle}>Calendars</Text>
                {!canListCalendars ? (
                  <>
                    <Text style={styles.toggleBody}>
                      Only your main calendar is read. Allow access to your
                      calendar list to include your other calendars.
                    </Text>
                    <Pressable
                      onPress={() => grantCalendarList().catch(console.error)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.secondary,
                        pressed && styles.pressedSoft,
                      ]}
                    >
                      <Ionicons name="albums-outline" size={18} color={colors.count} />
                      <Text style={styles.secondaryText}>Choose calendars</Text>
                    </Pressable>
                  </>
                ) : !calendars ? (
                  <Text style={styles.toggleBody}>Loading your calendars…</Text>
                ) : (
                  <>
                    <Text style={styles.toggleBody}>
                      The Now card shows events from the calendars turned on here.
                    </Text>
                    {calendars.map((calendar) => (
                      <View key={calendar.id} style={styles.calendarRow}>
                        <View
                          style={[
                            styles.calendarDot,
                            { backgroundColor: calendar.color ?? colors.count },
                          ]}
                        />
                        <Text style={styles.calendarName} numberOfLines={1}>
                          {calendar.name}
                        </Text>
                        <Switch
                          value={isCalendarSelected(calendar, selectedCalendarIds)}
                          onValueChange={(on) => setCalendarSelected(calendar.id, on)}
                          trackColor={{
                            false: colors.surfaceRaised,
                            true: colors.primary,
                          }}
                          thumbColor={colors.textPrimary}
                          ios_backgroundColor={colors.surfaceRaised}
                          accessibilityLabel={`Include ${calendar.name}`}
                        />
                      </View>
                    ))}
                  </>
                )}
              </View>
              <View style={styles.divider} />
              <Pressable
                onPress={() => setConfirmDisconnect(true)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.disconnect,
                  pressed && styles.pressedSoft,
                ]}
              >
                <Ionicons name="unlink" size={18} color={colors.danger} />
                <Text style={styles.disconnectText}>Disconnect</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => connect().catch(console.error)}
              disabled={connecting || !configured}
              accessibilityRole="button"
              accessibilityLabel="Connect Google Calendar"
              style={({ pressed }) => [
                styles.connect,
                pressed && styles.pressed,
                (connecting || !configured) && styles.connecting,
              ]}
            >
              {connecting ? (
                <ActivityIndicator color={colors.textPrimary} />
              ) : (
                <Ionicons name="logo-google" size={18} color={colors.textPrimary} />
              )}
              <Text style={styles.connectText}>
                {connecting ? "Connecting…" : "Connect Google Calendar"}
              </Text>
            </Pressable>
          )}
        </View>

        {calendarError ? (
          <Text style={styles.error}>{calendarError}</Text>
        ) : null}

        <Pressable
          onPress={() => signOut().catch(console.error)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </ScrollView>

      <ConfirmDialog
        visible={confirmDisconnect}
        title="Disconnect Google Calendar?"
        message="Your current event will no longer show on Home. You can reconnect any time."
        cancelLabel="Keep it"
        confirmLabel="Disconnect"
        icon="unlink"
        tone="danger"
        onCancel={() => setConfirmDisconnect(false)}
        onConfirm={() => {
          setConfirmDisconnect(false);
          disconnect().catch(console.error);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: spacing.md,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  sectionGap: {
    marginTop: spacing.sm,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  identityLabel: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: colors.textSecondary,
  },
  email: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.textPrimary,
    marginTop: 2,
  },
  signOut: {
    marginTop: spacing.lg,
    height: 56,
    borderRadius: borderRadius.pill,
    borderWidth: 2,
    borderColor: colors.danger,
    backgroundColor: withOpacity(colors.danger, 0.12),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  signOutText: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.danger,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 2,
    borderColor: colors.surfaceRaised,
    padding: 18,
    gap: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: withOpacity(colors.count, 0.15),
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.pill,
  },
  status: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  body: {
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 21,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: withOpacity(colors.textSecondary, 0.2),
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  toggleBody: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  calendars: {
    gap: 10,
  },
  calendarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  calendarDot: {
    width: 12,
    height: 12,
    borderRadius: borderRadius.pill,
  },
  calendarName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  secondary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 44,
    borderRadius: borderRadius.pill,
    borderWidth: 2,
    borderColor: withOpacity(colors.count, 0.55),
    backgroundColor: withOpacity(colors.count, 0.12),
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.count,
  },
  disconnect: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
  },
  disconnectText: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.danger,
  },
  connect: {
    height: 52,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  connecting: {
    opacity: 0.7,
  },
  connectText: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  error: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.danger,
    textAlign: "center",
    marginTop: spacing.sm,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  pressedSoft: {
    opacity: 0.7,
  },
});
