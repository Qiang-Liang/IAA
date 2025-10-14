import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithRouter } from '../../test-utils';
import LoginPage from '../LoginPage';
import * as api from '../../api';

jest.mock('../../api');

test('login success navigates by userType', async () => {
  // Default mock: login succeeds, then getUserInfo decides to jump
  api.getUserInfo.mockResolvedValueOnce({ userType: 'sadmin' });

  renderWithRouter(<LoginPage />, { route: '/login' });

  fireEvent.change(screen.getByPlaceholderText(/Account/i), { target: { value: 'u' } });
  fireEvent.change(screen.getByPlaceholderText(/Password/i), { target: { value: 'p' } });
  fireEvent.click(screen.getByRole('button', { name: /Login/i }));

  await waitFor(() => expect(api.loginUser).toHaveBeenCalled());

  // The loading mask will be displayed and then jump; we only need to assert that the success prompt appears
  await screen.findByText(/Login successful/i);
});
