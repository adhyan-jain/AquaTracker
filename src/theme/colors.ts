export const colors = {
  primary: "#0B5FA5",
  primaryDark: "#08477D",
  primaryLight: "#3D82C4",
  accent: "#2FB4C4",
  accentLight: "#DFF4F6",

  background: "#FFFFFF",
  backgroundMuted: "#F3F7FB",
  border: "#D9E2EC",

  textPrimary: "#0F2233",
  textSecondary: "#4B6072",
  textInverse: "#FFFFFF",

  warning: "#B7791F",
  warningBackground: "#FBEFD9",
  error: "#C0362C",
  errorBackground: "#FBE4E1",

  statusUnassigned: "#6B7A87",
  statusUnassignedBackground: "#E9EDF0",
  statusAssigned: "#2F6FB0",
  statusAssignedBackground: "#DDEAF6",
  statusEnRoute: "#2FB4C4",
  statusEnRouteBackground: "#DFF4F6",
  statusInProgress: "#B7791F",
  statusInProgressBackground: "#FBEFD9",
  statusCompleted: "#2E8B57",
  statusCompletedBackground: "#DDF0E4",
  statusCancelled: "#C0362C",
  statusCancelledBackground: "#FBE4E1",
} as const;

export type ColorToken = keyof typeof colors;
