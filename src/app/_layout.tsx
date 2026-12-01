import "react-native-reanimated";
import "../../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export { ErrorBoundary } from "expo-router";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#F6F7F9" },
          animation: "slide_from_right",
        }}
      />
    </>
  );
}
