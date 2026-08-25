// 主界面背景：用户背景图 + 轻微柔光遮罩，保证文字清晰、整体通透温暖。
import { useSettingsStore } from '@/store/useSettingsStore';
import { resolveBackgroundUrl } from '@/lib/backgrounds';

export function AppBackground() {
  const settings = useSettingsStore((s) => s.settings);
  const background = useSettingsStore((s) =>
    s.getBackgroundById(s.settings.backgroundImageId),
  );

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 animate-fade-in">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: resolveBackgroundUrl(background) }}
      />
      {/* 顶部柔光 + 底部文字遮罩（比纯黑遮罩更通透） */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/40" />
      {settings.themeMode === 'dark' && <div className="absolute inset-0 bg-slate-950/40" />}
    </div>
  );
}
