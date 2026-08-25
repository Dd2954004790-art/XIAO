// 监听 App 前后台状态。
import { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { isNative } from '@/lib/notifications';

export function useAppState(): boolean {
  const [isForeground, setIsForeground] = useState(true);

  useEffect(() => {
    if (isNative) {
      App.addListener('appStateChange', (state) => {
        setIsForeground(state.isActive);
      });
      return;
    }
    const onVis = () => setIsForeground(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return isForeground;
}
