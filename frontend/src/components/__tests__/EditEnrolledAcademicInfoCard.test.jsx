jest.mock('../../api');

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EditEnrolledAcademicInfoCard from '../EditEnrolledAcademicInfoCard';
import { updateUserInfo } from '../../api';

const initialData = {
  enroll_year: '2024',
  degree: 'postgraduate',
  program: '8543',
  specialization: 'COMPSC',
  courses: [{ code: 'COMP9021', status: 'Taken', grade: 'Pass' }],
};

test('add course, fix code, then save', async () => {
  const onClose = jest.fn();
  const onSave = jest.fn();
  render(<EditEnrolledAcademicInfoCard initialData={initialData} onClose={onClose} onSave={onSave} />);

  // Add a course
  fireEvent.click(screen.getByText(/upload/i).nextSibling); // Add button next to "Upload"
  // There are two code input boxes, select the last one, and enter a valid code
  const codeInputs = screen.getAllByDisplayValue(/comp9021/i, { exact: false });
  // The above line may only match the first one, so it's easier to use all textboxes
  const textboxes = screen.getAllByRole('textbox');
  fireEvent.change(textboxes[textboxes.length - 1], { target: { value: 'COMP9999' }});

  // Save (button at bottom)
  fireEvent.click(screen.getByRole('button', { name: /save/i }));
  await waitFor(() => expect(updateUserInfo).toHaveBeenCalled());
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ program: '8543' }));
  expect(onClose).toHaveBeenCalled();
});
