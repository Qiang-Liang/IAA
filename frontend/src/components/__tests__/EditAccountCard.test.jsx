jest.mock('../../api');

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EditAccountCard from '../EditAccountCard';
import { updateUserInfo, sendVerificationCode } from '../../api';

const user = { accountName: 'Tom', email: 't@e.com', userType: 'Enrolled', user_id: 'id1' };

test('sends code and saves with emailCode + optional password', async () => {
  const onClose = jest.fn();
  const onSave = jest.fn();

  render(<EditAccountCard user={user} onClose={onClose} onSave={onSave} />);

  // Send code
  fireEvent.click(screen.getByRole('button', { name: /send code/i }));
  await waitFor(() => expect(sendVerificationCode).toHaveBeenCalledWith('t@e.com'));

  // Input verification code and password
  fireEvent.change(screen.getByPlaceholderText(/verification code/i), { target: { value: '123456', name: 'emailCode' }});
  fireEvent.change(screen.getByPlaceholderText(/new password/i), { target: { value: 'Abcdef!1', name: 'password' }});
  fireEvent.change(screen.getByPlaceholderText(/confirm password/i), { target: { value: 'Abcdef!1', name: 'confirm' }});

  fireEvent.click(screen.getByRole('button', { name: /save/i }));
  await waitFor(() => expect(updateUserInfo).toHaveBeenCalled());

  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ emailCode: '123456' }));
  expect(onClose).toHaveBeenCalled();
});
