import Foundation
import UserNotifications

/// 通知调度管理器：读取 UserDefaults 中的调度 JSON，
/// iOS 26+ 优先使用 AlarmKit，低版本降级到 UNUserNotificationCenter。
@objc public class ScheduleManager: NSObject {

    private static let prefsKey = "xiao_schedule"
    private static let idsKey = "xiao_scheduled_ids"
    private static let appGroup = "CapacitorStorage"

    /// 从 UserDefaults 读取调度 JSON 并重建所有未来通知
    @objc public static func rebuild() {
        let defaults = UserDefaults.standard
        guard let json = defaults.string(forKey: prefsKey), !json.isEmpty else {
            print("[ScheduleManager] rebuild: no schedule JSON")
            return
        }

        guard let data = json.data(using: .utf8),
              let entries = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else {
            print("[ScheduleManager] rebuild: JSON parse failed")
            return
        }

        let now = Date().timeIntervalSince1970 * 1000
        var scheduledIds: [Int] = []
        var count = 0

        for entry in entries {
            guard let id = entry["id"] as? Int,
                  let title = entry["title"] as? String,
                  let body = entry["body"] as? String,
                  let atMillis = entry["atMillis"] as? Double else {
                continue
            }

            if atMillis <= now { continue }

            let date = Date(timeIntervalSince1970: atMillis / 1000.0)
            let extra = entry["extra"] as? [String: Any]

            let planId = extra?["planId"] as? String ?? ""
            let slotId = extra?["slotId"] as? String ?? ""
            let dayIndex = extra?["dayIndex"] as? Int ?? 0
            let planName = extra?["planName"] as? String ?? ""
            let task = extra?["task"] as? String ?? ""

            if #available(iOS 26.0, *) {
                do {
                    try AlarmKitManager.shared.scheduleAlarm(
                        planId: planId,
                        slotId: slotId,
                        dayIndex: dayIndex,
                        at: date,
                        planName: planName,
                        task: task
                    )
                } catch {
                    print("[ScheduleManager] AlarmKit schedule failed: \(error), falling back to UNNotification")
                    scheduleNotification(id: id, title: title, body: body, at: date, extra: extra)
                }
            } else {
                scheduleNotification(id: id, title: title, body: body, at: date, extra: extra)
            }

            scheduledIds.append(id)
            count += 1
        }

        // 保存已调度的 ID 列表
        if let data = try? JSONSerialization.data(withJSONObject: scheduledIds),
           let json = String(data: data, encoding: .utf8) {
            defaults.set(json, forKey: idsKey)
        }

        print("[ScheduleManager] scheduled \(count) alarms/notifications")
    }

    /// UNUserNotificationCenter 降级方案
    private static func scheduleNotification(id: Int, title: String, body: String, at date: Date, extra: [String: Any]?) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        content.categoryIdentifier = "xiao_alarm"
        if let extra = extra {
            content.userInfo = extra
        }

        let components = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second], from: date)
        let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)

        let request = UNNotificationRequest(identifier: "xiao_\(id)", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(request) { error in
            if let error = error {
                print("[ScheduleManager] UNNotification add failed: \(error)")
            }
        }
    }

    /// 取消所有已调度的通知/AlarmKit 闹钟
    @objc public static func cancelAll() {
        if #available(iOS 26.0, *) {
            AlarmKitManager.shared.cancelAllAlarms()
        }
        UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
        let defaults = UserDefaults.standard
        defaults.removeObject(forKey: idsKey)
        defaults.removeObject(forKey: prefsKey)
        print("[ScheduleManager] all alarms/notifications cancelled")
    }

    /// 测试通知：seconds 秒后触发
    @objc public static func scheduleTestNotification(seconds: Int) {
        let date = Date().addingTimeInterval(TimeInterval(seconds))
        let extra: [String: Any] = [
            "planId": "test",
            "slotId": "test",
            "dayIndex": 0,
            "planName": "测试计划",
            "task": "这是测试提醒",
        ]

        if #available(iOS 26.0, *) {
            do {
                try AlarmKitManager.shared.scheduleAlarm(
                    planId: "test",
                    slotId: "test",
                    dayIndex: 0,
                    at: date,
                    planName: "测试计划",
                    task: "这是测试提醒"
                )
                print("[ScheduleManager] test alarm scheduled via AlarmKit")
                return
            } catch {
                print("[ScheduleManager] AlarmKit test failed: \(error)")
            }
        }

        scheduleNotification(id: 987654321, title: "测试通知", body: "《晓》提醒链路正常", at: date, extra: extra)
    }
}