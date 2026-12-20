import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type PickResult = { ok: true; base64: string; uri: string } | { ok: false; reason: 'cancelled' | 'permission' | 'error' };

/** Longest side sent to the AI. Smaller images cost less and upload faster on mobile data. */
export const MAX_SIDE = 1024;

export function resizeTarget(width: number, height: number, max = MAX_SIDE): { width?: number; height?: number } | null {
  if (!width || !height || Math.max(width, height) <= max) return null;
  return width >= height ? { width: max } : { height: max };
}

export async function pickMealPhoto(source: 'camera' | 'gallery'): Promise<PickResult> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return { ok: false, reason: 'permission' };
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsEditing: false };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets?.[0]) return { ok: false, reason: 'cancelled' };
    const asset = res.assets[0];
    const ctx = ImageManipulator.manipulate(asset.uri);
    const size = resizeTarget(asset.width, asset.height);
    if (size) ctx.resize(size);
    const ref = await ctx.renderAsync();
    const out = await ref.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
    if (!out.base64) return { ok: false, reason: 'error' };
    return { ok: true, base64: out.base64.replace(/^data:image\/\w+;base64,/, ''), uri: out.uri };
  } catch {
    return { ok: false, reason: 'error' };
  }
}
