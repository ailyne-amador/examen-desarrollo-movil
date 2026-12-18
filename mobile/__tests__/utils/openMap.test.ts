import { Linking } from 'react-native';

import { openMap } from '@/utils/open-map';

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('abre primero la ubicación con el esquema geo', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

  await expect(
    openMap(-33.4372, -70.6506, 'Plaza de Armas, Santiago'),
  ).resolves.toBe(true);

  expect(openURL).toHaveBeenCalledTimes(1);
  expect(openURL).toHaveBeenCalledWith(
    'geo:-33.4372,-70.6506?q=-33.4372,-70.6506(Plaza%20de%20Armas%2C%20Santiago)',
  );
});

test('usa OpenStreetMap si no hay una app que abra el esquema geo', async () => {
  const openURL = jest
    .spyOn(Linking, 'openURL')
    .mockRejectedValueOnce(new Error('No hay app de mapas'))
    .mockResolvedValueOnce(undefined);

  await expect(
    openMap(-33.4372, -70.6506, 'Plaza de Armas, Santiago'),
  ).resolves.toBe(true);

  expect(openURL).toHaveBeenNthCalledWith(
    1,
    'geo:-33.4372,-70.6506?q=-33.4372,-70.6506(Plaza%20de%20Armas%2C%20Santiago)',
  );
  expect(openURL).toHaveBeenNthCalledWith(
    2,
    'https://www.openstreetmap.org/?mlat=-33.4372&mlon=-70.6506#map=17/-33.4372/-70.6506',
  );
});

test('devuelve false si tampoco se puede abrir OpenStreetMap', async () => {
  const openURL = jest
    .spyOn(Linking, 'openURL')
    .mockRejectedValue(new Error('No hay app disponible'));

  await expect(
    openMap(-33.4372, -70.6506, 'Plaza de Armas, Santiago'),
  ).resolves.toBe(false);

  expect(openURL).toHaveBeenCalledTimes(2);
});
