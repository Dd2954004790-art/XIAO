// 背景图资源解析：内置背景（public/assets 下）与相册背景（Capacitor Filesystem）。
import type { BackgroundImage } from '@/types';

/** 内置背景文件名（用户可在 public/assets 下直接替换同名文件） */
export const BUILTIN_BACKGROUNDS: { id: string; name: string; label: string }[] = [
  { id: 'builtin-default', name: 'background_default.png', label: '默认' },
  { id: 'builtin-1', name: 'background_1.jpg', label: '背景 1' },
  { id: 'builtin-2', name: 'background_2.jpg', label: '背景 2' },
  { id: 'builtin-3', name: 'background_3.jpg', label: '背景 3' },
  { id: 'builtin-4', name: 'background_4.jpg', label: '背景 4' },
  { id: 'builtin-5', name: 'background_5.jpg', label: '背景 5' },
];

/** 默认背景图（主界面初始背景） */
export const DEFAULT_BACKGROUND_ID = 'builtin-default';

/** 获取内置背景的资源路径 */
export function builtinAssetUrl(name: string): string {
  return `assets/${name}`;
}

/** 内置背景图对象 */
export function builtinBackground(id: string): BackgroundImage {
  const found = BUILTIN_BACKGROUNDS.find((b) => b.id === id) ?? BUILTIN_BACKGROUNDS[0];
  return {
    id: found.id,
    uri: builtinAssetUrl(found.name),
    source: 'builtin',
    builtinName: found.name,
  };
}

/** 将 Filesystem URI 转换为 WebView 可展示的 URL */
export function filesystemToUrl(uri: string): string {
  // Capacitor Filesystem 返回形如 file:///... 的 URI
  return uri;
}

/** 根据设置解析主界面背景 CSS url */
export function resolveBackgroundUrl(background: BackgroundImage | null | undefined): string {
  if (!background) return `url(${builtinAssetUrl('background_default.png')})`;
  return `url(${background.uri})`;
}
