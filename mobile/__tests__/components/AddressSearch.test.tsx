import { fireEvent, render } from '@testing-library/react-native';

import { apiClient } from '@/api/client';
import { AddressSearch } from '@/components/AddressSearch';
import type { GeocodingResult } from '@/api/geocoding.api';

jest.mock('@/api/client', () => ({
  apiClient: { get: jest.fn() },
}));

const result: GeocodingResult = {
  displayName: 'Plaza de Armas, Santiago, Chile',
  latitude: -33.4372,
  longitude: -70.6506,
  osmType: 'way',
  osmId: '123456',
};

beforeEach(() => {
  jest.clearAllMocks();
});

test('busca solo al pulsar y permite elegir un resultado real', async () => {
  jest.mocked(apiClient.get).mockResolvedValueOnce({ data: { results: [result] } } as never);
  const onSelectionChange = jest.fn();
  const { getByLabelText, getByRole, findByRole, getByText, rerender } = await render(
    <AddressSearch selected={null} onSelectionChange={onSelectionChange} />,
  );

  await fireEvent.changeText(getByLabelText('Dirección para buscar'), 'Plaza de Armas');
  expect(apiClient.get).not.toHaveBeenCalled();
  await fireEvent.press(getByRole('button', { name: 'Buscar dirección' }));

  const option = await findByRole('button', {
    name: 'Resultado 1: Plaza de Armas, Santiago, Chile',
  });
  expect(apiClient.get).toHaveBeenCalledWith('/geocoding/search', {
    params: { q: 'Plaza de Armas' },
  });
  await fireEvent.press(option);
  await rerender(
    <AddressSearch selected={result} onSelectionChange={onSelectionChange} />,
  );

  expect(onSelectionChange).toHaveBeenLastCalledWith(result);
  expect(getByText(`✓ Dirección confirmada: ${result.displayName}`)).toBeTruthy();
  expect(getByRole('link', { name: '© OpenStreetMap contributors' })).toBeTruthy();
});

test('no consulta textos menores de tres caracteres', async () => {
  const { getByLabelText, getByRole } = await render(
    <AddressSearch selected={null} onSelectionChange={jest.fn()} />,
  );

  await fireEvent.changeText(getByLabelText('Dirección para buscar'), 'ab');

  expect(
    getByRole('button', { name: 'Buscar dirección' }).props.accessibilityState.disabled,
  ).toBe(true);
  expect(apiClient.get).not.toHaveBeenCalled();
});

test('indica cuando la búsqueda no encuentra direcciones', async () => {
  jest.mocked(apiClient.get).mockResolvedValueOnce({ data: { results: [] } } as never);
  const { getByLabelText, getByRole, findByText } = await render(
    <AddressSearch selected={null} onSelectionChange={jest.fn()} />,
  );

  await fireEvent.changeText(getByLabelText('Dirección para buscar'), 'Lugar inexistente');
  await fireEvent.press(getByRole('button', { name: 'Buscar dirección' }));

  expect(
    await findByText('No se encontraron direcciones. Prueba otra búsqueda.'),
  ).toBeTruthy();
});

test('anuncia un error cuando falla la búsqueda', async () => {
  jest.mocked(apiClient.get).mockRejectedValueOnce(new Error('offline'));
  const { getByLabelText, getByRole, findByText } = await render(
    <AddressSearch selected={null} onSelectionChange={jest.fn()} />,
  );

  await fireEvent.changeText(getByLabelText('Dirección para buscar'), 'Plaza de Armas');
  await fireEvent.press(getByRole('button', { name: 'Buscar dirección' }));

  expect(
    await findByText(/No se pudieron buscar direcciones/),
  ).toBeTruthy();
});
