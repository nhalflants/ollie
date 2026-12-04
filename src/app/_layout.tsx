import { QueryClientProvider } from "@tanstack/react-query"
import { useFonts } from "expo-font"
import { Stack } from "expo-router"
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  type Theme,
} from "expo-router/react-navigation"
import * as SplashScreen from "expo-splash-screen"
import { SQLiteProvider } from "expo-sqlite"
import { StatusBar } from "expo-status-bar"
import { useEffect } from "react"
import { useColorScheme } from "react-native"
import { GestureHandlerRootView } from "react-native-gesture-handler"

import { BIBLE_DATABASE, initBibleDatabase } from "@/domains/books"
import { queryClient, useQueryFocusAndOnline } from "@/lib/query-client"
import { dark, fontAssets, light, type ColorTokens } from "@/theme"

SplashScreen.preventAutoHideAsync()

/** Navigation theme built from our semantic tokens, so native headers and tabs match the app. */
function navigationTheme(base: Theme, colors: ColorTokens): Theme {
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent.primary,
      background: colors.bg.app,
      card: colors.bg.surface,
      text: colors.text.primary,
      border: colors.border.hairline,
    },
  }
}

const themes = {
  light: navigationTheme(DefaultTheme, light),
  dark: navigationTheme(DarkTheme, dark),
}

/** Hides the splash screen once fonts are loaded and the Bible database is ready (it renders inside SQLiteProvider). */
function HideSplash() {
  useEffect(() => {
    SplashScreen.hideAsync()
  }, [])
  return null
}

/**
 * Root stack. Tabs live in the (tabs) group; future full-screen flows
 * (onboarding F1, settings F13, Lamp+ F14) are added here as modal screens.
 * Light or dark follows the system setting.
 */
export default function RootLayout() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light"
  const [fontsLoaded, fontError] = useFonts(fontAssets)
  useQueryFocusAndOnline()
  const ready = fontsLoaded || fontError != null

  if (!ready) return null

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Copies and opens bible.db; renders its children once the database is registered. */}
      <SQLiteProvider
        databaseName={BIBLE_DATABASE.name}
        assetSource={BIBLE_DATABASE.assetSource}
        onInit={initBibleDatabase}
      >
        <HideSplash />
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={themes[scheme]}>
            <StatusBar style="auto" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="growth"
                options={{
                  presentation: "modal",
                  headerShown: true,
                  headerTransparent: true,
                  headerShadowVisible: false,
                  title: "",
                  contentStyle: { backgroundColor: (scheme === "dark" ? dark : light).bg.app },
                }}
              />
              <Stack.Screen
                name="plan/[id]/index"
                options={{
                  presentation: "formSheet",
                  // Transparent header: it only carries the close button (PlanView's Stack.Toolbar).
                  headerShown: true,
                  headerTransparent: true,
                  headerShadowVisible: false,
                  title: "",
                  sheetGrabberVisible: false,
                  sheetAllowedDetents: [1],
                  contentStyle: {
                    backgroundColor: (scheme === "dark" ? dark : light).bg.sheet,
                  },
                }}
              />
              {/* Book picker (F7): its own stack, so a book's chapter screen is pushed inside the sheet. */}
              <Stack.Screen
                name="books"
                options={{
                  presentation: "formSheet",
                  sheetGrabberVisible: false,
                  sheetAllowedDetents: [1],
                  contentStyle: {
                    backgroundColor: (scheme === "dark" ? dark : light).bg.sheet,
                  },
                }}
              />
              {/* Plan reading (F16): full screen, no tab bar; « Terminé » goes back to the sheet or the tab it came from. */}
              <Stack.Screen
                name="plan/[id]/read"
                options={{
                  presentation: "fullScreenModal",
                  headerShown: true,
                  headerTransparent: true,
                  headerShadowVisible: false,
                  headerBackVisible: false,
                  title: "",
                  contentStyle: {
                    backgroundColor: (scheme === "dark" ? dark : light).bg.app,
                  },
                }}
              />
            </Stack>
          </ThemeProvider>
        </QueryClientProvider>
      </SQLiteProvider>
    </GestureHandlerRootView>
  )
}
