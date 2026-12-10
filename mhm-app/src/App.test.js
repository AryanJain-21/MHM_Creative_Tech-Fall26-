import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

// These tests cover demo mode (sample data, no sign-in server), so they
// pass the same way whether or not mhm-app/.env holds real Supabase values.
jest.mock('./forms/formsService', () => ({
  ...jest.requireActual('./forms/formsService'),
  isApiConfigured: false,
}));

test('starts on the login page', () => {
  render(<App />);
  expect(screen.getByLabelText(/^email$/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /harvard med sso/i })).toBeInTheDocument();
});

test('signing in opens the dashboard', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /harvard med sso/i }));
  expect(screen.getByRole('heading', { name: /hello, jane doe/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /new referral/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /referral lookup/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /metrics/i })).toBeInTheDocument();
});
