import { NativeTabs } from "expo-router/native-tabs";

import { useChromeVisible } from "@/features/read/stores/chrome-store";
import { useColors } from "@/theme";

/**
 * Tab bar (features §1, design-system §7.6): Aujourd'hui · Lire · Découvrir.
 * Read ("/", the index route) is the default tab. The bar hides with the rest of the
 * feed chrome when the reader taps a verse.
 */
export default function TabsLayout() {
  const chromeVisible = useChromeVisible();
  const colors = useColors();

  return (
    <NativeTabs tintColor={colors.accent.primary} hidden={!chromeVisible}>
      <NativeTabs.Trigger name="today">
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
        <NativeTabs.Trigger.Label>Aujourd’hui</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets disableScrollToTop>
        <NativeTabs.Trigger.Icon sf={{ default: "book", selected: "book.fill" }} md="menu_book" />
        <NativeTabs.Trigger.Label>Lire</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="discover">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
        <NativeTabs.Trigger.Label>Découvrir</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
