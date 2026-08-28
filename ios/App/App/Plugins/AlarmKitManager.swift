import Foundation
import AlarmKit

/// AlarmKit 管理器：iOS 26+ 系统级闹钟调度。
/// 实现全屏锁屏显示、无视静音/专注模式、持续震动、自定义按钮回调。
@available(iOS 26.0, *)
@objc public class AlarmKitManager: NSObject {

    @objc public static let shared = AlarmKitManager()

    private let alarmManager = AlarmManager.shared

    private override init() {}

    /// 请求 AlarmKit 授权
    @objc public func requestAuthorization() async -> Bool {
        do {
            return try await alarmManager.requestAuthorization()
        } catch {
            print("[AlarmKitManager] 授权失败: \(error)")
            return false
        }
    }

    /// 调度一个计划闹钟
    /// - Parameters:
    ///   - planId: 计划 ID
    ///   - slotId: 时间段 ID
    ///   - dayIndex: 第几天
    ///   - at: 触发时间
    ///   - planName: 计划名称（显示在闹钟标题）
    ///   - task: 任务内容（显示在闹钟正文）
    @objc public func scheduleAlarm(
        planId: String,
        slotId: String,
        dayIndex: Int,
        at date: Date,
        planName: String,
        task: String
    ) throws {
        // 构造唯一标识符
        let alarmId = "\(planId)|\(dayIndex)|\(slotId)"

        // 先取消已有的同名闹钟
        let existing = alarmManager.alarms.first { $0.id == alarmId }
        if let existing = existing {
            alarmManager.remove(existing)
        }

        // 创建 App Intent 按钮
        let completeIntent = MarkCompleteIntent(planId: planId, slotId: slotId, dayIndex: dayIndex)

        // 创建闹钟
        let alarm = Alarm(
            id: alarmId,
            trigger: .absolute(date),
            presentation: .alert(
                title: planName,
                body: task.isEmpty ? "时间到，开始执行计划" : task,
                stopButtonLabel: "取消",
                actionButtons: [
                    .init(label: "我已完成", intent: completeIntent),
                ]
            )
        )

        alarmManager.add(alarm)
        print("[AlarmKitManager] 闹钟已调度: id=\(alarmId) at=\(date)")
    }

    /// 取消指定计划的闹钟
    @objc public func cancelAlarm(planId: String, slotId: String, dayIndex: Int) {
        let alarmId = "\(planId)|\(dayIndex)|\(slotId)"
        if let alarm = alarmManager.alarms.first(where: { $0.id == alarmId }) {
            alarmManager.remove(alarm)
            print("[AlarmKitManager] 闹钟已取消: \(alarmId)")
        }
    }

    /// 取消所有闹钟
    @objc public func cancelAllAlarms() {
        alarmManager.removeAll()
        print("[AlarmKitManager] 所有闹钟已取消")
    }

    /// 获取当前已调度的闹钟数量
    @objc public var scheduledCount: Int {
        return alarmManager.alarms.count
    }
}