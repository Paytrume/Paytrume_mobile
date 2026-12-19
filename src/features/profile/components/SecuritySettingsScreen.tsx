import * as Clipboard from 'expo-clipboard';
import { CheckCircle2, ShieldCheck, ShieldOff } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Text } from '../../../components/typography/Text';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useSettingsStore } from '../../../store/settings.store';
import { theme } from '../../../theme';
import { showErrorToast, showSuccessToast } from '../../../utils/toast';

type Flow = 'idle' | 'enrol' | 'recovery' | 'disable';

/**
 * Security Settings: two-factor authentication (authenticator app)
 * management. Opt-in per account. Enabling: password -> scan QR (or
 * type the manual key) -> confirm a live code -> save recovery codes.
 * Disabling requires the password and a current code.
 */
export const SecuritySettingsScreen: React.FC = () => {
  const { mfaStatus, mfaEnrolData, mfaRecoveryCodes, isLoading, error, fetchMfaStatus, enrolMfa, confirmMfa, disableMfa, clearMfaEnrol, clearMfaRecoveryCodes, clearError } = useSettingsStore();

  const [flow, setFlow] = useState<Flow>('idle');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchMfaStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (error) {
      showErrorToast(error, 'long');
      clearError();
    }
  }, [error, clearError]);

  const resetFlow = () => {
    setFlow('idle');
    setPassword('');
    setCode('');
    setCopied(false);
    clearMfaEnrol();
  };

  const startEnrol = async () => {
    if (!password) {
      showErrorToast('Enter your password to continue');
      return;
    }
    const data = await enrolMfa(password);
    if (data) {
      setPassword('');
      setFlow('enrol');
    }
  };

  const submitConfirm = async () => {
    const codes = await confirmMfa(code.trim());
    if (codes) {
      setCode('');
      setFlow('recovery');
      showSuccessToast('Two-factor authentication is on');
    }
  };

  const finishRecovery = () => {
    clearMfaRecoveryCodes();
    resetFlow();
    fetchMfaStatus();
  };

  const submitDisable = async () => {
    if (!password || !code.trim()) {
      showErrorToast('Enter your password and a current code');
      return;
    }
    const ok = await disableMfa(password, code.trim().toLowerCase());
    if (ok) {
      resetFlow();
      showSuccessToast('Two-factor authentication is off');
      fetchMfaStatus();
    }
  };

  const copySecret = async () => {
    if (mfaEnrolData?.secret) {
      await Clipboard.setStringAsync(mfaEnrolData.secret);
      setCopied(true);
    }
  };

  const enabled = mfaStatus?.enabled === true;
  const configured = mfaStatus?.configured !== false;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          {enabled ? <ShieldCheck size={28} color={theme.colors.state.success} /> : <ShieldOff size={28} color={theme.colors.text.secondary} />}
          <View style={styles.cardHeaderText}>
            <Text variant='h3'>Authenticator app</Text>
            <Text variant='body' color={enabled ? theme.colors.state.success : theme.colors.text.secondary}>
              {enabled ? 'On' : 'Off'}
            </Text>
          </View>
        </View>
        <Text variant='body' color={theme.colors.text.secondary} style={styles.description}>
          When this is on, logging in also asks for a 6-digit code from your authenticator app, and withdrawals ask for a code too. It is optional and you can turn it off here at any time.
        </Text>

        {!configured && (
          <Text variant='body' color={theme.colors.state.error} style={styles.description}>
            Two-factor authentication is not available on the server yet. Please try again later.
          </Text>
        )}

        {configured && !enabled && flow === 'idle' && (
          <View style={styles.section}>
            <Input label='Your password' value={password} onChangeText={setPassword} placeholder='Enter your password' secureTextEntry showPasswordToggle />
            <Button title='Set up authenticator app' onPress={startEnrol} loading={isLoading} disabled={!password} style={styles.button} />
          </View>
        )}

        {configured && flow === 'enrol' && mfaEnrolData && (
          <View style={styles.section}>
            <Text variant='body' style={styles.stepText}>
              1. Open your authenticator app and scan this code:
            </Text>
            <View style={styles.qrWrap}>
              <QRCode value={mfaEnrolData.otpauth_url} size={200} />
            </View>
            <Text variant='body' color={theme.colors.text.secondary} style={styles.stepText}>
              Or type this key into the app by hand:
            </Text>
            <TouchableOpacity onPress={copySecret} style={styles.secretBox}>
              <Text variant='body' style={styles.secretText}>
                {mfaEnrolData.secret_formatted}
              </Text>
              <Text variant='small' color={theme.colors.primary}>
                {copied ? 'Copied' : 'Tap to copy'}
              </Text>
            </TouchableOpacity>
            <Text variant='body' style={styles.stepText}>
              2. Enter the 6-digit code the app shows for Paytrume:
            </Text>
            <Input label='Code from the app' value={code} onChangeText={setCode} placeholder='123456' keyboardType='numeric' />
            <Button title='Confirm and turn on' onPress={submitConfirm} loading={isLoading} disabled={code.trim().length < 6} style={styles.button} />
            <Button title='Cancel setup' onPress={resetFlow} variant='secondary' style={styles.button} />
          </View>
        )}

        {flow === 'recovery' && mfaRecoveryCodes && (
          <View style={styles.section}>
            <View style={styles.recoveryHeader}>
              <CheckCircle2 size={22} color={theme.colors.state.success} />
              <Text variant='h3'>Save your recovery codes</Text>
            </View>
            <Text variant='body' color={theme.colors.text.secondary} style={styles.stepText}>
              If you lose your authenticator app, one of these codes can log you in instead. Each code works once. Keep them somewhere safe — they are shown only now.
            </Text>
            <View style={styles.codesBox}>
              {mfaRecoveryCodes.map((c) => (
                <Text key={c} variant='body' style={styles.codeText}>
                  {c}
                </Text>
              ))}
            </View>
            <Button title='I have saved my codes' onPress={finishRecovery} style={styles.button} />
          </View>
        )}

        {enabled && flow === 'idle' && (
          <Button title='Turn off two-factor authentication' onPress={() => setFlow('disable')} variant='secondary' style={styles.button} />
        )}

        {enabled && flow === 'disable' && (
          <View style={styles.section}>
            <Text variant='body' color={theme.colors.text.secondary} style={styles.stepText}>
              Enter your password and a current code (or a recovery code) to turn two-factor authentication off.
            </Text>
            <Input label='Your password' value={password} onChangeText={setPassword} placeholder='Enter your password' secureTextEntry showPasswordToggle />
            <Input label='Authentication code' value={code} onChangeText={setCode} placeholder='123456' autoCapitalize='none' />
            <Button title='Turn off' onPress={submitDisable} loading={isLoading} disabled={!password || !code.trim()} style={styles.button} />
            <Button title='Cancel' onPress={resetFlow} variant='secondary' style={styles.button} />
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background.primary },
  content: { padding: 20 },
  card: {
    backgroundColor: theme.colors.background.modal,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  cardHeaderText: { flex: 1 },
  description: { marginBottom: 8 },
  section: { marginTop: 12, gap: 12 },
  stepText: { lineHeight: 20 },
  qrWrap: { alignSelf: 'center', backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12 },
  secretBox: {
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.background.primary,
  },
  secretText: { letterSpacing: 1, textAlign: 'center' },
  recoveryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  codesBox: {
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    borderRadius: 8,
    padding: 16,
    gap: 6,
    backgroundColor: theme.colors.background.primary,
  },
  codeText: { letterSpacing: 2, textAlign: 'center' },
  button: { marginTop: 4 },
});
