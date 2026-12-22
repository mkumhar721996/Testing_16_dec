import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { theme } from '../theme';
import { ApiError, UnauthorizedError, useApiFetch } from './api';
import { Badge, Button, layout, Note } from './ui';

type Step = 'loading' | 'off' | 'on';

interface Props {
  onUnauthorized: () => void;
  onBack: () => void;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return 'That code is not correct. Check your app and try again.';
  }
  if (error instanceof ApiError && error.status === 403) {
    return 'Two-step sign-in is always on for clinician and admin accounts.';
  }
  return 'Something went wrong. Try again.';
}

export default function MfaSettingsScreen({ onUnauthorized, onBack }: Props): React.JSX.Element {
  const apiFetch = useApiFetch(onUnauthorized);
  const [step, setStep] = useState<Step>('loading');
  const [otpauthUri, setOtpauthUri] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { enabled } = await apiFetch<{ enabled: boolean }>('/me/mfa');
        if (cancelled) return;
        if (enabled) {
          setStep('on');
          return;
        }
        const enrolment = await apiFetch<{ otpauthUri: string }>('/me/mfa/enrolment', {
          method: 'POST',
        });
        if (cancelled) return;
        setOtpauthUri(enrolment.otpauthUri);
        setStep('off');
      } catch (failure) {
        if (cancelled || failure instanceof UnauthorizedError) return;
        setError(errorMessage(failure));
        setStep('off');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiFetch]);

  const confirm = async () => {
    setError(undefined);
    try {
      await apiFetch('/me/mfa/confirm', { method: 'POST', body: { code } });
      setStep('on');
    } catch (failure) {
      if (!(failure instanceof UnauthorizedError)) setError(errorMessage(failure));
    }
  };

  return (
    <View style={layout.screen}>
      <Text style={layout.title}>Account settings</Text>
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.strong}>Two-step sign-in</Text>
          <Text style={layout.muted}>Authenticator app only.</Text>
        </View>
        {step === 'off' && <Badge label="Off" />}
        {step === 'on' && <Badge label="On" success />}
      </View>
      {error && <Note tone="danger">{error}</Note>}
      {step === 'off' && otpauthUri !== '' && (
        <>
          <View style={styles.qr}>
            <QRCode value={otpauthUri} size={144} />
          </View>
          <Text style={styles.label}>Code from your app</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            maxLength={6}
            textContentType="oneTimeCode"
            value={code}
            onChangeText={setCode}
          />
          <Button label="Turn on two-step sign-in" onPress={confirm} />
        </>
      )}
      {step === 'on' && <Note tone="success">Two-step sign-in is on.</Note>}
      <Button label="Back" variant="ghost" onPress={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.space[3],
    paddingVertical: theme.space[3],
    borderTopWidth: theme.borderWidth,
    borderTopColor: theme.color.border,
  },
  rowText: { flex: 1 },
  strong: { fontWeight: theme.fontWeight.bold, color: theme.color.fg },
  qr: {
    alignSelf: 'flex-start',
    padding: theme.space[3],
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.bg,
  },
  label: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.medium, color: theme.color.fg },
  input: {
    minHeight: theme.sizeTap,
    borderWidth: theme.borderWidth,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.space[3],
    textAlign: 'center',
    letterSpacing: theme.space[2],
    fontFamily: theme.fontFamilyMono,
    fontSize: theme.fontSize.lg,
    color: theme.color.fg,
  },
});
