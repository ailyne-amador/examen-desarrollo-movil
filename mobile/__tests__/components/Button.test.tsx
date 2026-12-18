import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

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

  expect(button.props.accessibilityState).toEqual({ disabled: true, busy: false });
});
