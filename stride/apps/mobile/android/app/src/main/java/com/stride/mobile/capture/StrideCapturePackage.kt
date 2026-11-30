package com.stride.mobile.capture

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class StrideCapturePackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(StrideCaptureModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()

  companion object {
    /** Same id and name the JS scheduler uses (lib/notificationScheduler.ts: "stride-reminders", "Reminders", default importance).
     *  Creating an existing channel is a no-op on Android, so this never overwrites the user's channel settings.
     *  Needs no permission (POST_NOTIFICATIONS is only needed to show a notification). */
    const val REMINDER_CHANNEL_ID = "stride-reminders"

    fun ensureReminderChannel(context: Context) {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
      try {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        if (nm.getNotificationChannel(REMINDER_CHANNEL_ID) == null) {
          nm.createNotificationChannel(
            NotificationChannel(REMINDER_CHANNEL_ID, "Reminders", NotificationManager.IMPORTANCE_DEFAULT)
          )
        }
      } catch (_: Exception) {
        // channel creation is best effort; JS also creates it before scheduling
      }
    }
  }
}
