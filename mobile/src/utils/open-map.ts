import { Linking } from 'react-native';

export async function openMap(
  latitude: number,
  longitude: number,
  label: string,
): Promise<boolean> {
  const geoUrl = `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodeURIComponent(label)})`;

  try {
    await Linking.openURL(geoUrl);
    return true;
  } catch {
    const fallbackUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;

    try {
      await Linking.openURL(fallbackUrl);
      return true;
    } catch {
      return false;
    }
  }
}
