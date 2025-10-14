jest.mock('../../api');

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EditUserCard from '../EditUserCard';
import { updateUserByAdmin } from '../../api';

const user = { user_id: 'u1', accountName: 'Kate', userType: 'Enrolled' };

test('edit name and role then save', async () => {
  const onClose = jest.fn();
  const onSave = jest.fn();
  render(<EditUserCard user={user} onClose={onClose} onSave={onSave} />);

  fireEvent.change(screen.getByDisplayValue('Kate'), { target: { value: 'Kate2', name: 'name' } });
  fireEvent.click(screen.getByRole('radio', { name: /prospective/i }));

  fireEvent.click(screen.getByRole('button', { name: /save/i }));
  await waitFor(() => expect(updateUserByAdmin).toHaveBeenCalled());
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ accountName: 'Kate2', userType: 'Prospective' }));
  expect(onClose).toHaveBeenCalled();
});
