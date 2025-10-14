jest.mock('../../api');

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PropectiveAcademicInfoCard from '../ProspectiveAcademicInfoCard';
import { getUserInfo } from '../../api';

test('loads data then open edit and save', async () => {
  getUserInfo.mockResolvedValueOnce({
    academic_background: 'BG',
    interest: 'AI',
    career_aspirations: 'SE',
  });

  render(<PropectiveAcademicInfoCard />);
  // First there will be Loading...
  expect(screen.getByText(/loading/i)).toBeInTheDocument();

  // After data is loaded, the fields appear
  expect(await screen.findByText('BG')).toBeInTheDocument();

  // Open edit dialog
  fireEvent.click(screen.getByText(/edit/i));

  // Click save in the dialog (updateUserInfo will be called even without changes, but we don't assert here)
  fireEvent.click(screen.getByRole('button', { name: /save/i }));
  // After saving, the dialog closes
  await waitFor(() => expect(screen.queryByText(/edit academic detail/i)).not.toBeInTheDocument());
});
