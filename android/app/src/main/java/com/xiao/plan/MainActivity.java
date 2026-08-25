package com.xiao.plan;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(XiaoNotificationPlugin.class);
        super.onCreate(savedInstanceState);
        XiaoNotificationPlugin.setPendingTapFromIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        XiaoNotificationPlugin.setPendingTapFromIntent(intent);
    }
}
