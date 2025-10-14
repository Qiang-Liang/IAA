jest.mock('../../api');

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CreateAccountCard from '../CreateAccountCard';
import { registerUser } from '../../api';

test('create account calls API then onCreate & onClose', async () => {
  const onClose = jest.fn();
  const onCreate = jest.fn();
  render(<CreateAccountCard onClose={onClose} onCreate={onCreate} />);

  fireEvent.change(screen.getByPlaceholderText(/account name/i), { target: { value: 'Bob', name: 'account' }});
  fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'b@c.com', name: 'email' }});
  fireEvent.click(screen.getByRole('button', { name: /create/i }));

  await waitFor(() => expect(registerUser).toHaveBeenCalled());
  expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ name: 'Bob', email: 'b@c.com' }));
  expect(onClose).toHaveBeenCalled();
});

test('show error when API returns non-success', async () => {
  registerUser.mockResolvedValueOnce({ status: 'Fail', msg: 'bad' });
  render(<CreateAccountCard onClose={() => {}} onCreate={() => {}} />);
  fireEvent.change(screen.getByPlaceholderText(/account name/i), { target: { value: 'X', name: 'account' }});
  fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'x@y.com', name: 'email' }});
  fireEvent.click(screen.getByRole('button', { name: /create/i }));
  expect(await screen.findByText(/bad/i)).toBeInTheDocument();
});
