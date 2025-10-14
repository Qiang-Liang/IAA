// src/pages/__tests__/Home.test.jsx
import { render, screen, fireEvent } from '@testing-library/react';
import Home from '../Home';

// mock useNavigate, this does not require the actual installation of the router
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Home page', () => {
  test('renders hero heading and tagline', () => {
    render(<Home />);
    expect(
      screen.getByRole('heading', { name: /Intelligent Academic Advisor/i })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/AI-powered assistant for course planning/i)
    ).toBeInTheDocument();

    // Two main buttons exist
    expect(screen.getByRole('button', { name: /Log in/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Register/i })).toBeInTheDocument();
  });

  test('clicking "Log in" navigates to /login', () => {
    render(<Home />);
    fireEvent.click(screen.getByRole('button', { name: /Log in/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  test('clicking "Register" navigates to /register', () => {
    render(<Home />);
    fireEvent.click(screen.getByRole('button', { name: /Register/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/register');
  });
});
