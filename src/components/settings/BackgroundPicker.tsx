// 背景图选择：内置背景 + 相册背景 + 从相册选择。
import { BUILTIN_BACKGROUNDS, builtinAssetUrl } from '@/lib/backgrounds';
import { useSettingsStore } from '@/store/useSettingsStore';
import { pickGalleryBackground } from '@/lib/imagePicker';
import { isNative } from '@/lib/notifications';

interface BackgroundPickerProps {
  target: 'main' | 'modal';
}

export function BackgroundPicker({ target }: BackgroundPickerProps) {
  const settings = useSettingsStore((s) => s.settings);
  const backgroundImages = useSettingsStore((s) => s.backgroundImages);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const addGalleryBackground = useSettingsStore((s) => s.addGalleryBackground);
  const removeGalleryBackground = useSettingsStore((s) => s.removeGalleryBackground);

  const field = target === 'main' ? 'backgroundImageId' : 'modalBackgroundImageId';
  const currentId = settings[field];

  const select = (id: string | null) => updateSettings({ [field]: id } as never);

  const pickFromGallery = async () => {
    const img = await pickGalleryBackground();
    if (img) {
      addGalleryBackground(img);
      select(img.id);
    }
  };

  return (
    <div>
      {/* 内置背景 */}
      <div className="grid grid-cols-3 gap-3">
        {BUILTIN_BACKGROUNDS.map((bg) => (
          <button
            key={bg.id}
            onClick={() => select(bg.id)}
            className={`relative aspect-[9/16] overflow-hidden rounded-2xl transition ${
              currentId === bg.id ? 'ring-2 ring-warm-500' : ''
            }`}
          >
            <img
              src={builtinAssetUrl(bg.name)}
              alt={bg.label}
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 bg-black/50 py-0.5 text-xs text-white">
              {bg.label}
            </span>
          </button>
        ))}
      </div>

      {/* 相册背景 */}
      {backgroundImages.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-medium text-slate-500">来自相册</p>
          <div className="grid grid-cols-3 gap-3">
            {backgroundImages.map((bg) => (
              <div key={bg.id} className="relative">
                <button
                  onClick={() => select(bg.id)}
                  className={`relative aspect-[9/16] w-full overflow-hidden rounded-2xl transition ${
                    currentId === bg.id ? 'ring-2 ring-warm-500' : ''
                  }`}
                >
                  <img src={bg.uri} alt="相册背景" className="h-full w-full object-cover" />
                </button>
                <button
                  onClick={() => removeGalleryBackground(bg.id)}
                  className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-xs text-white"
                  aria-label="删除背景"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={pickFromGallery}
        disabled={!isNative}
        className="mt-4 w-full rounded-2xl border-2 border-dashed border-warm-300 py-3 text-sm font-medium text-warm-500 disabled:opacity-50 dark:border-warm-700"
      >
        {isNative ? '+ 从手机相册选择' : '相册选择需在手机上使用'}
      </button>

      {target === 'modal' && (
        <button
          onClick={() => select(null)}
          className="mt-2 w-full rounded-2xl py-2 text-sm text-slate-400"
        >
          弹窗背景跟随主界面
        </button>
      )}
    </div>
  );
}
