import { screen, fireEvent } from '@testing-library/react';
import { renderWithRouter } from '../../test-utils';
import UserInfoPage from '../UserInfoPage';
import * as api from '../../api';

jest.mock('../../api');

test('renders user info and opens edit', async () => {
  renderWithRouter(<UserInfoPage />, { route: '/me' });

  await screen.findByText(/Tester/i);
  expect(screen.getByText(/ID:/i)).toBeInTheDocument();
  expect(screen.getByText(/Enrolled/i)).toBeInTheDocument();

  // Open the Edit pop-up
  fireEvent.click(screen.getAllByText(/Edit/i)[0]);
});

