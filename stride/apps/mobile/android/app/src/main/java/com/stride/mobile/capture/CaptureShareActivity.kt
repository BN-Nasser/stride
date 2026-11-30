package com.stride.mobile.capture

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import com.stride.mobile.R
import java.util.UUID

/**
 * Share target for plain text ("Share to Stride"). It has no UI: it writes the shared text to the device-local capture
 * queue (before anything else, so nothing is lost if the app is not running) and shows a short confirmation. The app
 * applies the entry into a note the next time it opens, through the same capture plan as the in-app capture.
 */
class CaptureShareActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    handle(intent)
    finish()
  }

  private fun handle(i: Intent?) {
    if (i == null || i.action != Intent.ACTION_SEND || i.type?.startsWith("text/") != true) return
    val text = i.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.take(MAX_CHARS) ?: ""
    val subject = i.getCharSequenceExtra(Intent.EXTRA_SUBJECT)?.toString()?.take(300) ?: ""
    if (text.isBlank() && subject.isBlank()) return
    val parts = ArrayList<String>()
    if (subject.isNotBlank() && subject.trim() != text.trim()) parts.add("<p><strong>" + esc(subject.trim()) + "</strong></p>")
    for (line in text.replace("\r\n", "\n").replace('\r', '\n').split('\n')) {
      parts.add("<p>" + (if (line.isEmpty()) "<br>" else esc(line)) + "</p>")
    }
    val r = CaptureQueue.get(this).enqueue("share_" + UUID.randomUUID().toString(), parts.joinToString(""), null, null)
    Toast.makeText(this, if (r.ok) R.string.capture_saved else R.string.capture_failed, Toast.LENGTH_SHORT).show()
  }

  private fun esc(s: String): String = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

  companion object {
    private const val MAX_CHARS = 200_000
  }
}
