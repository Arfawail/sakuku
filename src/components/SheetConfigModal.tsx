import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { X, RefreshCw } from 'lucide-react-native';
import { COLORS } from '../constans/theme';

interface Props {
  visible: boolean;
  currentUrl: string;
  onClose: () => void;
  onSaveUrl: (url: string) => void;
  onSyncNow: () => void;
}

export const SheetConfigModal: React.FC<Props> = ({
  visible,
  currentUrl,
  onClose,
  onSaveUrl,
  onSyncNow,
}) => {
  const [urlInput, setUrlInput] = useState(currentUrl);

  useEffect(() => {
    setUrlInput(currentUrl);
  }, [currentUrl]);

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Sinkronisasi Google Sheets</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.desc}>
            Tempelkan URL Web App dari Google Apps Script Anda untuk menyinkronkan data secara real-time di semua perangkat.
          </Text>

          <TextInput
            style={styles.input}
            placeholder="https://script.google.com/macros/s/.../exec"
            value={urlInput}
            onChangeText={setUrlInput}
            autoCapitalize="none"
          />

          <TouchableOpacity
            onPress={() => {
              onSaveUrl(urlInput);
              onClose();
            }}
            style={styles.saveBtn}
          >
            <Text style={styles.saveText}>Simpan & Hubungkan</Text>
          </TouchableOpacity>

          {currentUrl ? (
            <TouchableOpacity
              onPress={() => {
                onSyncNow();
                onClose();
              }}
              style={styles.syncBtn}
            >
              <RefreshCw size={15} color={COLORS.emerald} />
              <Text style={styles.syncText}>Tarik Data Terbaru Sekarang</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 22,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  desc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 12,
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  saveBtn: {
    backgroundColor: COLORS.textPrimary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
  },
  syncBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 10,
  },
  syncText: {
    color: COLORS.emerald,
    fontWeight: '700',
    fontSize: 13,
  },
});