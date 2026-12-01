package com.stride.mobile.capture

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONObject

/**
 * JS contract (NativeModules.StrideCapture), all promise based, nothing is synced or backed up:
 *   pending(): Promise<string>                               JSON array of queued entries
 *   enqueue(id, html, targetJson|null, createdAt|null): Promise<{ok, duplicate, reason}>
 *   ack(id): Promise<boolean>                                remove an applied entry (replay safe)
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
}
