package com.xiao.plan;

import com.getcapacitor.JSObject;

/** 通知携带的计划/时间段数据，用于点击后路由到全屏提醒。 */
public class NotificationExtra {
    public String planId;
    public String slotId;
    public int dayIndex;
    public String planName;
    public String task;
    public String startTime;
    public String endTime;

    public JSObject toJSObject() {
        JSObject o = new JSObject();
        o.put("planId", planId);
        o.put("slotId", slotId);
        o.put("dayIndex", dayIndex);
        o.put("planName", planName);
        o.put("task", task);
        if (startTime != null) o.put("startTime", startTime);
        if (endTime != null) o.put("endTime", endTime);
        return o;
    }
}
