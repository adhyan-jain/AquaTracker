import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Button, Card, EmptyState, ScreenHeader, TextField } from "../../src/components";
import { listCustomers } from "../../src/lib/customers";
import { colors, radius, spacing, typography } from "../../src/theme";
import type { Customer } from "../../src/types/customer";

export default function CustomersScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async (term: string) => {
    setError(null);
    try {
      setCustomers(await listCustomers(term));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load customers.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced so typing a name doesn't fire a query per keystroke. The
  // spinner is deliberately left alone here — swapping the list out for one
  // on every keystroke makes the screen flicker while you type.
  useEffect(() => {
    const timer = setTimeout(() => load(search), 250);
    return () => clearTimeout(timer);
  }, [search, load, refreshKey]);

  // Bumping the key on focus re-runs the query above, so a customer added or
  // edited on the form screen is there when you come back.
  useFocusEffect(
    useCallback(() => {
      setRefreshKey((key) => key + 1);
    }, []),
  );

  function renderCustomer(customer: Customer) {
    const location = [customer.area, customer.pincode].filter(Boolean).join(" · ");
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/office/customer-form?id=${customer.id}`)}
        style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
      >
        <Card style={styles.card}>
          <View style={isWide ? styles.wideRow : undefined}>
            <View style={styles.identity}>
              <Text style={styles.name}>{customer.name}</Text>
              <Text style={styles.phone}>{customer.phone}</Text>
            </View>
            <View style={isWide ? styles.wideAddress : styles.addressBlock}>
              {customer.address ? (
                <Text style={styles.address} numberOfLines={2}>
                  {customer.address}
                </Text>
              ) : null}
              {location ? <Text style={styles.meta}>{location}</Text> : null}
            </View>
          </View>
        </Card>
      </Pressable>
    );
  }

  function body() {
    if (loading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    if (error) {
      return (
        <EmptyState
          message={`Couldn't load customers. ${error}`}
          actionLabel="Try again"
          onAction={() => {
            setLoading(true);
            load(search);
          }}
        />
      );
    }

    if (customers.length === 0) {
      return search.trim() ? (
        <EmptyState
          message={`No customers match "${search.trim()}".`}
          actionLabel="Clear search"
          onAction={() => setSearch("")}
        />
      ) : (
        <EmptyState
          message="No customers yet. Add the first one to start booking jobs."
          actionLabel="Add customer"
          onAction={() => router.push("/office/customer-form")}
        />
      );
    }

    return (
      <FlatList
        data={customers}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderCustomer(item)}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
      />
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Customers"
        subtitle={
          loading || error
            ? "Search by name or phone number"
            : `${customers.length} ${customers.length === 1 ? "customer" : "customers"}`
        }
      />

      <View style={styles.toolbar}>
        <View style={styles.searchField}>
          <TextField
            label="Search"
            placeholder="Name or phone number"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        <View style={styles.addButton}>
          <Button label="Add customer" onPress={() => router.push("/office/customer-form")} />
        </View>
      </View>

      {body()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundMuted },
  toolbar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  searchField: { flex: 1 },
  addButton: { marginBottom: spacing.lg },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  centered: { paddingVertical: spacing.xxxl, alignItems: "center" },
  row: { marginBottom: spacing.md, borderRadius: radius.lg },
  rowPressed: { opacity: 0.85 },
  card: { paddingVertical: spacing.lg },
  wideRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xl },
  identity: { flex: 1 },
  wideAddress: { flex: 2 },
  addressBlock: { marginTop: spacing.sm },
  name: {
    fontSize: typography.heading3.fontSize,
    fontWeight: typography.heading3.fontWeight,
    color: colors.textPrimary,
  },
  phone: {
    marginTop: 2,
    fontSize: typography.body.fontSize,
    color: colors.textSecondary,
  },
  address: { fontSize: typography.body.fontSize, color: colors.textPrimary },
  meta: {
    marginTop: 2,
    fontSize: typography.bodySmall.fontSize,
    color: colors.textSecondary,
  },
});
