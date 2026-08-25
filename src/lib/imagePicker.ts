// 从相册选择背景图：Camera 选图 + Filesystem 持久化到应用数据目录。
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Directory, Filesystem } from '@capacitor/filesystem';
import type { BackgroundImage } from '@/types';

function genId() {
  return `bg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function pickGalleryBackground(): Promise<BackgroundImage | null> {
  try {
    const photo = await Camera.getPhoto({
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Photos,
      quality: 90,
    });
    if (!photo.dataUrl) return null;

    const base64 = photo.dataUrl.split(',')[1] ?? '';
    const fileName = `${genId()}.jpeg`;
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64,
      directory: Directory.Data,
    });
    const uri = Capacitor.convertFileSrc(saved.uri);
    return { id: fileName, uri, source: 'gallery' };
  } catch (e) {
    console.warn('选择背景图失败', e);
    return null;
  }
}
