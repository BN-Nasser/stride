package com.stride.mobile.capture

import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.stride.mobile.BuildConfig
import org.json.JSONObject
import java.io.File

/**
 * JS contract (NativeModules.StrideCapture), all promise based, nothing is synced or backed up:
 *   pending(): Promise<string>                               JSON array of queued entries
 *   enqueue(id, html, targetJson|null, createdAt|null): Promise<{ok, duplicate, reason}>
 *   ack(id): Promise<boolean>                                remove an applied entry (replay safe)
 *   appVersion(): Promise<{versionCode, versionName}>         what this build actually is
 *   installApk(path): Promise<boolean>                        hand a downloaded APK to the system installer
 * Entries come from the share target (CaptureShareActivity) and from JS. JS applies each entry through the normal
 * capture plan, idempotent by entry id, then calls ack.
 */
class StrideCaptureModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName(): String = "StrideCapture"

  @ReactMethod
  fun pending(promise: Promise) {
    try {
      promise.resolve(CaptureQueue.get(ctx).pendingJson())
    } catch (e: Exception) {
      promise.reject("E_CAPTURE_PENDING", "pending failed")
    }
  }

  @ReactMethod
  fun enqueue(id: String?, html: String?, targetJson: String?, createdAt: Double, promise: Promise) {
    try {
      var target: JSONObject? = null
      if (!targetJson.isNullOrEmpty() && targetJson != "null") {
        target = try { JSONObject(targetJson) } catch (_: Exception) { null }
        if (target == null) {
          promise.resolve(Arguments.createMap().apply { putBoolean("ok", false); putString("reason", "bad-target") })
          return
        }
      }
      val created = if (createdAt.isNaN() || createdAt <= 0.0) null else createdAt.toLong()
      val r = CaptureQueue.get(ctx).enqueue(id, html, target, created)
      promise.resolve(Arguments.createMap().apply {
        putBoolean("ok", r.ok)
        putBoolean("duplicate", r.duplicate)
        if (r.reason != null) putString("reason", r.reason)
      })
    } catch (e: Exception) {
      promise.reject("E_CAPTURE_ENQUEUE", "enqueue failed")
    }
  }

  @ReactMethod
  fun ack(id: String?, promise: Promise) {
    try {
      promise.resolve(CaptureQueue.get(ctx).ack(id))
    } catch (e: Exception) {
      promise.reject("E_CAPTURE_ACK", "ack failed")
    }
  }

  /** The version of the build that is actually installed, not what JS or app.json believes. */
  @ReactMethod
  fun appVersion(promise: Promise) {
    try {
      promise.resolve(Arguments.createMap().apply {
        putInt("versionCode", BuildConfig.VERSION_CODE)
        putString("versionName", BuildConfig.VERSION_NAME)
      })
    } catch (e: Exception) {
      promise.reject("E_APP_VERSION", "appVersion failed")
    }
  }

  /**
   * Opens the system installer for an APK already downloaded into this app's own storage. The file is shared through
   * the app's FileProvider, never through a file:// uri, which Android refuses above API 24.
   */
  @ReactMethod
  fun installApk(path: String?, promise: Promise) {
    try {
      if (path.isNullOrEmpty()) {
        promise.reject("E_INSTALL_ARG", "missing path")
        return
      }
      val clean = if (path.startsWith("file://")) Uri.parse(path).path ?: path else path
      val f = File(clean)
      if (!f.exists() || !f.isFile) {
        promise.reject("E_INSTALL_MISSING", "apk not found")
        return
      }
      val uri = FileProvider.getUriForFile(ctx, ctx.packageName + ".fileprovider", f)
      val i = Intent(Intent.ACTION_VIEW).apply {
        setDataAndType(uri, "application/vnd.android.package-archive")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      ctx.startActivity(i)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_INSTALL", e.message ?: "install failed")
    }
  }

  /** Stores the small snapshot the home screen widget renders, then refreshes every widget instance. */
  @ReactMethod
  fun setWidgetData(json: String?, promise: Promise) {
    try {
      ctx.getSharedPreferences(com.stride.mobile.widget.StrideWidgetProvider.PREFS, android.content.Context.MODE_PRIVATE)
        .edit()
        .putString(com.stride.mobile.widget.StrideWidgetProvider.KEY, json ?: "{}")
        .apply()
      com.stride.mobile.widget.StrideWidgetProvider.refresh(ctx)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_WIDGET_DATA", "setWidgetData failed")
    }
  }
}
