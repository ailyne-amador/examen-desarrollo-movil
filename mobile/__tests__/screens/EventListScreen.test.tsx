import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { listEvents, type EventSummary, type EventsPage } from '@/api/events.api';
import EventListScreen from '@/app/index';
import { useAuth } from '@/auth/AuthContext';

jest.mock('@/auth/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn() },
}));

jest.mock('@/api/events.api', () => ({
  listEvents: jest.fn(),
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const firstEvent: EventSummary = {
  id: 'event-1',
  name: 'Cumpleaños de Ana',
  address: 'Plaza de Armas, Santiago',
  eventDate: '2027-01-15T22:00:00.000Z',
};

const secondEvent: EventSummary = {
  id: 'event-2',
  name: 'Concierto',
  address: 'Teatro Nacional',
  eventDate: '2027-02-01T18:00:00.000Z',
};

function makePage(
  events: EventSummary[],
  page = 1,
  limit = 20,
  total = events.length,
): EventsPage {
  return { events, page, limit, total };
}

function renderScreen() {
  return render(
    <QueryClientProvider client={queryClient}>
      <EventListScreen />
    </QueryClientProvider>,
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
    logout: jest.fn().mockResolvedValue(true),
  });
});

afterEach(() => {
  queryClient.clear();
});

test('muestra una tarjeta con etiqueta accesible y objetivo táctil suficiente', async () => {
  jest.mocked(listEvents).mockResolvedValueOnce(makePage([firstEvent]));
  const { findByRole, getByRole } = await renderScreen();

  const card = await findByRole('button', {
    name: /Evento Cumpleaños de Ana, .*Plaza de Armas, Santiago, posición 1/,
  });
  const logoutButton = getByRole('button', { name: 'Cerrar sesión' });

  expect(card.props.accessibilityState.disabled).toBe(false);
  expect(StyleSheet.flatten(card.props.style).minHeight).toBeGreaterThanOrEqual(48);
  expect(StyleSheet.flatten(logoutButton.props.style)).toMatchObject({
    width: 'auto',
    minHeight: 48,
  });
  expect(getByRole('button', { name: 'Crear evento' }).props.accessibilityState.disabled).toBe(false);
});

test('muestra el estado de carga', async () => {
  jest.mocked(listEvents).mockImplementationOnce(() => new Promise<EventsPage>(() => {}));
  const { getByText } = await renderScreen();

  expect(getByText('Cargando eventos')).toBeTruthy();
});

test('muestra un estado vacío cuando no hay eventos', async () => {
  jest.mocked(listEvents).mockResolvedValueOnce(makePage([]));
  const { findByText } = await renderScreen();

  expect(await findByText('Aún no tienes eventos')).toBeTruthy();
});

test('permite reintentar después de un error al cargar', async () => {
  jest
    .mocked(listEvents)
    .mockRejectedValueOnce(new Error('API no disponible'))
    .mockResolvedValueOnce(makePage([]));
  const { findByText, getByRole } = await renderScreen();

  expect(await findByText(/No se pudieron cargar los eventos/)).toBeTruthy();
  await fireEvent.press(getByRole('button', { name: 'Reintentar' }));

  expect(await findByText('Aún no tienes eventos')).toBeTruthy();
  expect(listEvents).toHaveBeenCalledTimes(2);
});

test('carga la página siguiente al llegar al final de la lista', async () => {
  jest
    .mocked(listEvents)
    .mockResolvedValueOnce(makePage([firstEvent], 1, 1, 2))
    .mockResolvedValueOnce(makePage([secondEvent], 2, 1, 2));
  const { findByRole, getByTestId } = await renderScreen();

  expect(await findByRole('button', { name: /Evento Cumpleaños de Ana/ })).toBeTruthy();
  await fireEvent(getByTestId('events-list'), 'onEndReached');

  expect(await findByRole('button', { name: /Evento Concierto/ })).toBeTruthy();
  expect(listEvents).toHaveBeenNthCalledWith(1, 1);
  expect(listEvents).toHaveBeenNthCalledWith(2, 2);
});

test('actualiza los eventos con el gesto de refrescar', async () => {
  jest
    .mocked(listEvents)
    .mockResolvedValueOnce(makePage([firstEvent]))
    .mockResolvedValueOnce(makePage([firstEvent]));
  const user = userEvent.setup();
  const { findByRole, getByTestId } = await renderScreen();

  expect(await findByRole('button', { name: /Evento Cumpleaños de Ana/ })).toBeTruthy();
  await user.pullToRefresh(getByTestId('events-list'));

  expect(listEvents).toHaveBeenCalledTimes(2);
});

test('abre el detalle desde la tarjeta del evento', async () => {
  jest.mocked(listEvents).mockResolvedValueOnce(makePage([firstEvent]));
  const user = userEvent.setup();
  const { findByRole } = await renderScreen();

  await user.press(await findByRole('button', { name: /Evento Cumpleaños de Ana/ }));

  expect(router.navigate).toHaveBeenCalledWith({
    pathname: '/events/[id]',
    params: { id: 'event-1' },
  });
});
