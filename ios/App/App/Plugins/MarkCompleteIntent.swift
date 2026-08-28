import AppIntents

/// AlarmKit 闹钟"我已完成"按钮回调。
/// 用户点击按钮后，将确认记录写入 UserDefaults，
/// 与 Android ReminderActivity.confirm() 保持相同数据格式（xiao_pending_confirms）。
@available(iOS 26.0, *)
struct MarkCompleteIntent: AppIntent {
    static let title: LocalizedStringResource = "我已完成"

    @Parameter(title: "计划 ID")
    var planId: String

    @Parameter(title: "时间段 ID")
    var slotId: String

    @Parameter(title: "第几天")
    var dayIndex: Int

    init() {
        self.planId = ""
        self.slotId = ""
        self.dayIndex = 0
    }

    init(planId: String, slotId: String, dayIndex: Int) {
        self.planId = planId
        self.slotId = slotId
        self.dayIndex = dayIndex
    }

    func perform() async throws -> some IntentResult {
        let confirmedAt = Int64(Date().timeIntervalSince1970 * 1000)
        let entry: [String: Any] = [
            "planId": planId,
            "slotId": slotId,
            "dayIndex": dayIndex,
            "confirmedAt": confirmedAt,
        ]

        let defaults = UserDefaults.standard
        var arr: [[String: Any]] = []
        if let existing = defaults.string(forKey: "xiao_pending_confirms"),
           let data = existing.data(using: .utf8),
           let parsed = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] {
            arr = parsed
        }
        arr.append(entry)
        // 只保留最近 50 条，避免无限增长
        while arr.count > 50 { arr.removeFirst() }
        if let data = try? JSONSerialization.data(withJSONObject: arr),
           let json = String(data: data, encoding: .utf8) {
            defaults.set(json, forKey: "xiao_pending_confirms")
        }

        return .result()
    }
}