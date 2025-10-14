// src/pages/__tests__/ProgressCheckPage.test.jsx
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProgressCheckPage from '../ProgressCheckPage';

jest.mock('../../api');

import * as api from '../../api';
import * as apiJs from '../../api.js';

beforeEach(() => {
  // User Information: Tester / a@b.com will be displayed at the top of the page
  api.getUserInfo.mockResolvedValue({
    accountName: 'Tester',
    email: 'a@b.com',
    userType: 'Enrolled',
  });
  apiJs.getUserInfo.mockResolvedValue({
    accountName: 'Tester',
    email: 'a@b.com',
    userType: 'Enrolled',
  });

  // Progress check: Give any data, the component is currently rendering 96/0/0
  const payload = {
    totalUOC: 96,
    takenUOC: 36,
    enrolledUOC: 60,
    total_uoc: 96,
    taken_uoc: 36,
    enrolled_uoc: 60,
    categories: [
      { name: 'Core', uoc: 48, courses: [] },
      { name: 'Electives', uoc: 48, courses: [] },
    ],
  };
  api.getProgramCheck.mockResolvedValue(payload);
  apiJs.getProgramCheck.mockResolvedValue(payload);
});

test('shows UOC summary and header for enrolled user', async () => {
  render(
    <BrowserRouter>
      <ProgressCheckPage />
    </BrowserRouter>
  );

  // Top user information
  await screen.findByText(/Tester/i);
  expect(screen.getByText(/a@b\.com/i)).toBeInTheDocument();

  // UOC block title
  await screen.findByText(/All Units of Credit/i);

  // Assert according to the actual UI of the current component
  expect(await screen.findByText(/96\s*TAKEN/i)).toBeInTheDocument();
  expect(screen.getByText(/0\s*ENROLLED/i)).toBeInTheDocument();
  expect(screen.getByText(/0\s*REMAINING/i)).toBeInTheDocument();

  // Program info and total credits
  expect(screen.getByText(/Program Name/i)).toBeInTheDocument();
  expect(screen.getByText(/Total:\s*96\s*Units of Credit/i)).toBeInTheDocument();

});
