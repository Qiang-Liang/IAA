import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import FavoriteProgramList from '../FavoriteProgramList';

jest.mock('../../api');
jest.mock('../../api.js');

import * as api from '../../api';
import * as apiJs from '../../api.js';

// Mock the child component and trigger onToggleFavorite deterministically
jest.mock('../../components/EnrolledProgramCard', () => {
  return function StubCard(props) {
    // Generate a unique aria-label using schoolName for easy clickability
    return (
      <div data-testid={`card-${props.schoolName}`}>
        <div>{props.programName}</div>
        <button
          aria-label={`unbookmark-${props.schoolName}`}
          onClick={props.onToggleFavorite}
        >
          Unbookmark
        </button>
      </div>
    );
  };
});

// mock useNavigate, convenient for assertion redirection
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

beforeEach(() => {
  jest.clearAllMocks();
});

const favs = [
  {
    "Program Code": "P1001",
    "Study Level": "Bachelor",
    "Program Name": "Program A",
    "Faculty": "Engineering",
    "Program Link": "#",
  },
  {
    "Program Code": "P2002",
    "Study Level": "Master",
    "Program Name": "Program B",
    "Faculty": "Science",
    "Program Link": "#",
  },
];

test('renders favorites for prospective user with correct count', async () => {
  api.getUserInfo.mockResolvedValueOnce({
    userType: 'prospective',
    favorite_program: favs,
  });
  apiJs.getUserInfo.mockResolvedValueOnce({
    userType: 'prospective',
    favorite_program: favs,
  });

  render(
    <BrowserRouter>
      <FavoriteProgramList />
    </BrowserRouter>
  );

  await screen.findByText(/My Favorite Programs \(2\)/i);
  expect(screen.getByText(/Program A/i)).toBeInTheDocument();
  expect(screen.getByText(/Program B/i)).toBeInTheDocument();
  expect(mockNavigate).not.toHaveBeenCalled();
});

test('non-prospective user redirects to /unauthorized', async () => {
  api.getUserInfo.mockResolvedValueOnce({
    userType: 'enrolled',
    favorite_program: [],
  });
  apiJs.getUserInfo.mockResolvedValueOnce({
    userType: 'enrolled',
    favorite_program: [],
  });

  render(
    <BrowserRouter>
      <FavoriteProgramList />
    </BrowserRouter>
  );

  await waitFor(() => {
    expect(mockNavigate).toHaveBeenCalledWith('/unauthorized');
  });
});

test('clicking Unbookmark triggers API and removes the card', async () => {
  // Prospective + 2 favorites
  api.getUserInfo.mockResolvedValueOnce({
    userType: 'prospective',
    favorite_program: favs,
  });
  apiJs.getUserInfo.mockResolvedValueOnce({
    userType: 'prospective',
    favorite_program: favs,
  });

  // cancel favorites API successfully
  api.bookmarkProgram.mockResolvedValueOnce({ status: 'ok' });
  apiJs.bookmarkProgram.mockResolvedValueOnce({ status: 'ok' });

  render(
    <BrowserRouter>
      <FavoriteProgramList />
    </BrowserRouter>
  );

  // Initial two
  await screen.findByText(/My Favorite Programs \(2\)/i);
  expect(screen.getByText(/Program A/i)).toBeInTheDocument();
  expect(screen.getByText(/Program B/i)).toBeInTheDocument();

  // Click the "Remove from Favorites" button for Program A
  // In FavoriteProgramList, set schoolName to programCode.toLowerCase()
  // P1001 -> 'p1001'
  const btn = screen.getByLabelText(/unbookmark-p1001/i);
  fireEvent.click(btn);

  // Assert that the API is called (the original input is "P1001" and "unbookmark")
  await waitFor(() => {
    expect(api.bookmarkProgram).toHaveBeenCalledWith('P1001', 'unbookmark');
  });

  // The list is updated to 1 item, Program A disappears, and Program B remains.
  await screen.findByText(/My Favorite Programs \(1\)/i);
  expect(screen.queryByText(/Program A/i)).not.toBeInTheDocument();
  expect(screen.getByText(/Program B/i)).toBeInTheDocument();
});
