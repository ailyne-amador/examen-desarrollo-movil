export const colors = {
  background: '#EAF3F8',
  surface: '#F9FCFE',
  secondarySurface: '#D7E8F2',
  secondaryPressed: '#C4DCE9',
  disabledSurface: '#C4DCE9',
  text: '#15364B',
  secondaryText: '#44667C',
  border: '#89A7BB',
  primary: '#1D638C',
  primaryPressed: '#154766',
  onPrimary: '#FFFFFF',
  success: '#155A7A',
  error: '#B42318',
} as const;

export const spacing = {
  small: 8,
  medium: 16,
  large: 24,
  extraLarge: 32,
} as const;

export const typography = {
  display: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 24, fontWeight: '700' as const },
  cardTitle: { fontSize: 20, fontWeight: '700' as const },
  body: { fontSize: 16 },
} as const;

export const radii = {
  control: 6,
  tag: 4,
  card: 12,
} as const;
