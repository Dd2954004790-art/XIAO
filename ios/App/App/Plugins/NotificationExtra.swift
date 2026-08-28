import Foundation

/// 通知额外数据，与 Android NotificationExtra.java 格式一致。
/// 用于通知点击路由、AlarmKit 回调、UserDefaults 持久化。
@objc public class NotificationExtra: NSObject, Codable {
    @objc public var planId: String
    @objc public var slotId: String
    @objc public var dayIndex: Int
    @objc public var planName: String
    @objc public var task: String
    @objc public var startTime: String?
    @objc public var endTime: String?

    @objc public init(planId: String, slotId: String, dayIndex: Int, planName: String, task: String, startTime: String?, endTime: String?) {
        self.planId = planId
        self.slotId = slotId
        self.dayIndex = dayIndex
        self.planName = planName
        self.task = task
        self.startTime = startTime
        self.endTime = endTime
    }

    /// 转换为 JS 可序列化的字典（供 Capacitor 插件回传）
    @objc public func toJSObject() -> [String: Any] {
        var dict: [String: Any] = [
            "planId": planId,
            "slotId": slotId,
            "dayIndex": dayIndex,
            "planName": planName,
            "task": task,
        ]
        if let startTime = startTime { dict["startTime"] = startTime }
        if let endTime = endTime { dict["endTime"] = endTime }
        return dict
    }

    /// 从 UserDefaults JSON 反序列化
    @objc public static func fromJSON(_ data: Data) -> NotificationExtra? {
        let decoder = JSONDecoder()
        return try? decoder.decode(NotificationExtra.self, from: data)
    }

    /// 序列化为 JSON Data
    @objc public func toJSON() -> Data? {
        let encoder = JSONEncoder()
        return try? encoder.encode(self)
    }
}