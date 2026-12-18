import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/theme';

import { Button } from '@/components/ui/Button';

test('expone un nombre accesible y un área táctil de al menos 48 dp', async () => {
  const { getByRole } = await render(<Button label="Comprobar conexión" onPress={() => {}} />);
  const button = getByRole('button', { name: 'Comprobar conexión' });

  expect(StyleSheet.flatten(button.props.style)).toMatchObject({
    minHeight: 48,
    minWidth: 48,
  });
});

test('sin una acción, comunica que el botón está deshabilitado', async () => {
  const { getByRole } = await render(<Button label="Crear evento" />);
  const button = getByRole('button', { name: 'Crear evento' });
  const style = StyleSheet.flatten(button.props.style);

  expect(button.props.accessibilityState).toEqual({ disabled: true, busy: false });
  expect(style).toMatchObject({
    backgroundColor: colors.disabledSurface,
    borderColor: colors.border,
  });
});

test('la variante secundaria compacta mantiene el objetivo táctil accesible', async () => {
  const { getByRole, getByText } = await render(
    <Button label="Cerrar sesión" variant="secondary" compact onPress={() => {}} />,
  );
  const button = getByRole('button', { name: 'Cerrar sesión' });
  const style = StyleSheet.flatten(button.props.style);
  const label = StyleSheet.flatten(getByText('Cerrar sesión').props.style);

  expect(style).toMatchObject({
    minHeight: 48,
    minWidth: 48,
    width: 'auto',
    backgroundColor: colors.secondarySurface,
    borderColor: colors.border,
  });
  expect(label.fontSize).toBe(14);
});
