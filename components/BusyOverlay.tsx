import { ActivityIndicator, Text, View } from 'react-native';

import { useTheme } from '../contexts/ThemeContext';

type Props = {
  label: string;
  dim?: boolean;
};

const BusyOverlay = ({ label, dim }: Props) => {
  const { theme } = useTheme();
  return (
    <View
      pointerEvents='auto'
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: dim ? 'rgba(0, 0, 0, 0.7)' : 'rgba(15,23,42,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
      }}
    >
      <View
        style={{
          paddingHorizontal: 24,
          paddingVertical: 20,
          borderRadius: 16,
          backgroundColor: theme.surface,
          alignItems: 'center',
          gap: 12,
        }}
      >
        <ActivityIndicator size='large' color={theme.primary} />
        <Text style={{ color: theme.text, fontSize: 16, fontWeight: '500' }}>{label}</Text>
      </View>
    </View>
  );
};

export default BusyOverlay;
