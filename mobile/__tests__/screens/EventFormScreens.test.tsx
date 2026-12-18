import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';

import { apiClient } from '@/api/client';
import type { EventDetails } from '@/api/events.api';
import { useAuth } from '@/auth/AuthContext';
import EventDetailScreen from '@/app/events/[id]';
import EditEventScreen from '@/app/events/[id]/edit';
import EventListScreen from '@/app/index';
import NewEventScreen from '@/app/events/new';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), back: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ id: 'event-1' }),
}));

jest.mock('@/api/client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

jest.mock('@/auth/AuthContext', () => ({ useAuth: jest.fn() }));

jest.mock('@/components/AddressSearch', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  const selectedAddress = {
    displayName: 'Plaza seleccionada, Santiago, Chile',
    latitude: -33.4372,
    longitude: -70.6506,
    osmType: 'way',
    osmId: '123456',
  };

  return {
    AddressSearch: ({
      disabled,
      onSelectionChange,
    }: {
      disabled?: boolean;
      onSelectionChange: (value: {
        displayName: string;
        latitude: number;
        longitude: number;
        osmType: string;
        osmId: string;
      } | null) => void;
    }) =>
      React.createElement(
        Pressable,
        {
          accessible: true,
          accessibilityRole: 'button',
          accessibilityLabel: 'Elegir dirección de prueba',
          disabled,
          onPress: () => onSelectionChange(selectedAddress),
        },
        React.createElement(Text, { accessible: false }, 'Elegir dirección de prueba'),
      ),
  };
});

jest.mock('@/components/DateTimeField', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  const selectedDate = new Date('2027-06-05T14:30:00.000Z');

  return {
    DateTimeField: ({
      disabled,
      onChange,
    }: {
      disabled?: boolean;
      onChange: (value: Date) => void;
    }) =>
      React.createElement(
        Pressable,
        {
          accessible: true,
          accessibilityRole: 'button',
          accessibilityLabel: 'Seleccionar fecha y hora',
          disabled,
          onPress: () => onChange(selectedDate),
        },
        React.createElement(Text, { accessible: false }, 'Seleccionar fecha y hora'),
      ),
  };
});


const event: EventDetails = {
  id: 'event-1',
  name: 'Evento original',
  description: 'Descripción anterior',
  address: 'Calle anterior, Santiago, Chile',
  latitude: -33.45,
  longitude: -70.66,
  eventDate: '2027-01-15T22:00:00.000Z',
};

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

function renderWithProvider(screen: ReactElement) {
  return render(
    <QueryClientProvider client={queryClient}>{screen}</QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  queryClient.clear();
  jest.mocked(useAuth).mockReturnValue({
    status: 'authenticated',
    user: { id: 'user-1', email: 'ana@correo.com', name: 'Ana' },
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
  });
  jest.mocked(apiClient.get).mockResolvedValue({ data: event } as never);
  jest.mocked(apiClient.post).mockResolvedValue({ data: event } as never);
  jest.mocked(apiClient.put).mockResolvedValue({ data: event } as never);
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  queryClient.clear();
  jest.restoreAllMocks();
});

test('la lista abre el formulario para crear eventos', async () => {
  jest.mocked(apiClient.get).mockResolvedValueOnce({
    data: { events: [], page: 1, limit: 20, total: 0 },
  } as never);
  const { getByRole, findByText } = await renderWithProvider(<EventListScreen />);
  await findByText('Aún no tienes eventos');

  await fireEvent.press(getByRole('button', { name: 'Crear evento' }));

  expect(router.navigate).toHaveBeenCalledWith('/events/new');
});

test('el detalle abre el formulario para editar el evento actual', async () => {
  const { findByRole } = await renderWithProvider(<EventDetailScreen />);

  await fireEvent.press(await findByRole('button', { name: 'Editar evento' }));

  expect(router.navigate).toHaveBeenCalledWith({
    pathname: '/events/[id]/edit',
    params: { id: 'event-1' },
  });
});

test('no permite crear un evento sin elegir una dirección', async () => {
  const { findByLabelText, getByRole, findByText } = await renderWithProvider(
    <NewEventScreen />,
  );

  await fireEvent.changeText(await findByLabelText('Nombre (obligatorio)'), 'Evento nuevo');
  await fireEvent.press(getByRole('button', { name: 'Seleccionar fecha y hora' }));
  await fireEvent.press(getByRole('button', { name: 'Crear evento' }));

  expect(await findByText(/Elige una dirección de los resultados/)).toBeTruthy();
  expect(apiClient.post).not.toHaveBeenCalled();
});

test('crea el evento con los datos validados e invalida la lista', async () => {
  const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
  const { findByLabelText, getByRole } = await renderWithProvider(<NewEventScreen />);

  await fireEvent.changeText(await findByLabelText('Nombre (obligatorio)'), '  Reunión anual  ');
  await fireEvent.changeText(await findByLabelText('Descripción (opcional)'), '  Confirmar sala  ');
  await fireEvent.press(getByRole('button', { name: 'Seleccionar fecha y hora' }));
  await fireEvent.press(getByRole('button', { name: 'Elegir dirección de prueba' }));
  await fireEvent.press(getByRole('button', { name: 'Crear evento' }));

  await waitFor(() =>
    expect(apiClient.post).toHaveBeenCalledWith('/events', {
      name: 'Reunión anual',
      description: 'Confirmar sala',
      address: 'Plaza seleccionada, Santiago, Chile',
      latitude: -33.4372,
      longitude: -70.6506,
      osmType: 'way',
      osmId: '123456',
      eventDate: '2027-06-05T14:30:00.000Z',
    }),
  );
  expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['events'] });
  expect(Alert.alert).toHaveBeenCalledWith(
    'Evento creado',
    'El evento se guardó correctamente.',
    expect.any(Array),
  );
  const buttons = jest.mocked(Alert.alert).mock.calls[0]?.[2];
  buttons?.[0]?.onPress?.();
  expect(router.back).toHaveBeenCalled();
});

test('edita el evento, requiere confirmar dirección y actualiza las cachés', async () => {
  const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
  const { findByLabelText, getByRole } = await renderWithProvider(<EditEventScreen />);

  await fireEvent.changeText(await findByLabelText('Nombre (obligatorio)'), 'Evento editado');
  await fireEvent.press(getByRole('button', { name: 'Seleccionar fecha y hora' }));
  await fireEvent.press(getByRole('button', { name: 'Elegir dirección de prueba' }));
  await fireEvent.press(getByRole('button', { name: 'Guardar cambios' }));

  await waitFor(() =>
    expect(apiClient.put).toHaveBeenCalledWith('/events/event-1', {
      name: 'Evento editado',
      description: 'Descripción anterior',
      address: 'Plaza seleccionada, Santiago, Chile',
      latitude: -33.4372,
      longitude: -70.6506,
      osmType: 'way',
      osmId: '123456',
      eventDate: '2027-06-05T14:30:00.000Z',
    }),
  );
  expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['events'] });
  expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['event'] });
  expect(Alert.alert).toHaveBeenCalledWith(
    'Evento actualizado',
    'Los cambios se guardaron correctamente.',
    expect.any(Array),
  );
});

test('muestra un error accesible cuando falla el guardado', async () => {
  jest.mocked(apiClient.post).mockRejectedValueOnce(new Error('offline'));
  const { findByLabelText, getByRole, findByText } = await renderWithProvider(
    <NewEventScreen />,
  );

  await fireEvent.changeText(await findByLabelText('Nombre (obligatorio)'), 'Evento nuevo');
  await fireEvent.press(getByRole('button', { name: 'Seleccionar fecha y hora' }));
  await fireEvent.press(getByRole('button', { name: 'Elegir dirección de prueba' }));
  await fireEvent.press(getByRole('button', { name: 'Crear evento' }));

  expect(await findByText(/No se pudo guardar el evento/)).toBeTruthy();
});
