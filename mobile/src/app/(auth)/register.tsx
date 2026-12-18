import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'expo-router';

import { useAuth } from '@/auth/AuthContext';
import { getAuthErrorMessage } from '@/api/auth.api';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { registerSchema, type RegisterInput } from '@/schemas/auth';
import { colors, spacing, typography } from '@/theme';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const submit = async (input: RegisterInput) => {
    setServerError('');
    try {
      await register(input);
    } catch (error) {
      setServerError(getAuthErrorMessage(error));
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>
          Crear cuenta
        </Text>

        <Controller
          control={control}
          name="name"
          render={({ field, fieldState }) => (
            <>
              <TextField
                label="Nombre (obligatorio)"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                accessibilityHint={fieldState.error?.message}
                autoCapitalize="words"
                autoComplete="name"
                editable={!isSubmitting}
              />
              {fieldState.error?.message ? (
                <ErrorText message={fieldState.error.message} />
              ) : null}
            </>
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field, fieldState }) => (
            <>
              <TextField
                label="Correo electrónico (obligatorio)"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                accessibilityHint={fieldState.error?.message}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                editable={!isSubmitting}
              />
              {fieldState.error?.message ? (
                <ErrorText message={fieldState.error.message} />
              ) : null}
            </>
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field, fieldState }) => (
            <>
              <TextField
                label="Contraseña (obligatorio)"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                accessibilityHint={fieldState.error?.message}
                autoComplete="new-password"
                secureTextEntry={!showPassword}
                editable={!isSubmitting}
              />
              {fieldState.error?.message ? (
                <ErrorText message={fieldState.error.message} />
              ) : null}
            </>
          )}
        />

        <Button
          label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          variant="secondary"
          onPress={() => setShowPassword((visible) => !visible)}
          disabled={isSubmitting}
        />

        {serverError ? <ErrorText message={serverError} /> : null}

        <Button
          label="Crear cuenta"
          onPress={() => void handleSubmit(submit)()}
          busy={isSubmitting}
        />

        <Link href="/(auth)/login" asChild>
          <Pressable accessible accessibilityRole="link" style={styles.link}>
            <Text style={styles.linkText}>¿Ya tienes cuenta? Iniciar sesión</Text>
          </Pressable>
        </Link>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.medium,
    paddingVertical: spacing.large,
  },
  title: {
    ...typography.display,
    color: colors.text,
  },
  link: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkText: {
    color: colors.primary,
    fontSize: 16,
    textDecorationLine: 'underline',
  },
});
