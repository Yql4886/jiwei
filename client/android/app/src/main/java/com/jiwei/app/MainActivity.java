package com.jiwei.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // App 自带的插件必须先注册，再交给 BridgeActivity 初始化
        registerPlugin(RunLocationPlugin.class);
        registerPlugin(SpeakPlugin.class);
        registerPlugin(JiweiClockPlugin.class);
        registerPlugin(JiweiSettingsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
