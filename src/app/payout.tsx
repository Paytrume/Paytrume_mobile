import { usePayout } from '@/hooks/use-payout';
import { useSettings } from '@/hooks/use-settings';
import { theme } from '@/theme';
import { Stack, useRouter } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../components/typography/Text';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { SegmentedControl } from '../components/ui/SegmentedControl';

type ConfirmMethod = 'Email Code' | 'Password';

const getErrorMessage = (err: unknown, fallback: string): string => {
  const apiMessage = (err as any)?.response?.data?.message;
  if (typeof apiMessage === 'string' && apiMessage) return apiMessage;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

const getErrorStatus = (err: unknown): number | undefined => {
  const status = (err as any)?.response?.status;
  return typeof status === 'number' ? status : undefined;
};

// The payout endpoint answers 401 with data.mfa_required when the account
// has two-factor authentication enabled but no (valid) mfa_code was sent.
const isMfaRequiredError = (err: unknown): boolean => !!(err as any)?.response?.data?.data?.mfa_required;

// Honest failure text for this screen. The server's MFA endpoints fail
// closed with 503 while no field-encryption key is configured on it, so a
// 503 must read as "verification is not available yet" — never as success
// and never as a vague failure the user cannot act on.
const getServerErrorMessage = (err: unknown, fallback: string): string => {
  if (getErrorStatus(err) === 503) {
    return 'Payout verification is not available yet. The server refused the request (503), so this withdrawal was not submitted. Please try again later.';
  }
  return getErrorMessage(err, fallback);
};

export default function PayoutPage() {
  const router = useRouter();
  const { balance, payoutDestinations, getSellerBalance, getPayoutDestinations, requestPayout, requestPayoutCode } = usePayout();
  const { mfaStatus, fetchMfaStatus } = useSettings();

  const [amount, setAmount] = useState('');
  const [selectedDestId, setSelectedDestId] = useState<string | null>(null);
  const [method, setMethod] = useState<ConfirmMethod>('Email Code');
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Two-factor (authenticator app) confirmation. Shown when the account
  // has MFA enabled, and also revealed if the server answers a payout
  // attempt with mfa_required, so the form can never dead-end on it.
  const [mfaCode, setMfaCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    getSellerBalance().catch(() => {});
    getPayoutDestinations().catch(() => {});
    fetchMfaStatus().catch(() => {});
  }, [getSellerBalance, getPayoutDestinations, fetchMfaStatus]);

  const parsedAmount = Number(amount);
  const hasValidAmount = amount.trim() !== '' && !Number.isNaN(parsedAmount) && parsedAmount > 0;
  // When MFA is enabled the server requires mfa_code on top of the email
  // code / password confirmation — never instead of it.
  const mfaEnabled = !!mfaStatus?.enabled || mfaRequired;
  const cleanedMfaCode = mfaCode.trim().toLowerCase();
  const canSubmit =
    hasValidAmount &&
    !!selectedDestId &&
    !submitting &&
    (!mfaEnabled || cleanedMfaCode.length > 0) &&
    (method === 'Password' ? password.length > 0 : codeSent && otp.trim().length === 6);

  // The emailed code is bound server-side to the amount + destination it was
  // issued for, so changing either invalidates it — force a fresh code.
  const invalidateCode = () => {
    if (codeSent) {
      setCodeSent(false);
      setOtp('');
    }
  };

  const handleAmountChange = (text: string) => {
    setAmount(text.replace(/[^0-9]/g, ''));
    invalidateCode();
  };

  const handleSelectDestination = (id: string) => {
    if (id !== selectedDestId) {
      setSelectedDestId(id);
      invalidateCode();
    }
  };

  const handleSendCode = async () => {
    if (!hasValidAmount) {
      Alert.alert('Error', 'Enter a valid withdrawal amount');
      return;
    }
    if (!selectedDestId) {
      Alert.alert('Error', 'Select a payout destination');
      return;
    }
    setSendingCode(true);
    setServerError(null);
    try {
      const response = await requestPayoutCode({ amount: parsedAmount, dest_id: selectedDestId });
      setCodeSent(true);
      setOtp('');
      Alert.alert('Code Sent', response?.message || 'A confirmation code has been sent to your account email.');
    } catch (err) {
      const message = getServerErrorMessage(err, 'Failed to send confirmation code. Please try again.');
      setServerError(message);
      Alert.alert('Error', message);
    } finally {
      setSendingCode(false);
    }
  };

  const handleConfirm = async () => {
    if (!hasValidAmount || !selectedDestId) {
      Alert.alert('Error', 'Enter an amount and select a payout destination');
      return;
    }
    setSubmitting(true);
    setServerError(null);
    try {
      // mfa_code is only sent when the account uses two-factor
      // authentication; the field name matches the payout endpoint.
      const mfaFields = mfaEnabled ? { mfa_code: cleanedMfaCode } : {};
      if (method === 'Email Code') {
        await requestPayout({ amount: parsedAmount, dest_id: selectedDestId, otp: otp.trim(), ...mfaFields });
      } else {
        await requestPayout({ amount: parsedAmount, dest_id: selectedDestId, password, ...mfaFields });
      }
      Alert.alert('Success', 'Withdrawal requested successfully', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (err) {
      // If the server says an authenticator code is required, reveal the
      // field so the user can enter it and retry — no dead end.
      if (isMfaRequiredError(err)) {
        setMfaRequired(true);
      }
      const message = getServerErrorMessage(err, 'Failed to request withdrawal. Please try again.');
      setServerError(message);
      Alert.alert('Error', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: 'Request Withdrawal',
          headerTintColor: theme.colors.primary,
          headerStyle: styles.headBg,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
              <ChevronLeft size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView style={styles.content} keyboardShouldPersistTaps='handled' showsVerticalScrollIndicator={false}>
        {balance && (
          <Text variant='small' color={theme.colors.text.secondary} style={styles.balanceText}>
            Available balance: ₦{Number(balance.available_balance ?? balance.balance ?? 0).toLocaleString()}
          </Text>
        )}

        <Input label='Amount (₦)' value={amount} onChangeText={handleAmountChange} placeholder='Enter amount' keyboardType='numeric' />

        <Text variant='body' style={styles.label}>
          Payout Destination
        </Text>
        {payoutDestinations.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text variant='body' color={theme.colors.text.secondary}>
              You have no payout destinations yet.
            </Text>
            <Button title='Add a bank account' onPress={() => router.push('/(profile)/payment-methods')} style={styles.emptyButton} />
          </View>
        ) : (
          payoutDestinations.map((dest) => {
            const selected = dest._id === selectedDestId;
            return (
              <TouchableOpacity key={dest._id} style={[styles.destRow, selected && styles.destRowSelected]} onPress={() => handleSelectDestination(dest._id)}>
                <View style={styles.destInfo}>
                  <Text variant='body' style={styles.destBank}>
                    {dest.bank_name}
                  </Text>
                  <Text variant='small' color={theme.colors.text.secondary}>
                    {dest.account_number} · {dest.account_name}
                  </Text>
                </View>
                {selected && <Check size={20} color={theme.colors.primary} />}
              </TouchableOpacity>
            );
          })
        )}

        <Text variant='body' style={styles.label}>
          Confirm With
        </Text>
        <SegmentedControl options={['Email Code', 'Password']} value={method} onChange={(val) => setMethod(val as ConfirmMethod)} />

        {method === 'Email Code' ? (
          <>
            {!codeSent ? (
              <Button title='Send Code' onPress={handleSendCode} loading={sendingCode} disabled={!hasValidAmount || !selectedDestId} style={styles.actionButton} />
            ) : (
              <>
                <Text variant='small' color={theme.colors.text.secondary} style={styles.hint}>
                  Enter the 6-digit code sent to your account email. It expires in 10 minutes and is tied to this amount and destination.
                </Text>
                <Input label='Confirmation Code' value={otp} onChangeText={(text) => setOtp(text.replace(/[^0-9]/g, '').slice(0, 6))} placeholder='Enter 6-digit code' keyboardType='numeric' />
                <TouchableOpacity onPress={handleSendCode} disabled={sendingCode} style={styles.resendRow}>
                  {sendingCode ? (
                    <ActivityIndicator size='small' color={theme.colors.primary} />
                  ) : (
                    <Text variant='small' color={theme.colors.primary}>
                      Resend code
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </>
        ) : (
          <Input
            label='Account Password'
            value={password}
            onChangeText={setPassword}
            placeholder='Enter your password'
            secureTextEntry={!showPassword}
            showPasswordToggle
            isPasswordVisible={showPassword}
            onPasswordToggle={() => setShowPassword((prev) => !prev)}
            autoCapitalize='none'
          />
        )}

        {mfaEnabled && (
          <>
            <Text variant='body' style={styles.label}>
              Two-Factor Authentication
            </Text>
            <Text variant='small' color={theme.colors.text.secondary} style={styles.hint}>
              Enter the 6-digit code from your authenticator app to confirm this payout. You can also use one of your recovery codes.
            </Text>
            <Input
              label='Authentication code'
              value={mfaCode}
              onChangeText={setMfaCode}
              placeholder='123456'
              keyboardType='default'
              autoCapitalize='none'
            />
          </>
        )}

        {serverError && (
          <View style={styles.errorBox}>
            <Text variant='body' color={theme.colors.state.error}>
              {serverError}
            </Text>
          </View>
        )}

        <Button title='Confirm Withdrawal' onPress={handleConfirm} loading={submitting} disabled={!canSubmit} style={styles.actionButton} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  headBg: {
    backgroundColor: theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
  },
  headerButton: {
    marginLeft: 8,
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  balanceText: {
    marginBottom: 16,
  },
  label: {
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  destRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
    backgroundColor: theme.colors.background.secondary,
  },
  destRowSelected: {
    borderColor: theme.colors.primary,
  },
  destInfo: {
    flex: 1,
  },
  destBank: {
    fontWeight: '600',
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    borderRadius: 8,
    padding: 16,
    backgroundColor: theme.colors.background.secondary,
  },
  emptyButton: {
    marginTop: 12,
  },
  hint: {
    marginBottom: 12,
  },
  errorBox: {
    borderWidth: 1,
    borderColor: theme.colors.state.error,
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
    backgroundColor: theme.colors.background.secondary,
  },
  resendRow: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    marginBottom: 8,
  },
  actionButton: {
    marginTop: 24,
  },
});
