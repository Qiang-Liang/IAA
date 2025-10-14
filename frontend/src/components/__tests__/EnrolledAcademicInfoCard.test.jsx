jest.mock('../../api'); // The dialog inside will call updateUserInfo

import { render, screen, fireEvent } from '@testing-library/react';
import EnrolledAcademicInfoCard from '../EnrolledAcademicInfoCard';

const user = {
  enroll_year: '2023',
  degree: 'postgraduate',
  program: '8543',
  specialization: 'COMPSC',
  courses: [{ code: 'COMP9021', status: 'Taken', grade: 'Pass' }],
};

test('opens and closes edit dialog', () => {
  render(<EnrolledAcademicInfoCard user={user} />);
  fireEvent.click(screen.getByText(/edit/i));
  expect(screen.getByText(/edit academic detail/i)).toBeInTheDocument();
  // Close (click ✕)
  fireEvent.click(screen.getAllByText('✕')[0]);
  expect(screen.queryByText(/edit academic detail/i)).not.toBeInTheDocument();
});
