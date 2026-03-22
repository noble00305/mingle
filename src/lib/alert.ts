import { Alert, Platform } from 'react-native';

interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

/**
 * 크로스플랫폼 alert (웹 + 네이티브 모두 동작)
 */
export function alert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  // 웹: confirm/alert 사용
  if (!buttons || buttons.length <= 1) {
    window.alert(message ? `${title}\n\n${message}` : title);
    buttons?.[0]?.onPress?.();
    return;
  }

  // 버튼이 2개 이상이면 confirm
  const confirmed = window.confirm(message ? `${title}\n\n${message}` : title);
  if (confirmed) {
    const actionBtn = buttons.find(b => b.style !== 'cancel') || buttons[1];
    actionBtn?.onPress?.();
  } else {
    const cancelBtn = buttons.find(b => b.style === 'cancel');
    cancelBtn?.onPress?.();
  }
}
