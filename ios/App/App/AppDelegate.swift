import UIKit
import Capacitor
import UserNotifications
import BackgroundTasks

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // 注册通知中心代理
        UNUserNotificationCenter.current().delegate = self

        // 注册通知分类
        let category = UNNotificationCategory(
            identifier: "xiao_alarm",
            actions: [],
            intentIdentifiers: [],
            options: [.customDismissAction]
        )
        UNUserNotificationCenter.current().setNotificationCategories([category])

        // 注册 BGTaskScheduler
        if #available(iOS 13.0, *) {
            BGTaskScheduler.shared.register(forTaskWithIdentifier: "com.xiao.plan.rebuild", using: nil) { task in
                self.handleRebuildTask(task as! BGAppRefreshTask)
            }
        }

        return true
    }

    // MARK: - UNUserNotificationCenterDelegate

    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        // 前台也显示通知（横幅 + 声音 + 角标）
        if #available(iOS 14.0, *) {
            completionHandler([.banner, .sound, .badge])
        } else {
            completionHandler([.alert, .sound, .badge])
        }
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        let userInfo = response.notification.request.content.userInfo
        if let planId = userInfo["planId"] as? String,
           let slotId = userInfo["slotId"] as? String {
            let dayIndex = userInfo["dayIndex"] as? Int ?? 0
            let planName = userInfo["planName"] as? String ?? ""
            let task = userInfo["task"] as? String ?? ""
            let startTime = userInfo["startTime"] as? String
            let endTime = userInfo["endTime"] as? String

            let extra = NotificationExtra(
                planId: planId,
                slotId: slotId,
                dayIndex: dayIndex,
                planName: planName,
                task: task,
                startTime: startTime,
                endTime: endTime
            )
            XiaoNotificationPlugin.setPendingTap(extra)
        }
        completionHandler()
    }

    // MARK: - BGTaskScheduler

    func applicationDidEnterBackground(_ application: UIApplication) {
        if #available(iOS 13.0, *) {
            scheduleAppRefresh()
        }
    }

    @available(iOS 13.0, *)
    private func scheduleAppRefresh() {
        let request = BGAppRefreshTaskRequest(identifier: "com.xiao.plan.rebuild")
        request.earliestBeginDate = Date(timeIntervalSinceNow: 3600) // 最早 1 小时后
        do {
            try BGTaskScheduler.shared.submit(request)
        } catch {
            print("[AppDelegate] BGTaskScheduler submit failed: \(error)")
        }
    }

    @available(iOS 13.0, *)
    private func handleRebuildTask(_ task: BGAppRefreshTask) {
        ScheduleManager.rebuild()
        scheduleAppRefresh()
        task.setTaskCompleted(success: true)
    }

    // MARK: - 生命周期

    func applicationWillResignActive(_ application: UIApplication) {}

    func applicationWillEnterForeground(_ application: UIApplication) {}

    func applicationDidBecomeActive(_ application: UIApplication) {}

    func applicationWillTerminate(_ application: UIApplication) {}

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }
}