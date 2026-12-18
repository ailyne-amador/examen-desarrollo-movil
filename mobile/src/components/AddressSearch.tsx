import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { searchAddresses, type GeocodingResult } from '@/api/geocoding.api';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { TextField } from '@/components/ui/TextField';
import { colors, radii, spacing, typography } from '@/theme';

const attributionUrl = 'https://www.openstreetmap.org/copyright';

type AddressSearchProps = {
  initialQuery?: string;
  selected: GeocodingResult | null;
  onSelectionChange: (value: GeocodingResult | null) => void;
  disabled?: boolean;
};

export function AddressSearch({
  initialQuery = '',
  selected,
  onSelectionChange,
  disabled = false,
}: AddressSearchProps) {
  const [query, setQuery] = useState(initialQuery.slice(0, 200));
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setResults([]);
    setHasSearched(false);
    setSearchError('');
    onSelectionChange(null);
  };

  const handleSearch = async () => {
    setIsSearching(true);
    setResults([]);
    setHasSearched(false);
    setSearchError('');

    try {
      const addresses = await searchAddresses(query.trim());
      setResults(addresses);
      setHasSearched(true);
    } catch {
      setSearchError('No se pudieron buscar direcciones. Inténtalo de nuevo.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Dirección (obligatorio)</Text>
      <TextField
        label="Dirección para buscar"
        value={query}
        onChangeText={handleQueryChange}
        placeholder="Escribe una calle o un lugar"
        maxLength={200}
        editable={!disabled && !isSearching}
      />
      <Button
        label="Buscar dirección"
        accessibilityHint="Busca direcciones para elegir una ubicación real"
        onPress={() => void handleSearch()}
        disabled={disabled || query.trim().length < 3}
        busy={isSearching}
      />

      {selected ? (
        <Text
          accessibilityLabel={`Dirección confirmada: ${selected.displayName}`}
          accessibilityLiveRegion="polite"
          style={styles.confirmed}
        >
          ✓ Dirección confirmada: {selected.displayName}
        </Text>
      ) : (
        <Text style={styles.helper}>
          Elige una dirección de los resultados para confirmar su ubicación.
        </Text>
      )}

      {searchError ? <ErrorText message={searchError} /> : null}
      {hasSearched && results.length === 0 ? (
        <Text accessibilityLiveRegion="polite" style={styles.helper}>
          No se encontraron direcciones. Prueba otra búsqueda.
        </Text>
      ) : null}
      {results.map((result, index) => (
        <Pressable
          key={`${result.osmType}-${result.osmId}`}
          accessible
          accessibilityRole="button"
          accessibilityLabel={`Resultado ${index + 1}: ${result.displayName}`}
          accessibilityHint="Selecciona esta dirección para el evento"
          accessibilityState={{
            selected: selected?.osmType === result.osmType && selected.osmId === result.osmId,
          }}
          disabled={disabled || isSearching}
          onPress={() => {
            onSelectionChange(result);
            setResults([]);
            setHasSearched(false);
          }}
          style={styles.result}
        >
          <Text accessible={false} style={styles.resultText}>
            {result.displayName}
          </Text>
        </Pressable>
      ))}

      <Pressable
        accessible
        accessibilityRole="link"
        accessibilityLabel="© OpenStreetMap contributors"
        accessibilityHint="Abre la página de atribución de OpenStreetMap"
        onPress={() => {
          void Linking.openURL(attributionUrl).catch(() =>
            Alert.alert('No se pudo abrir la atribución', 'Inténtalo de nuevo más tarde.'),
          );
        }}
        style={styles.attribution}
      >
        <Text accessible={false} style={styles.attributionText}>
          © OpenStreetMap contributors
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.small,
  },
  label: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  helper: {
    color: colors.secondaryText,
    fontSize: 14,
  },
  confirmed: {
    color: colors.success,
    fontSize: 14,
  },
  result: {
    minHeight: 48,
    justifyContent: 'center',
    padding: spacing.medium,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
  },
  resultText: {
    ...typography.body,
    color: colors.text,
  },
  attribution: {
    minHeight: 48,
    justifyContent: 'center',
  },
  attributionText: {
    color: colors.primary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});
