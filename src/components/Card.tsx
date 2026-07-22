import { Platform, StyleSheet, View, type ViewProps } from "react-native";
import { colors, radius, spacing } from "../theme";

export type CardProps = ViewProps;

export function Card({ style, children, ...rest }: CardProps) {
  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...Platform.select({
      android: { elevation: 2 },
      default: {
        shadowColor: "#0F2233",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
    }),
  },
});
