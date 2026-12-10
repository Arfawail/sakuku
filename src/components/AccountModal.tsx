import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ExternalLink, LogIn, LogOut, RefreshCw } from 'lucide-react-native';
import { COLORS } from '../constans/theme';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { googleSheetService } from '../services/googleSheetService';
import { authService } from '../services/authService';
import { formatTimeAgo } from '../utils/formatter';
import { ModalShell } from './ModalShell';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export const Avatar: React.FC<{ name?: string | null; uri?: string | null; size?: number }> = ({
  name,
  uri,
  size = 36,
}) =>
  uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  ) : (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: COLORS.skyLight,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: COLORS.sky, fontWeight: '800', fontSize: size * 0.42 }}>
        {(name ?? '?').trim().charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );

export const AccountModal: React.FC<Props> = ({ visible, onClose }) => {
  const { user, isBusy, error, signIn, clearError, available } = useAuth();
  const {
    syncStatus,
    syncError,
    lastSyncedAt,
    spreadsheetId,
    pendingCount,
    syncNow,
    signOutAndClear,
  } = useFinance();

  const handleSignOut = () => {
    const warn =
      pendingCount > 0
        ? `\n\nPerhatian: ${pendingCount} perubahan belum tersinkron dan akan hilang jika Anda keluar sekarang.`
        : '';
    Alert.alert(
      'Keluar dari akun Google?',
      `Data di Google Sheets tetap aman. Data di perangkat ini akan dihapus dan dimuat ulang saat Anda masuk kembali.${warn}`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            await signOutAndClear();
            onClose();
          },
        },
      ]
    );
  };

  const statusLine =
    syncStatus === 'syncing'
      ? 'Sedang sinkron…'
      : syncStatus === 'connected'
      ? `Tersinkron • ${formatTimeAgo(lastSyncedAt)}`
      : syncStatus === 'error'
      ? syncError ?? 'Gagal sinkron'
      : '';

  return (
    <ModalShell
      visible={visible}
      title={user ? 'Akun & Sinkronisasi' : 'Masuk dengan Google'}
      onClose={() => {
        clearError();
        onClose();
      }}
    >
      {!user ? (
        <>
          <Text style={styles.desc}>
            Masuk agar catatan tersimpan otomatis di Google Sheets milik Anda dan
            tersinkron di semua perangkat. Aplikasi hanya dapat mengakses
            spreadsheet yang dibuatnya sendiri, bukan file Drive Anda yang lain.
          </Text>
          <Text style={styles.desc}>
            Tanpa masuk, data tetap tersimpan di perangkat ini.
          </Text>

          {!available ? (
            <Text style={styles.warn}>
              Login Google belum bisa dipakai di Expo Go. Gunakan development
              build (eas build --profile development).
            </Text>
          ) : authService.missingConfig ? (
            <Text style={styles.warn}>
              EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID belum diisi. Lihat .env.example.
            </Text>
          ) : null}
          {error ? <Text style={styles.warn}>{error}</Text> : null}

          <TouchableOpacity
            onPress={signIn}
            disabled={isBusy || !available}
            style={[styles.primaryBtn, (isBusy || !available) && { opacity: 0.55 }]}
          >
            {isBusy ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <LogIn size={16} color="#FFF" />
                <Text style={styles.primaryText}>Masuk dengan Google</Text>
              </>
            )}
          </TouchableOpacity>
        </>
      ) : (
        <>
          <View style={styles.profile}>
            <Avatar name={user.name ?? user.email} uri={user.photo} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {user.name ?? user.email}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {user.email}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBox,
              syncStatus === 'error' && { backgroundColor: COLORS.roseLight },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: syncStatus === 'error' ? COLORS.rose : COLORS.emerald },
              ]}
            >
              {statusLine}
            </Text>
            {pendingCount > 0 ? (
              <Text style={styles.pending}>{pendingCount} perubahan menunggu dikirim</Text>
            ) : null}
          </View>

          <TouchableOpacity onPress={syncNow} style={styles.rowBtn}>
            <RefreshCw size={16} color={COLORS.emerald} />
            <Text style={[styles.rowText, { color: COLORS.emerald }]}>Sinkronkan sekarang</Text>
          </TouchableOpacity>

          {spreadsheetId ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(googleSheetService.sheetUrl(spreadsheetId))}
              style={styles.rowBtn}
            >
              <ExternalLink size={16} color={COLORS.sky} />
              <Text style={[styles.rowText, { color: COLORS.sky }]}>Buka di Google Sheets</Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity onPress={handleSignOut} style={styles.rowBtn}>
            <LogOut size={16} color={COLORS.rose} />
            <Text style={[styles.rowText, { color: COLORS.rose }]}>Keluar</Text>
          </TouchableOpacity>
        </>
      )}
    </ModalShell>
  );
};

const styles = StyleSheet.create({
  desc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 10 },
  warn: {
    fontSize: 12,
    color: COLORS.rose,
    backgroundColor: COLORS.roseLight,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
    lineHeight: 17,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.textPrimary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
    minHeight: 48,
  },
  primaryText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  email: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  statusBox: {
    backgroundColor: COLORS.emeraldLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 2,
  },
  statusText: { fontSize: 12, fontWeight: '700', lineHeight: 17 },
  pending: { fontSize: 11, color: COLORS.textSecondary },
  rowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    minHeight: 48,
  },
  rowText: { fontSize: 14, fontWeight: '700' },
});
