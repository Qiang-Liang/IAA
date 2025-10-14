import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import RegisterPage from '../RegisterPage';

jest.mock('../../api');
jest.mock('../../api.js');

import * as api from '../../api';
import * as apiJs from '../../api.js';

// mock useNavigate, assert jump to /login
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

beforeEach(() => {
  jest.clearAllMocks();
  // Set these two methods to jest.fn()
  api.sendVerificationCode = api.sendVerificationCode || jest.fn();
  apiJs.sendVerificationCode = apiJs.sendVerificationCode || jest.fn();
  api.registerUser = api.registerUser || jest.fn();
  apiJs.registerUser = apiJs.registerUser || jest.fn();

  api.sendVerificationCode.mockResolvedValue({ status: 'success' });
  apiJs.sendVerificationCode.mockResolvedValue({ status: 'success' });
  api.registerUser.mockResolvedValue({ status: 'Success', user_id: 'U123' });
  apiJs.registerUser.mockResolvedValue({ status: 'Success', user_id: 'U123' });
});

function renderPage() {
  return render(
    <BrowserRouter>
      <RegisterPage />
    </BrowserRouter>
  );
}

test('Send Code calls API and shows countdown', async () => {
  renderPage();

  // type email
  const emailInput = screen.getByPlaceholderText(/Email/i);
  fireEvent.change(emailInput, { target: { value: 'a@b.com' } });

  // click Send Code
  const sendBtn = screen.getByRole('button', { name: /Send Code/i });
  fireEvent.click(sendBtn);

  // API call
  await waitFor(() => expect(api.sendVerificationCode).toHaveBeenCalledWith('a@b.com'));

  // The button displays a countdown (the component sets countdown to 60)
  expect(await screen.findByRole('button', { name: /Resend in \d+s/i })).toBeInTheDocument();
});

test('successful register shows dialog with user id and navigates to login', async () => {
  renderPage();

  // Fill in the form (password must meet the rules)
  fireEvent.change(screen.getByPlaceholderText(/Account Name/i), { target: { value: 'Tester' } });
  fireEvent.change(screen.getByPlaceholderText(/^Email$/i), { target: { value: 'a@b.com' } });
  fireEvent.change(screen.getByPlaceholderText(/Enter verification code/i), { target: { value: '123456' } });
  fireEvent.change(screen.getByPlaceholderText(/^Password$/i), { target: { value: 'Aa1!aaaa' } });
  fireEvent.change(screen.getByPlaceholderText(/Confirm Password/i), { target: { value: 'Aa1!aaaa' } });

  // Submit
  fireEvent.submit(screen.getByRole('button', { name: /Register/i }).closest('form'));

  // Success pop-up window + display user id
  await screen.findByText(/Registration Successful/i);
  expect(screen.getByText(/U123/i)).toBeInTheDocument();

  // click Go to Login
  fireEvent.click(screen.getByRole('button', { name: /Go to Login/i }));
  expect(mockNavigate).toHaveBeenCalledWith('/login');
});

test('password mismatch shows error alert', async () => {
  renderPage();

  fireEvent.change(screen.getByPlaceholderText(/Account Name/i), { target: { value: 'Tester' } });
  fireEvent.change(screen.getByPlaceholderText(/^Email$/i), { target: { value: 'a@b.com' } });
  fireEvent.change(screen.getByPlaceholderText(/Enter verification code/i), { target: { value: '123456' } });
  fireEvent.change(screen.getByPlaceholderText(/^Password$/i), { target: { value: 'Aa1!aaaa' } });
  fireEvent.change(screen.getByPlaceholderText(/Confirm Password/i), { target: { value: 'different' } });

  fireEvent.submit(screen.getByRole('button', { name: /Register/i }).closest('form'));

  // Error message for the top Snackbar
  expect(await screen.findByText(/Passwords do not match!/i)).toBeInTheDocument();
});
