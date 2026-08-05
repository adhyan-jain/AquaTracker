import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, typography } from "../theme";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export interface SelectProps<T extends string> {
  label: string;
  value: T | null;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
}

// A labelled dropdown built on a full-screen sheet rather than a native
// picker: it renders identically on the technician's phone and the office
// desktop browser, and every row is a full 44pt target.
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder = "Select…",
  error,
  disabled,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value) ?? null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: open }}
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          error ? styles.triggerError : null,
          disabled ? styles.triggerDisabled : null,
          pressed && !disabled ? styles.triggerPressed : null,
        ]}
      >
        <Text style={selected ? styles.triggerValue : styles.triggerPlaceholder} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        <Text style={styles.chevron}>{"▾"}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <ScrollView style={styles.sheetScroll}>
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      isSelected ? styles.optionSelected : null,
                      pressed ? styles.optionPressed : null,
                    ]}
                  >
                    <View style={styles.optionText}>
                      <Text style={isSelected ? styles.optionLabelSelected : styles.optionLabel}>
                        {option.label}
                      </Text>
                      {option.hint ? <Text style={styles.optionHint}>{option.hint}</Text> : null}
                    </View>
                    {isSelected ? <Text style={styles.check}>{"✓"}</Text> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              onPress={() => setOpen(false)}
              style={styles.cancel}
            >
              <Text style={styles.cancelLabel}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.bodySmall.fontSize,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  trigger: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
  },
  triggerError: {
    borderColor: colors.error,
  },
  triggerDisabled: {
    opacity: 0.5,
  },
  triggerPressed: {
    borderColor: colors.primary,
  },
  triggerValue: {
    flex: 1,
    fontSize: typography.body.fontSize,
    color: colors.textPrimary,
  },
  triggerPlaceholder: {
    flex: 1,
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  chevron: {
    marginLeft: spacing.sm,
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  error: {
    marginTop: spacing.xs,
    fontSize: typography.caption.fontSize,
    color: colors.error,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 34, 51, 0.45)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  sheet: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 480,
    maxHeight: "80%",
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  sheetTitle: {
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  sheetScroll: {
    flexGrow: 0,
  },
  option: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  optionSelected: {
    backgroundColor: colors.backgroundMuted,
  },
  optionPressed: {
    backgroundColor: colors.accentLight,
  },
  optionText: {
    flex: 1,
  },
  optionLabel: {
    fontSize: typography.body.fontSize,
    color: colors.textPrimary,
  },
  optionLabelSelected: {
    fontSize: typography.body.fontSize,
    fontWeight: "600",
    color: colors.primary,
  },
  optionHint: {
    marginTop: 2,
    fontSize: typography.bodySmall.fontSize,
    color: colors.textSecondary,
  },
  check: {
    marginLeft: spacing.sm,
    fontSize: typography.body.fontSize,
    color: colors.primary,
  },
  cancel: {
    minHeight: 44,
    marginTop: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelLabel: {
    fontSize: typography.bodyStrong.fontSize,
    fontWeight: typography.bodyStrong.fontWeight,
    color: colors.primary,
  },
});
