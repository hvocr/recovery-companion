import { createTheme } from '@mui/material/styles'

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#006874', light: '#4db6c2', dark: '#004f58', contrastText: '#ffffff' },
    secondary: { main: '#4a6267', light: '#7a9398', dark: '#2d454a', contrastText: '#ffffff' },
    error: { main: '#ba1a1a', light: '#ff6b6b', dark: '#93000a', contrastText: '#ffffff' },
    warning: { main: '#f59e0b', contrastText: '#000000' },
    success: { main: '#10b981', contrastText: '#ffffff' },
    background: { default: '#fafdfd', paper: '#ffffff' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'Roboto, "Helvetica Neue", Arial, sans-serif',
    h1: { fontSize: '2.125rem', fontWeight: 400, lineHeight: 1.2 },
    h2: { fontSize: '1.75rem', fontWeight: 400, lineHeight: 1.2 },
    h3: { fontSize: '1.5rem', fontWeight: 400, lineHeight: 1.2 },
    h4: { fontSize: '1.375rem', fontWeight: 400, lineHeight: 1.2 },
    h5: { fontSize: '1.125rem', fontWeight: 500, lineHeight: 1.2 },
    h6: { fontSize: '1rem', fontWeight: 500, lineHeight: 1.2 },
    subtitle1: { fontSize: '1rem', fontWeight: 400, lineHeight: 1.5 },
    subtitle2: { fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.5 },
    body1: { fontSize: '1rem', fontWeight: 400, lineHeight: 1.5 },
    body2: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.5 },
    button: { fontSize: '0.875rem', fontWeight: 500, textTransform: 'none' },
    caption: { fontSize: '0.75rem', fontWeight: 400, lineHeight: 1.4 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 20, textTransform: 'none', fontWeight: 500 },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08)' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { borderRadius: 16 },
        rounded: { borderRadius: 16 },
      },
    },
    MuiTextField: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: { '& .MuiOutlinedInput-root': { borderRadius: 12 } },
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: 8 } },
    },
    MuiBottomNavigation: {
      styleOverrides: { root: { height: 64 } },
    },
    MuiBottomNavigationAction: {
      styleOverrides: { root: { minWidth: 64, paddingTop: 8 } },
    },
    MuiAppBar: {
      styleOverrides: { root: { boxShadow: 'none', borderBottom: '1px solid rgba(0,0,0,0.08)' } },
    },
  },
})

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#4db6c2', light: '#81e7f0', dark: '#006874', contrastText: '#00373d' },
    secondary: { main: '#b1c9ce', light: '#dfe6e8', dark: '#7f969b', contrastText: '#1c3438' },
    error: { main: '#ffb4ab', light: '#ffded9', dark: '#93000a', contrastText: '#690005' },
    warning: { main: '#fbbf24', contrastText: '#000000' },
    success: { main: '#34d399', contrastText: '#000000' },
    background: { default: '#191c1d', paper: '#1f2425' },
  },
  shape: { borderRadius: 12 },
  typography: lightTheme.typography,
  components: {
    ...lightTheme.components,
    MuiAppBar: {
      styleOverrides: { root: { boxShadow: 'none', borderBottom: '1px solid rgba(255,255,255,0.08)' } },
    },
    MuiCard: {
      styleOverrides: { root: { borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.3)' } },
    },
  },
})
