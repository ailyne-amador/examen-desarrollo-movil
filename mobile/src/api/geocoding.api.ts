import { apiClient } from './client';

export type GeocodingResult = {
  displayName: string;
  latitude: number;
  longitude: number;
  osmType: string;
  osmId: string;
};

type SearchResponse = {
  results: GeocodingResult[];
};

export async function searchAddresses(query: string): Promise<GeocodingResult[]> {
  const { data } = await apiClient.get<SearchResponse>('/geocoding/search', {
    params: { q: query },
  });
  return data.results;
}
