package com.monasser.stride;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(StrideSharePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
