// 启动动画：深暖橙背景 → 浅暖橙，logo 弹性缩放，350ms 后交接到主界面。
import { useEffect } from 'react';
import { SplashScreen } from '@capacitor/splash-screen';
import { isNative } from '@/lib/notifications';

export function LaunchSplash({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    if (isNative) void SplashScreen.hide().catch(() => undefined);
    const t = setTimeout(onFinish, 350);
    return () => clearTimeout(t);
  }, [onFinish]);

  return (
    <div className="xiao-launch-bg fixed inset-0 z-[120] flex items-center justify-center">
      <div className="xiao-logo text-6xl font-bold">
        <span className="text-gradient">晓</span>
      </div>
    </div>
  );
}
