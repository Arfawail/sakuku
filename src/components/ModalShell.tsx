import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { COLORS } from '../constans/theme';
import { useLayout } from '../hooks/useLayout';

interface Props {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Wadah modal yang menyesuaikan layar:
 * - layar sempit  : bottom sheet
 * - layar lebar   : dialog di tengah (maks. 480px)
 * Isi bisa di-scroll sehingga tetap terpakai di HP landscape / keyboard terbuka.
 */
export const ModalShell: React.FC<Props> = ({ visible, title, onClose, children }) => {
  const { isWide, height } = useLayout();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isWide ? 'fade' : 'slide'}
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.overlay, isWide ? styles.overlayCenter : styles.overlayBottom]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Tutup"
        />
        <View
          style={[
            styles.sheet,
            isWide
              ? { width: '100%', maxWidth: 480, borderRadius: 24, maxHeight: height * 0.9 }
              : {
                  width: '100%',
                  borderTopLeftRadius: 28,
                  borderTopRightRadius: 28,
                  maxHeight: height * 0.92,
                  paddingBottom: insets.bottom,
                  paddingLeft: insets.left,
                  paddingRight: insets.right,
                },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={8}
              accessibilityLabel="Tutup"
            >
              <X size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)' },
  overlayBottom: { justifyContent: 'flex-end', alignItems: 'center' },
  overlayCenter: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  sheet: { backgroundColor: COLORS.surface },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 8,
  },
  title: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 22 },
});
