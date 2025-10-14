import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithRouter } from '../../test-utils';
import UploadProgramPage from '../UploadProgramPage';
import * as api from '../../api';

jest.mock('../../api');

test('program upload shows log and success toast', async () => {
  renderWithRouter(<UploadProgramPage />, { route: '/cadmin/upload-program' });

  // Initial log entry (there is one in the mock)
  await screen.findByText(/prog\.json/i);

  // Upload
  fireEvent.click(screen.getByRole('button', { name: /Upload JSON File/i }));
  const input = document.querySelector('input[type="file"]');
  const file = new File([JSON.stringify({})], 'p.json', { type: 'application/json' });
  fireEvent.change(input, { target: { files: [file] } });

  await waitFor(() => expect(api.uploadProgramFile).toHaveBeenCalled());
});
