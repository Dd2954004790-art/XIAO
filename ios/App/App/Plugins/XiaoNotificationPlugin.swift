import Foundation
import Capacitor
import UIKit
import UserNotifications

/// iOS Capacitor 插件桥接层，与 Android XiaoNotificationPlugin.java 接口一致。
/// 所有方法均用 @objc 标注，确保 Capacitor 桥接层能找到。
@objc(XiaoNotificationPlugin)
public class XiaoNotificationPlugin: CAPPlugin {

    // MARK: - 权限查询（Android 专属，iOS 一律返回 false）

    @objc public func hasFullScreenPermission(_ call: CAPPluginCall) {
        call.resolve(["granted": false])
    }

    @objc public func hasExactAlarmPermission(_ call: CAPPluginCall) {
        call.resolve(["granted": false])
    }

    // MARK: - 权限设置（Android 专属，iOS 空操作）

    @objc public func openFullScreenPermissionSettings(_ call: CAPPluginCall) {
        call.resolve()
    }

    @objc public func openExactAlarmSettings(_ call: CAPPluginCall) {
        call.resolve()
    }

    @objc public func openBatteryOptimizationSettings(_ call: CAPPluginCall) {
        call.resolve()
    }

    @objc public func openNotificationSettings(_ call: CAPPluginCall) {
        guard let url = URL(string: UIApplication.openSettingsURLString) else {
            call.resolve()
            return
        }
        DispatchQueue.main.async {
            UIApplication.shared.open(url)
        }
        call.resolve()
    }

    // MARK: - 调度操作

    @objc public func rebuild(_ call: CAPPluginCall) {
        ScheduleManager.rebuild()
        call.resolve()
    }

    @objc public func cancelAll(_ call: CAPPluginCall) {
        ScheduleManager.cancelAll()
        call.resolve()
    }

    // MARK: - 通知点击路由

    /// 获取并清空「通知点击」待处理数据（冷启动/热启动路由用）
    @objc public func getPendingTap(_ call: CAPPluginCall) {
        let defaults = UserDefaults.standard
        let json = defaults.string(forKey: "xiao_pending_tap")
        defaults.removeObject(forKey: "xiao_pending_tap")
        if let json = json, !json.isEmpty,
           let data = json.data(using: .utf8),
           let dict = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            call.resolve(["payload": dict])
        } else {
            call.resolve(["payload": NSNull()])
        }
    }

    /// 设置待处理通知点击（由 AppDelegate 收到通知点击后调用）
    @objc public static func setPendingTap(_ extra: NotificationExtra) {
        let defaults = UserDefaults.standard
        if let data = extra.toJSON(), let json = String(data: data, encoding: .utf8) {
            defaults.set(json, forKey: "xiao_pending_tap")
        }
    }

    // MARK: - 测试方法

    @objc public func triggerTestNotification(_ call: CAPPluginCall) {
        let seconds = call.getInt("seconds", 5)
        ScheduleManager.scheduleTestNotification(seconds: seconds)
        call.resolve()
    }

    @objc public func triggerFullScreenTest(_ call: CAPPluginCall) {
        let title = call.getString("title", "测试提醒")
        let body = call.getString("body", "这是测试内容")
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        content.categoryIdentifier = "xiao_alarm"
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        let request = UNNotificationRequest(identifier: "xiao_fullscreen_test", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(request)
        call.resolve()
    }

    // MARK: - 待同步确认记录

    @objc public func getPendingConfirms(_ call: CAPPluginCall) {
        let defaults = UserDefaults.standard
        let json = defaults.string(forKey: "xiao_pending_confirms") ?? "[]"
        defaults.removeObject(forKey: "xiao_pending_confirms")
        call.resolve(["confirms": json])
    }

    // MARK: - ReminderActivity 替代（iOS 无法启动全屏 Activity，降级为通知）

    @objc public func triggerReminderActivity(_ call: CAPPluginCall) {
        let planName = call.getString("planName", "测试计划")
        let task = call.getString("task", "测试任务内容")
        let startTime = call.getString("startTime", "09:00")
        let endTime = call.getString("endTime", "10:00")
        let content = UNMutableNotificationContent()
        content.title = planName
        content.body = "\(startTime)-\(endTime) \(task)"
        content.sound = .default
        content.categoryIdentifier = "xiao_alarm"
        content.userInfo = [
            "planId": "test",
            "slotId": "test",
            "dayIndex": 0,
            "planName": planName,
            "task": task,
            "startTime": startTime,
            "endTime": endTime,
        ]
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        let request = UNNotificationRequest(identifier: "xiao_reminder_activity", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(request)
        call.resolve()
    }

    // MARK: - 震动

    @objc public func startAlarmVibration(_ call: CAPPluginCall) {
        // iOS 不支持持续循环震动，使用 UIImpactFeedbackGenerator 替代
        // AlarmKit 在 iOS 26+ 会自动持续震动，此处仅作为降级方案
        let generator = UIImpactFeedbackGenerator(style: .heavy)
        generator.prepare()
        generator.impactOccurred()
        call.resolve()
    }

    @objc public func stopVibration(_ call: CAPPluginCall) {
        // UIImpactFeedbackGenerator 是瞬时反馈，无需停止
        call.resolve()
    }
}