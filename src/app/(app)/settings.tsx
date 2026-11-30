import { useState } from "react";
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
import { getRemainingEvents } from "@/utils/calendar";

/** App settings: account (email, sign out) and the (mock) Google Calendar integration. */
export default function SettingsScreen() {
  const router = useRouter();
  const now = useNow();
  const email = useAuthStore((s) => s.user?.email);
  const signOut = useAuthStore((s) => s.signOut);
  const initial = email?.trim().charAt(0).toUpperCase() || "?";
  const connected = useCalendarStore((s) => s.connected);
  const showOnHome = useCalendarStore((s) => s.showOnHome);
  const events = useCalendarStore((s) => s.events);
  const connect = useCalendarStore((s) => s.connect);
  const disconnect = useCalendarStore((s) => s.disconnect);
  const setShowOnHome = useCalendarStore((s) => s.setShowOnHome);

  const [connecting, setConnecting] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await connect();
    } catch (e) {
      console.error(e);
    } finally {
      setConnecting(false);
    }
  };

  const left = getRemainingEvents(events, now).length;
  const status = connected
    ? `${events.length} ${events.length === 1 ? "event" : "events"} today · ${left} still ahead`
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
            See what's on right now at the top of Home, and spot the free
            windows to fit your habits in. Read-only: FlowState never changes
            your calendar.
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
              onPress={handleConnect}
              disabled={connecting}
              accessibilityRole="button"
              accessibilityLabel="Connect Google Calendar"
              style={({ pressed }) => [
                styles.connect,
                pressed && styles.pressed,
                connecting && styles.connecting,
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

        <Text style={styles.footnote}>
          Preview: this integration uses sample events for now.
        </Text>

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
          disconnect();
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
  footnote: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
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
