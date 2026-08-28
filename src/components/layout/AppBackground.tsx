// 主界面背景：用户背景图 + 晨曦光晕遮罩，保证文字清晰、整体通透温暖。
import { useSettingsStore } from '@/store/useSettingsStore';
import { resolveBackgroundUrl } from '@/lib/backgrounds';
import { Z } from '@/lib/layers';

export function AppBackground() {
  const settings = useSettingsStore((s) => s.settings);
  const background = useSettingsStore((s) =>
    s.getBackgroundById(s.settings.backgroundImageId),
  );

  return (
    <div className="pointer-events-none fixed inset-0 animate-fade-in" style={{ zIndex: Z.background }}>
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: resolveBackgroundUrl(background) }}
      />
      {/* 晨曦光晕：顶部暖光 + 底部柔和暗角（“晓”主题签名） */}
      <div className="xiao-dawn-glow absolute inset-0" />
      {settings.themeMode === 'dark' && <div className="absolute inset-0 bg-night-950/50" />}
    </div>
  );
}
