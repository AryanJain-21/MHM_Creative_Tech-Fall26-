import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

test('starts on the login page', () => {
  render(<App />);
  expect(screen.getByLabelText(/username or email/i)).toBeInTheDocument();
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
