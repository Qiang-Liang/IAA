// src/pages/__tests__/ProgramList.test.jsx
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProgramList from '../ProgramList';

jest.mock('../../api');
jest.mock('../../api.js');

test('shows total programs and program cards', async () => {
  render(
    <BrowserRouter>
      <ProgramList />
    </BrowserRouter>
  );

  await screen.findByText(/Total\s+20\s+Programs/i);
  expect(screen.getAllByText(/Program \d+/i).length).toBeGreaterThan(0);
});
