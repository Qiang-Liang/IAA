// src/components/__tests__/ForgetPasswordDialog.test.jsx
jest.mock('../../api');

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ForgetPasswordDialog from '../ForgetPasswordDialog';
import { sendVerificationCode, resetPasswordWithCode } from '../../api';
import { act } from '@testing-library/react';
jest.useFakeTimers();

test('send code & reset success', async () => {
  const onClose = jest.fn();
  render(<ForgetPasswordDialog open onClose={onClose} />);

  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'a@b.com' } });
  fireEvent.click(screen.getByRole('button', { name: /send code/i }));
  await waitFor(() => expect(sendVerificationCode).toHaveBeenCalledWith('a@b.com'));

  fireEvent.change(screen.getByLabelText(/verification code/i), { target: { value: '123456' } });
  fireEvent.change(screen.getByLabelText(/^new password$/i), { target: { value: 'Abcdef!1' } });
  fireEvent.change(screen.getByLabelText(/^confirm new password$/i), { target: { value: 'Abcdef!1' } });

  fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
  await waitFor(() => expect(resetPasswordWithCode).toHaveBeenCalled());

  await act(async () => {
    jest.advanceTimersByTime(1300);
  });
  await waitFor(() => expect(onClose).toHaveBeenCalled());
});
