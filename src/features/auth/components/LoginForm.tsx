import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import React, { useState } from 'react';
import { Controller } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../../../components/typography/Text';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { theme } from '../../../theme';
import { useLogin } from '../useLogin';

// no props needed for LoginForm

export const LoginForm: React.FC = () => {
  const router = useRouter();
  const { form, onSubmit, isLoading, error, keepSignedIn, setKeepSignedIn } = useLogin();
  const [passwordVisible, setPasswordVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { isValid },
  } = form;

  const handleRegisterPress = () => {
    router.push('/(auth)/register');
  };

  const handleForgotPasswordPress = () => {
    router.push('/(auth)/forgot-password');
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps='handled'>
        <View style={styles.headerContainer}>
          <Text variant='h1' style={styles.title}>
            Welcome Back
          </Text>
          <Text variant='body' color={theme.colors.text.secondary} style={styles.subtitle}>
            Enter your details to log into your account
          </Text>
        </View>

        <View style={styles.formContainer}>
          <Controller
            control={control}
            name='email'
            render={({ field: { onChange, onBlur, value }, fieldState: { error, isTouched } }) => (
              <Input
                label='Email address'
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder='Enter your email address'
                keyboardType='email-address'
                autoCapitalize='none'
                error={error?.message}
                touched={isTouched}
              />
            )}
          />

          <Controller
            control={control}
            name='password'
            render={({ field: { onChange, onBlur, value }, fieldState: { error, isTouched } }) => (
              <Input
                label='Password'
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder='Enter your password'
                secureTextEntry={!passwordVisible}
                error={error?.message}
                touched={isTouched}
                showPasswordToggle
                onPasswordToggle={() => setPasswordVisible(!passwordVisible)}
                isPasswordVisible={passwordVisible}
              />
            )}
          />

          <View style={styles.optionsRow}>
            {/* Keep me signed in (Anthony, 2026-12-25): the session
                persists on this device and the app reopens signed
                in. Unchecked, the sign-in lasts only while the app
                stays open. */}
            <TouchableOpacity
              onPress={() => setKeepSignedIn(!keepSignedIn)}
              style={styles.keepSignedInRow}
              accessibilityRole='checkbox'
              accessibilityState={{ checked: keepSignedIn }}
              accessibilityLabel='Keep me signed in'
            >
              <View style={[styles.checkbox, keepSignedIn && styles.checkboxChecked]}>{keepSignedIn && <Check size={14} color='#FFFFFF' />}</View>
              <Text variant='small' color={theme.colors.text.secondary}>
                Keep me signed in
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleForgotPasswordPress} style={styles.forgotPasswordLink}>
              <Text variant='small' color={theme.colors.primary}>
                Forgot password?
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <Button title={isLoading ? 'Signing in...' : 'Sign in'} onPress={handleSubmit(onSubmit)} style={styles.signInButton} disabled={!isValid || isLoading} loading={isLoading} />
          {error && (
            <Text variant='small' color={theme.colors.state.error} style={styles.errorMessage}>
              {error}
            </Text>
          )}
        </View>

        <View style={styles.footerContainer}>
          <TouchableOpacity onPress={handleRegisterPress} style={styles.registerLink}>
            <Text variant='body' color={theme.colors.text.secondary}>
              I don&apos;t have an account?{' '}
              <Text variant='body' color={theme.colors.primary} style={styles.signupText}>
                Sign up
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 24,
  },
  headerContainer: {
    marginBottom: 32,
  },
  title: {
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 24,
  },
  formContainer: {
    marginBottom: 32,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -8,
  },
  keepSignedInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: theme.colors.primary,
  },
  forgotPasswordLink: {
    paddingVertical: 8,
  },
  buttonContainer: {
    marginBottom: 24,
  },
  signInButton: {
    width: '100%',
  },
  errorMessage: {
    marginTop: 12,
    textAlign: 'center',
  },
  footerContainer: {
    alignItems: 'center',
  },
  registerLink: {
    paddingVertical: 8,
  },
  signupText: {
    textDecorationLine: 'underline',
  },
});
