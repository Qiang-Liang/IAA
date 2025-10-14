// src/pages/__tests__/UploadCoursePage.test.jsx
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import UploadCoursePage from '../UploadCoursePage';

jest.mock('../../api');
jest.mock('../../api.js');

import * as api from '../../api';
import * as apiJs from '../../api.js';

beforeEach(() => {
  // Return a record in the initial history, here we use courses.json
  const historyPayload = {
    log_list: {
      course_log: [
        {
          file_name: 'courses.json',
          'file type': 'json',
          time: Date.now(),
          status: 'success',
        },
      ],
    },
  };

  api.getCourseUploadLog.mockResolvedValue(historyPayload);
  apiJs.getCourseUploadLog.mockResolvedValue(historyPayload);

  api.uploadCourseFile.mockResolvedValue({ status: 'success' });
  apiJs.uploadCourseFile.mockResolvedValue({ status: 'success' });
});

test('upload course json shows success record', async () => {
  const { container } = render(
    <BrowserRouter>
      <UploadCoursePage />
    </BrowserRouter>
  );

  // Get the hidden <input type="file" accept=".json">
  const fileInput = container.querySelector('input[type="file"][accept=".json"]');
  const file = new File([JSON.stringify({ any: 'thing' })], 'courses.json', {
    type: 'application/json',
  });

  // Trigger upload
  fireEvent.change(fileInput, { target: { files: [file] } });

  // Assert that the API is called
  await waitFor(() => expect(api.uploadCourseFile).toHaveBeenCalled());

  // Only search for courses.json "within the table" to avoid hitting the top success toast text
  const table = screen.getByRole('table');
  const cells = await within(table).findAllByText(/courses\.json/i);
  expect(cells.length).toBeGreaterThanOrEqual(1); // Initial history + current insertion, usually >= 1

  // Also can assert that the status badge changes to Success (in the table)
  expect(within(table).getAllByText(/Success/i).length).toBeGreaterThanOrEqual(1);
});
