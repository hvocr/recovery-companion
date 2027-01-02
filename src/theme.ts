import { createTheme } from '@mui/material/styles'

const sans = "'Manrope', system-ui, -apple-system, sans-serif"
const serif = "'Fraunces', Georgia, 'Times New Roman', serif"

const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#4a5b3d', light: '#6b7c59', dark: '#2f3b26', contrastText: '#ffffff' },
    secondary: { main: '#a97a34', light: '#c79a5c', dark: '#7a5626', contrastText: '#ffffff' },
    error: { main: '#b3392e', light: '#d8695f', dark: '#8a2a21', contrastText: '#ffffff' },
    warning: { main: '#c79a5c', contrastText: '#2f2a21' },
    success: { main: '#4a6b4f', contrastText: '#ffffff' },
    background: { default: '#f7f4ec', paper: '#ffffff' },
    text: { primary: '#2f2a21', secondary: '#6b6254' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: sans,
    h1: { fontFamily: serif, fontSize: '2.25rem', fontWeight: 600, lineHeight: 1.15 },
    h2: { fontFamily: serif, fontSize: '1.875rem', fontWeight: 600, lineHeight: 1.2 },
    h3: { fontFamily: serif, fontSize: '1.5rem', fontWeight: 600, lineHeight: 1.25 },
    h4: { fontFamily: serif, fontSize: '1.3125rem', fontWeight: 600, lineHeight: 1.25 },
    h5: { fontFamily: serif, fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.3 },
    h6: { fontFamily: sans, fontSize: '1rem', fontWeight: 600, lineHeight: 1.4 },
    body1: { fontFamily: sans, fontSize: '1rem', fontWeight: 400, lineHeight: 1.5 },
    body2: { fontFamily: sans, fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.5 },
    subtitle1: { fontFamily: sans, fontSize: '1rem', fontWeight: 500, lineHeight: 1.5 },
    subtitle2: { fontFamily: sans, fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.5 },
    button: { fontFamily: sans, fontSize: '0.9375rem', fontWeight: 600, textTransform: 'none' },
    caption: { fontFamily: sans, fontSize: '0.75rem', fontWeight: 400, lineHeight: 1.4 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 24, textTransform: 'none', fontWeight: 600 } } },
    MuiCard: { styleOverrides: { root: { borderRadius: 18, boxShadow: '0 2px 8px rgba(47,42,33,0.08)' } } },
    MuiPaper: { styleOverrides: { root: { borderRadius: 18 }, rounded: { borderRadius: 18 } } },
    MuiTextField: { defaultProps: { variant: 'outlined' }, styleOverrides: { root: { '& .MuiOutlinedInput-root': { borderRadius: 12 } } } },
    MuiAppBar: { styleOverrides: { root: { boxShadow: 'none' } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 8 } } },
  },
})

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#9db08d', light: '#b1c29f', dark: '#4a5b3d', contrastText: '#1e211a' },
    secondary: { main: '#c79a5c', light: '#d9b27e', dark: '#a97a34', contrastText: '#1e211a' },
    error: { main: '#ffb4ab', light: '#ffded9', dark: '#93000a', contrastText: '#690005' },
    warning: { main: '#d9b27e', contrastText: '#1e211a' },
    success: { main: '#8fb79a', contrastText: '#1e211a' },
    background: { default: '#1e211a', paper: '#242822' },
    text: { primary: '#efece4', secondary: '#b6b1a4' },
  },
  shape: { borderRadius: 14 },
  typography: lightTheme.typography,
  components: {
    ...lightTheme.components,
    MuiAppBar: { styleOverrides: { root: { boxShadow: 'none' } } },
    MuiCard: { styleOverrides: { root: { borderRadius: 18, boxShadow: '0 2px 8px rgba(0,0,0,0.4)' } } },
  },
})

export { lightTheme, darkTheme }
