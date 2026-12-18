import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { deleteEvent, getEvent, type EventDetails } from '@/api/events.api';
import EventDetailScreen from '@/app/events/[id]';
import { openMap } from '@/utils/open-map';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  router: { back: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: () => ({ id: 'event-1' }),
}));

jest.mock('@/auth/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

jest.mock('@/api/events.api', () => ({
  deleteEvent: jest.fn(),
  getEvent: jest.fn(),
}));

jest.mock('@/utils/open-map', () => ({
  openMap: jest.fn(),
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const eventDetail: EventDetails = {
  id: 'event-1',
  name: 'Cumpleaños de Ana',
  description: 'Cena en casa',
  address: 'Plaza de Armas, Santiago',
  latitude: -33.4372,
  longitude: -70.6506,
  eventDate: '2027-01-15T22:00:00.000Z',
};

function renderScreen() {
  return render(
    <QueryClientProvider client={queryClient}>
      <EventDetailScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(deleteEvent).mockResolvedValue(undefined);
  jest.mocked(getEvent).mockResolvedValue(eventDetail);
  jest.mocked(openMap).mockResolvedValue(true);
});

afterEach(() => {
  queryClient.clear();
  jest.restoreAllMocks();
});

test('muestra el nombre, fecha, descripción y dirección del evento', async () => {
  const { findByRole, findByText } = await renderScreen();

  expect(await findByRole('header', { name: eventDetail.name })).toBeTruthy();
  expect(await findByText(/2027/)).toBeTruthy();
  expect(await findByText('Cena en casa')).toBeTruthy();
  expect(
    await findByRole('button', { name: eventDetail.address }),
  ).toBeTruthy();
  expect(getEvent).toHaveBeenCalledWith('event-1');
});

test('muestra el estado de carga', async () => {
  jest.mocked(getEvent).mockReturnValue(new Promise<EventDetails>(() => {}));
  const { findByText } = await renderScreen();

  expect(await findByText('Cargando detalle del evento')).toBeTruthy();
});

test('indica cuando el evento no existe', async () => {
  jest.mocked(getEvent).mockRejectedValue({
    isAxiosError: true,
    response: { status: 404 },
  });
  const { findByText } = await renderScreen();

  expect(await findByText(/No se encontró el evento\./)).toBeTruthy();
});

test('permite reintentar después de un error de carga', async () => {
  jest
    .mocked(getEvent)
    .mockRejectedValueOnce(new Error('Sin conexión'))
    .mockResolvedValueOnce(eventDetail);
  const user = userEvent.setup();
  const { findByRole, findByText } = await renderScreen();

  expect(
    await findByText(/No se pudo cargar el evento\. Inténtalo de nuevo\./),
  ).toBeTruthy();
  await user.press(await findByRole('button', { name: 'Reintentar' }));

  expect(await findByText(eventDetail.name)).toBeTruthy();
  expect(getEvent).toHaveBeenCalledTimes(2);
});

test('abre la ubicación desde la dirección', async () => {
  const user = userEvent.setup();
  const { findByRole } = await renderScreen();

  await user.press(await findByRole('button', { name: eventDetail.address }));

  await waitFor(() =>
    expect(openMap).toHaveBeenCalledWith(
      eventDetail.latitude,
      eventDetail.longitude,
      eventDetail.address,
    ),
  );
});

test('avisa cuando no se puede abrir la ubicación', async () => {
  jest.mocked(openMap).mockResolvedValue(false);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const user = userEvent.setup();
  const { findByRole } = await renderScreen();

  await user.press(await findByRole('button', { name: eventDetail.address }));

  await waitFor(() =>
    expect(alert).toHaveBeenCalledWith(
      'No se pudo abrir el mapa',
      'No hay una aplicación disponible para mostrar esta ubicación.',
    ),
  );
});

test('no elimina el evento al mostrar la confirmación de cancelación', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const user = userEvent.setup();
  const { findByRole } = await renderScreen();

  await user.press(await findByRole('button', { name: '🗑️ Eliminar evento' }));

  const buttons = alert.mock.calls[0]?.[2];
  expect(alert).toHaveBeenCalledWith(
    'Eliminar evento',
    `¿Eliminar «${eventDetail.name}»? Esta acción no se puede deshacer.`,
    expect.any(Array),
  );
  expect(buttons?.[0]).toMatchObject({ text: 'Cancelar', style: 'cancel' });
  expect(buttons?.[0]?.onPress).toBeUndefined();
  expect(deleteEvent).not.toHaveBeenCalled();
});

test('elimina el evento al confirmar e invalida la lista', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
  const user = userEvent.setup();
  const { findByRole } = await renderScreen();

  await user.press(await findByRole('button', { name: '🗑️ Eliminar evento' }));
  alert.mock.calls[0]?.[2]?.find((button) => button.text === 'Eliminar')?.onPress?.();

  await waitFor(() => {
    expect(deleteEvent).toHaveBeenCalledWith(eventDetail.id);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['events'] });
    expect(alert).toHaveBeenLastCalledWith(
      'Evento eliminado',
      'El evento se eliminó correctamente.',
      [{ text: 'Aceptar', onPress: expect.any(Function) }],
    );
  });

  alert.mock.calls[1]?.[2]?.[0]?.onPress?.();
  expect(router.back).toHaveBeenCalled();
});

test('muestra un error si falla la eliminación', async () => {
  jest.mocked(deleteEvent).mockRejectedValueOnce(new Error('Sin conexión'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const user = userEvent.setup();
  const { findByRole } = await renderScreen();

  await user.press(await findByRole('button', { name: '🗑️ Eliminar evento' }));
  alert.mock.calls[0]?.[2]?.find((button) => button.text === 'Eliminar')?.onPress?.();

  await waitFor(() =>
    expect(alert).toHaveBeenLastCalledWith(
      'No se pudo eliminar el evento',
      'Inténtalo de nuevo.',
    ),
  );
  expect(router.back).not.toHaveBeenCalled();
});
