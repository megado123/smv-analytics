/**
 * SMV Church branding colors and chart theme.
 */

export const smvColors = {
  primary: '#2E5A3A',
  secondary: '#5B8C5A',
  accent: '#8FBC8F',
  revenuePositive: '#4CAF50',
  expenseNegative: '#E57373',
  background: '#FAFAFA',
  text: '#333333',
  chartPalette: [
    '#2E5A3A',
    '#5B8C5A',
    '#8FBC8F',
    '#A8D5BA',
    '#C8E6C9',
    '#E8F5E9',
    '#FFA726',
    '#FF7043',
  ],
} as const;

export const cardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  borderRadius: '8px',
  padding: '1.25rem',
  boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
  display: 'flex',
  flexDirection: 'column',
};

export const cardTitleStyle: React.CSSProperties = {
  fontSize: '0.875rem',
  fontWeight: 600,
  color: '#333333',
  marginBottom: '0.75rem',
  textTransform: 'uppercase',
  letterSpacing: '0.025em',
};
