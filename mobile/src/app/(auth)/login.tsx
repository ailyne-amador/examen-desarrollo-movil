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
import { loginSchema, type LoginInput } from '@/schemas/auth';
import { colors, spacing, typography } from '@/theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const submit = async (input: LoginInput) => {
    setServerError('');
    try {
      await login(input);
    } catch (error) {
      setServerError(getAuthErrorMessage(error));
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>
          Iniciar sesión
        </Text>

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
                autoComplete="current-password"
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
          label="Iniciar sesión"
          onPress={() => void handleSubmit(submit)()}
          busy={isSubmitting}
        />

        <Link href="/(auth)/register" asChild>
          <Pressable accessible accessibilityRole="link" style={styles.link}>
            <Text style={styles.linkText}>¿No tienes cuenta? Crear cuenta</Text>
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
