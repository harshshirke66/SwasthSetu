import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React, { useEffect } from "react";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "../../constants/theme";
import {
  isOnline,
  subscribeToNetworkChanges,
  syncPendingData,
} from "../../database/sync";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  // Ensure comfortable clearance above the Android system navigation gesture bar / iOS home indicator
  const bottomInset = Math.max(insets.bottom + 6, Platform.OS === "ios" ? 28 : 22);
  const tabHeight = 54 + bottomInset;

  useEffect(() => {
    let mounted = true;

    const runSync = async () => {
      try {
        const online = await isOnline();

        if (!online) {
          console.log("Device is offline. Waiting for connection.");
          return;
        }

        console.log("Device is online. Starting sync...");

        const result = await syncPendingData();

        if (!mounted) {
          return;
        }

        console.log(
          `Sync complete: ${result.patients} patients, ${result.visits} visits`
        );
      } catch (error) {
        console.error("Automatic sync failed:", error);
      }
    };

    // IMPORTANT:
    // Try syncing immediately when the app opens.
    runSync();

    // Then keep listening for future network changes.
    const unsubscribe = subscribeToNetworkChanges(
      async (online) => {
        if (!online) {
          console.log("Device went offline.");
          return;
        }

        console.log(
          "Device came online. Starting sync..."
        );

        try {
          const result = await syncPendingData();

          if (!mounted) {
            return;
          }

          console.log(
            `Network sync complete: ${result.patients} patients, ${result.visits} visits`
          );
        } catch (error) {
          console.error(
            "Network sync failed:",
            error
          );
        }
      }
    );

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkFaint,
        tabBarStyle: {
          height: tabHeight,
          paddingBottom: bottomInset,
          paddingTop: 8,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
          marginBottom: 2,
        },
        tabBarIconStyle: {
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "grid" : "grid-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="cases"
        options={{
          title: "Cases",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "people" : "people-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="capture"
        options={{
          title: "Capture",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "scan" : "scan-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="earnings"
        options={{
          title: "Earnings",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "wallet" : "wallet-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}