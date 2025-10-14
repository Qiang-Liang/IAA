// src/components/__tests__/EditProspectiveAcademicInfoCard.test.jsx
jest.mock('../../api');

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EditProspectiveAcademicInfoCard from '../EditProspectiveAcademicInfoCard';
import { updateUserInfo } from '../../api';

test('edit prospective fields and save', async () => {
  const onClose = jest.fn();
  const onSave = jest.fn();

  render(
    <EditProspectiveAcademicInfoCard
      initialData={{ academicBackground: 'bg', interests: 'ai', careerAspirations: 'dev' }}
      onClose={onClose}
      onSave={onSave}
    />
  );

  const areas = screen.getAllByRole('textbox'); // 3 textareas, in order: BG/Interests/Career
  fireEvent.change(areas[0], { target: { value: 'math' } });
  fireEvent.change(areas[1], { target: { value: 'ml' } });
  fireEvent.change(areas[2], { target: { value: 'se' } });

  fireEvent.click(screen.getByRole('button', { name: /save/i }));
  await waitFor(() => expect(updateUserInfo).toHaveBeenCalled());
  expect(onSave).toHaveBeenCalledWith({ academicBackground: 'math', interests: 'ml', careerAspirations: 'se' });
  expect(onClose).toHaveBeenCalled();
});
