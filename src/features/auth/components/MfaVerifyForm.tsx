import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../../components/typography/Text';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useAuthStore } from '../../../store/auth.store';
import { theme } from '../../../theme';

/**
 * Second step of login for accounts with two-factor authentication
 * enabled. The login screen kept the credentials in the auth store
 * (pendingMfa); this screen re-submits them with the code from the
 * user's authenticator app — or one of their recovery codes.
 */
export const MfaVerifyForm: React.FC = () => {
  const router = useRouter();
  const { loginSeller, pendingMfa, setPendingMfa, loading } = useAuthStore();
  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const backToLogin = () => {
    setPendingMfa(null);
    router.replace('/(auth)/login');
  };

  const onSubmit = async () => {
    if (!pendingMfa) {
      backToLogin();
      return;
    }
    const cleaned = code.trim().toLowerCase();
    if (!cleaned) {
      setErrorMessage('Enter the code from your authenticator app');
      return;
    }
    setErrorMessage(null);
    try {
      await loginSeller({ ...pendingMfa, mfa_code: cleaned });
      router.replace('/(tabs)');
    } catch (err: any) {
      if (err?.code === 'MFA_REQUIRED') {
        // Wrong code — the account still wants a valid one. After too
        // many failures the server locks attempts for a few minutes and
        // answers 429, which carries the lock message instead.
        setErrorMessage(err?.status === 429 ? err.message : 'That code did not work. Check your authenticator app and try again.');
      } else {
        setErrorMessage(err?.message || 'Something went wrong. Please try again.');
      }
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps='handled'>
        <View style={styles.headerContainer}>
          <Text variant='h1' style={styles.title}>
            Two-factor authentication
          </Text>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.subtitle}>
            Enter the 6-digit code from your authenticator app. You can also use one of your recovery codes.
          </Text>
        </View>

        <View style={styles.formContainer}>
          <Input
            label='Authentication code'
            value={code}
            onChangeText={setCode}
            placeholder='123456'
            keyboardType='default'
            autoCapitalize='none'
            error={errorMessage || undefined}
          />
          <Button title='Verify and log in' onPress={onSubmit} loading={loading} disabled={!code.trim()} style={styles.button} />
          <Button title='Back to login' onPress={backToLogin} variant='secondary' style={styles.button} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContainer: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  headerContainer: { marginBottom: 32 },
  title: { marginBottom: 8 },
  subtitle: {},
  formContainer: { gap: 16 },
  button: { marginTop: 8 },
});
