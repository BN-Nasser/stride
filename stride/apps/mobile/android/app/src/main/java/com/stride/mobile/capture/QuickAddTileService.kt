package com.stride.mobile.capture

import android.content.Intent
import android.net.Uri
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import com.stride.mobile.MainActivity

/**
 * Quick settings tile ("Quick add"). Tapping it opens Stride on stride://quick-add, which is the one-field capture
 * screen. The tile has no state of its own; it always reads INACTIVE and never holds data.
 */
class QuickAddTileService : TileService() {
  override fun onStartListening() {
    super.onStartListening()
    try {
      qsTile?.apply {
        state = Tile.STATE_INACTIVE
        label = "Quick add"
        updateTile()
      }
    } catch (_: Exception) {
      // a tile that cannot refresh is not worth crashing over
    }
  }

  override fun onClick() {
    super.onClick()
    try {
      val i = Intent(this, MainActivity::class.java).apply {
        action = Intent.ACTION_VIEW
        data = Uri.parse("stride://quick-add")
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }
      startActivityAndCollapse(i)
    } catch (_: Exception) {
      // if the launcher refuses, nothing else to do
    }
  }
}
