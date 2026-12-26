package com.monasser.stride;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Receives links shared to Stride from other apps (ACTION_SEND text/plain
// via the .ShareTarget activity-alias). The shared text is kept in
// SharedPreferences until the web layer has saved it to Reading, so a
// cold start from the share sheet never loses the link.
@CapacitorPlugin(name = "StrideShare")
public class StrideSharePlugin extends Plugin {
    private static final String PREFS = "stride_share";
    private static final String KEY_PENDING = "pending_text";

    @Override
    public void load() {
        capture(getActivity() != null ? getActivity().getIntent() : null);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        capture(intent);
    }

    private void capture(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        if (text == null || text.trim().isEmpty()) return;
        prefs().edit().putString(KEY_PENDING, text).apply();
        JSObject ret = new JSObject();
        ret.put("text", text);
        notifyListeners("shareReceived", ret);
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void getPendingShare(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("text", prefs().getString(KEY_PENDING, ""));
        call.resolve(ret);
    }

    @PluginMethod
    public void clearPendingShare(PluginCall call) {
        prefs().edit().remove(KEY_PENDING).apply();
        call.resolve();
    }

    // Settings toggle: disabling hides Stride from share sheets entirely.
    @PluginMethod
    public void setEnabled(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        ComponentName alias = new ComponentName(getContext(), "com.monasser.stride.ShareTarget");
        getContext().getPackageManager().setComponentEnabledSetting(
            alias,
            enabled ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                    : PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
            PackageManager.DONT_KILL_APP);
        call.resolve();
    }
}
