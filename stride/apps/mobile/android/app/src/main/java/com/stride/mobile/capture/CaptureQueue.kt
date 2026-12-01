package com.stride.mobile.capture

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

/**
 * Device-local Quick Capture queue, a Kotlin port of apps/desktop/electron/captureQueue.cjs (same file shape:
 * {"v":1,"entries":[{id, html, target, createdAt, queuedAt}]}).
 *
 * The file lives in noBackupFilesDir, so Android Auto Backup and device-to-device transfer never include it, and
 * nothing in this class touches sync. Writes are tmp + fsync + rename with a .bak copy; an unreadable file is moved
 * aside (never overwritten). Delivery to JS is at-least-once: the JS applier must be idempotent by entry id and call ack.
 */
class CaptureQueue(private val file: File, private val now: () -> Long = { System.currentTimeMillis() }) {
  companion object {
    const val MAX_ENTRIES = 200
    const val MAX_ENTRY_BYTES = 1024 * 1024
    const val FILE_NAME = "stride_capture_queue.json"
    private val lock = Any()
    @Volatile private var instance: CaptureQueue? = null

    fun get(context: Context): CaptureQueue =
      instance ?: synchronized(lock) {
        instance ?: CaptureQueue(File(context.applicationContext.noBackupFilesDir, FILE_NAME)).also { instance = it }
      }
  }

  data class Result(val ok: Boolean, val duplicate: Boolean = false, val reason: String? = null)

  private val bak = File(file.path + ".bak")
  private val tmp = File(file.path + ".tmp")
  private var cache: MutableList<JSONObject>? = null

  private fun parse(f: File): MutableList<JSONObject> {
    val root = JSONObject(f.readText(Charsets.UTF_8))
    val arr = root.optJSONArray("entries") ?: throw IllegalStateException("bad shape")
    val out = mutableListOf<JSONObject>()
    for (i in 0 until arr.length()) {
      val e = arr.optJSONObject(i) ?: continue
      if (e.optString("id", "").isNotEmpty() && e.opt("html") is String) out.add(e)
    }
    return out
  }

  private fun load(): MutableList<JSONObject> {
    cache?.let { return it }
    for (p in listOf(file, bak)) {
      try {
        if (p.exists()) {
          val list = parse(p)
          cache = list
          return list
        }
      } catch (_: Exception) {
        // try the next copy
      }
    }
    try {
      if (file.exists()) file.renameTo(File(file.path + ".corrupt-" + now()))
    } catch (_: Exception) {
      // keep going with an empty queue
    }
    val empty = mutableListOf<JSONObject>()
    cache = empty
    return empty
  }

  private fun write(list: MutableList<JSONObject>) {
    val data = JSONObject().put("v", 1).put("entries", JSONArray(list)).toString().toByteArray(Charsets.UTF_8)
    FileOutputStream(tmp).use { out ->
      out.write(data)
      out.flush()
      try { out.fd.sync() } catch (_: Exception) { /* best effort */ }
    }
    try { if (file.exists()) file.copyTo(bak, overwrite = true) } catch (_: Exception) { /* backup is best effort */ }
    if (!tmp.renameTo(file)) throw IllegalStateException("rename failed")
    cache = list
  }

  /** Entries not yet acknowledged, as a JSON array string. */
  @Synchronized
  fun pendingJson(): String = JSONArray(load().toList()).toString()

  /** [target] null means "use the default target" (the JS side decides). */
  @Synchronized
  fun enqueue(id: String?, html: String?, target: JSONObject?, createdAt: Long?): Result {
    return try {
      if (id.isNullOrEmpty() || id.length > 120) return Result(false, reason = "bad-id")
      if (html == null) return Result(false, reason = "bad-html")
      if (html.toByteArray(Charsets.UTF_8).size > MAX_ENTRY_BYTES) return Result(false, reason = "too-large")
      val list = load()
      if (list.any { it.optString("id") == id }) return Result(true, duplicate = true)
      if (list.size >= MAX_ENTRIES) return Result(false, reason = "full")
      val t = now()
      val entry = JSONObject()
        .put("id", id)
        .put("html", html)
        .put("target", target ?: JSONObject.NULL)
        .put("createdAt", createdAt ?: t)
        .put("queuedAt", t)
      write((list + entry).toMutableList())
      Result(true)
    } catch (_: Exception) {
      Result(false, reason = "write")
    }
  }

  /** Remove an applied entry. An unknown id is a no-op that still reports true (replay safe). */
  @Synchronized
  fun ack(id: String?): Boolean {
    return try {
      if (id.isNullOrEmpty()) return false
      val list = load()
      if (list.none { it.optString("id") == id }) return true
      write(list.filter { it.optString("id") != id }.toMutableList())
      true
    } catch (_: Exception) {
      false
    }
  }
}
