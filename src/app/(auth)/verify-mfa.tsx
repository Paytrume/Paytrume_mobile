import React from 'react';
import { Screen } from '../../components/ui/Screen';
import { MfaVerifyForm } from '../../features/auth/components/MfaVerifyForm';

export default function VerifyMfaScreen() {
  return (
    <Screen>
      <MfaVerifyForm />
    </Screen>
  );
}
