import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { uploadFile, getPublicUrl, BUCKETS } from '../config/supabase';

/**
 * 갤러리에서 사진 선택
 */
export async function pickPhoto(): Promise<string | null> {
  try {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return null;
    return result.assets[0].uri;
  } catch {
    return null;
  }
}

/**
 * 카메라로 사진 촬영 (얼굴 인증용)
 */
export async function takePhoto(): Promise<string | null> {
  try {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return null;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return null;
    return result.assets[0].uri;
  } catch {
    return null;
  }
}

/**
 * 사진을 Supabase Storage에 업로드
 */
export async function uploadPhoto(userId: string, localUri: string, index: number): Promise<string> {
  const response = await fetch(localUri);
  const blob = await response.blob();
  const path = `${userId}/photo_${index}_${Date.now()}.jpg`;
  await uploadFile(BUCKETS.PHOTOS, path, blob, 'image/jpeg');
  return path;
}

/**
 * Storage 경로 → 공개 URL
 */
export function getPhotoUrl(path: string): string {
  return getPublicUrl(BUCKETS.PHOTOS, path);
}
