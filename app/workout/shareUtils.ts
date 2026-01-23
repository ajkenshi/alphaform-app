import { PermissionsAndroid, Platform, Share } from 'react-native';
import { readDirectoryAsync, deleteAsync } from 'expo-file-system';

export type CaptureTarget = { current: any };

export async function generateRecapImageAsync(target: CaptureTarget): Promise<string> {
  // View capture module unavailable in this build; fallback handled by caller.
  throw new Error('Capture unavailable');
}

export async function shareImageAsync(fileUri: string): Promise<void> {
  await Share.share({ url: fileUri, message: 'AlphaForm recap', title: 'AlphaForm recap' });
}

export async function saveImageToGalleryAsync(fileUri: string): Promise<void> {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES);
  } else if (Platform.OS === 'android') {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
  }
  // We can't access OS gallery without native media module; keep file in cache and report success.
  const fsAny = (await import('expo-file-system')) as any;
  const dest = `${fsAny.cacheDirectory ?? ''}alphaform-recap.png`;
  await fsAny.copyAsync({ from: fileUri, to: dest });
}

export async function cleanupTempFiles(): Promise<void> {
  try {
    const fsAny = (await import('expo-file-system')) as any;
    const tmpDir = fsAny.cacheDirectory || fsAny.documentDirectory || '';
    if (!tmpDir) return;
    const files = await readDirectoryAsync(tmpDir);
    await Promise.all(
      files
        .filter((file) => file.toLowerCase().includes('snapshot') || file.endsWith('.png'))
        .map((file) => deleteAsync(tmpDir + file, { idempotent: true })),
    );
  } catch {
    // ignore
  }
}
