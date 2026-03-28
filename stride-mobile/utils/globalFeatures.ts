import * as Notifications from "expo-notifications";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import AsyncStorage from "@react-native-async-storage/async-storage";

// --- Notification Logic ---
export async function scheduleTaskReminder(title: string, body: string, trigger: number) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      priority: Notifications.AndroidNotificationPriority.HIGH,
    },
    trigger: { 
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: trigger,
      repeats: false
    },
  });
}

// --- Backup & Restore Logic ---
export async function exportData() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const result = await AsyncStorage.multiGet(keys);
    const data = JSON.stringify(result);
    
    const fileUri = `${FileSystem.documentDirectory}stride_backup.json`;
    await FileSystem.writeAsStringAsync(fileUri, data);
    
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri);
    }
  } catch (e) {
    console.error("Export failed:", e);
  }
}

export async function importData(jsonString: string) {
  try {
    const data = JSON.parse(jsonString);
    await AsyncStorage.multiSet(data);
    // Reload app logic might be needed here or a full restart
  } catch (e) {
    console.error("Import failed:", e);
  }
}
