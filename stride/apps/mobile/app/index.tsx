import { Redirect } from "expo-router";
import { MMKV } from "react-native-mmkv";

const storage = new MMKV({ id: "stride-mobile" });

export default function Index() {
  const onboarding = storage.getBoolean("onboarding_done");
  if (!onboarding) {
    return <Redirect href="/onboarding" />;
  }
  return <Redirect href="/(tabs)" />;
}
