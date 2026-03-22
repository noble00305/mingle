import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import { uploadFile, BUCKETS } from '../config/supabase';

let recording: Audio.Recording | null = null;

/**
 * 마이크 권한 요청
 */
export async function requestMicPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  const { granted } = await Audio.requestPermissionsAsync();
  return granted;
}

/**
 * 녹음 시작
 */
export async function startRecording(): Promise<boolean> {
  try {
    const granted = await requestMicPermission();
    if (!granted) return false;

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    const { recording: rec } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    );
    recording = rec;
    return true;
  } catch {
    return false;
  }
}

/**
 * 녹음 중지 → 로컬 URI 반환
 */
export async function stopRecording(): Promise<string | null> {
  try {
    if (!recording) return null;
    await recording.stopAndUnloadAsync();
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    const uri = recording.getURI();
    recording = null;
    return uri;
  } catch {
    recording = null;
    return null;
  }
}

/**
 * 음성 파일을 Supabase Storage에 업로드
 */
export async function uploadVoice(userId: string, localUri: string): Promise<string> {
  const response = await fetch(localUri);
  const blob = await response.blob();
  const path = `${userId}/voice_${Date.now()}.m4a`;
  await uploadFile(BUCKETS.VOICE, path, blob, 'audio/m4a');
  return path;
}

/**
 * 음성 파일 재생
 */
export async function playSound(uri: string): Promise<Audio.Sound> {
  const { sound } = await Audio.Sound.createAsync({ uri });
  await sound.playAsync();
  return sound;
}
