import { fireEvent, render } from '@testing-library/react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';

import { DateTimeField } from '@/components/DateTimeField';

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  const dates = {
    date: new Date(2027, 0, 15, 0, 0),
    time: new Date(2027, 0, 15, 22, 30),
  };

  return {
    __esModule: true,
    default: ({
      mode,
      onValueChange,
    }: {
      mode: 'date' | 'time';
      onValueChange: (event: unknown, value: Date) => void;
    }) =>
      React.createElement(
        Pressable,
        {
          accessible: true,
          accessibilityRole: 'button',
          accessibilityLabel: `Cambiar selección ${mode}`,
          onPress: () => onValueChange({}, dates[mode]),
        },
        React.createElement(Text, { accessible: false }, `Selector ${mode}`),
      ),
    DateTimePickerAndroid: { open: jest.fn() },
  };
});

const openPicker = jest.mocked(DateTimePickerAndroid.open);

beforeEach(() => {
  jest.clearAllMocks();
});

test('elige primero la fecha y luego la hora antes de entregar el valor', async () => {
  const onChange = jest.fn();
  const { getByRole } = await render(
    <DateTimeField
      label="Fecha y hora (obligatorio)"
      value={null}
      onChange={onChange}
    />,
  );

  await fireEvent.press(getByRole('button', { name: 'Seleccionar fecha y hora' }));

  if (Platform.OS === 'android') {
    expect(openPicker).toHaveBeenCalledTimes(1);
    const datePicker = openPicker.mock.calls[0]![0];
    expect(datePicker.mode).toBe('date');
    datePicker.onValueChange?.({} as never, new Date(2027, 0, 15, 0, 0));

    expect(openPicker).toHaveBeenCalledTimes(2);
    const timePicker = openPicker.mock.calls[1]![0];
    expect(timePicker.mode).toBe('time');
    timePicker.onValueChange?.({} as never, new Date(2027, 0, 1, 22, 30));
  } else {
    await fireEvent.press(getByRole('button', { name: 'Cambiar selección date' }));
    await fireEvent.press(getByRole('button', { name: 'Continuar a la hora' }));
    await fireEvent.press(getByRole('button', { name: 'Cambiar selección time' }));
    await fireEvent.press(getByRole('button', { name: 'Confirmar fecha y hora' }));
  }

  expect(onChange).toHaveBeenCalledWith(new Date(2027, 0, 15, 22, 30));
});
