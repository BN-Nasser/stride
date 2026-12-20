package com.stride.mobile.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.stride.mobile.MainActivity
import com.stride.mobile.R
import org.json.JSONObject

/**
 * Home screen widget. Native RemoteViews on purpose: no JS renderer, no extra native dependency. JS pushes a small
 * JSON snapshot through StrideCaptureModule.setWidgetData(...), it lands in SharedPreferences, and the provider renders
 * it. If nothing has been pushed yet the widget shows its placeholder instead of inventing numbers.
 */
class StrideWidgetProvider : AppWidgetProvider() {
  companion object {
    const val PREFS = "stride_widget"
    const val KEY = "snapshot"

    fun refresh(context: Context) {
      try {
        val mgr = AppWidgetManager.getInstance(context)
        val ids = mgr.getAppWidgetIds(ComponentName(context, StrideWidgetProvider::class.java))
        for (id in ids) mgr.updateAppWidget(id, build(context))
      } catch (_: Exception) {
        // never crash the app over a widget refresh
      }
    }

    private fun build(context: Context): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.stride_widget)
      var line1 = "No tasks yet"
      var line2 = ""
      try {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null)
        if (!raw.isNullOrEmpty()) {
          val j = JSONObject(raw)
          val open = j.optInt("openTasks", -1)
          val done = j.optInt("doneToday", -1)
          val notes = j.optInt("notes", -1)
          val parts = ArrayList<String>()
          if (open >= 0) parts.add(if (open == 1) "1 task open" else "$open tasks open")
          if (done >= 0) parts.add(if (done == 1) "1 done today" else "$done done today")
          if (notes >= 0) parts.add(if (notes == 1) "1 note" else "$notes notes")
          if (parts.isNotEmpty()) {
            line1 = parts[0]
            line2 = parts.drop(1).joinToString("  ·  ")
          }
        }
      } catch (_: Exception) {
        // keep the placeholder
      }
      views.setTextViewText(R.id.stride_widget_line1, line1)
      views.setTextViewText(R.id.stride_widget_line2, line2)
      try {
        val i = Intent(context, MainActivity::class.java).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }
        val pi = PendingIntent.getActivity(context, 0, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        views.setOnClickPendingIntent(R.id.stride_widget_title, pi)
        views.setOnClickPendingIntent(R.id.stride_widget_line1, pi)
        views.setOnClickPendingIntent(R.id.stride_widget_line2, pi)
      } catch (_: Exception) {
        // a widget that cannot open the app still shows the numbers
      }
      return views
    }
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    super.onUpdate(context, manager, ids)
    for (id in ids) {
      try {
        manager.updateAppWidget(id, build(context))
      } catch (_: Exception) {
        // skip this instance
      }
    }
  }
}
