import { StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, typography } from "../theme";
import type { JobStatus } from "../types/job";

const STATUS_CONFIG: Record<JobStatus, { label: string; fg: string; bg: string }> = {
  unassigned: {
    label: "Unassigned",
    fg: colors.statusUnassigned,
    bg: colors.statusUnassignedBackground,
  },
  assigned: { label: "Assigned", fg: colors.statusAssigned, bg: colors.statusAssignedBackground },
  en_route: { label: "En Route", fg: colors.statusEnRoute, bg: colors.statusEnRouteBackground },
  reached: { label: "Reached", fg: colors.statusEnRoute, bg: colors.statusEnRouteBackground },
  in_progress: {
    label: "In Progress",
    fg: colors.statusInProgress,
    bg: colors.statusInProgressBackground,
  },
  completed: {
    label: "Completed",
    fg: colors.statusCompleted,
    bg: colors.statusCompletedBackground,
  },
  cancelled: {
    label: "Cancelled",
    fg: colors.statusCancelled,
    bg: colors.statusCancelledBackground,
  },
};

export interface StatusBadgeProps {
  status: JobStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.label, { color: config.fg }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  label: {
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    lineHeight: typography.caption.lineHeight,
  },
});
