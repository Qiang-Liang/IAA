// src/components/__tests__/Topbar.smoke.test.jsx
import { renderWithRouter } from '../../test-utils';
import { screen } from '@testing-library/react';
import Topbar from '../Topbar';
import { getUserInfo } from '../../api';

// Mock before importing the component
jest.mock('../../api', () => ({
  getUserInfo: jest.fn().mockResolvedValue({ accountName: 'Tester', email: 't@e.com' }),
}));

test('Topbar fetches user info and shows initial', async () => {
  renderWithRouter(<Topbar />);

  // Wait for the avatar button to appear (there is an IconButton in the Topbar)
  await screen.findByRole('button');

  // Assert that the API is called
  expect(getUserInfo).toHaveBeenCalled();

  // Asserts that the initials are shown in the header
  expect(await screen.findByText(/^T$/)).toBeInTheDocument();
});
