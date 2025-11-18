import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Sidebar from '../Sidebar';

// Wrap component to provide Router context
const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('Sidebar Component', () => {
  test('renders IAA logo', () => {
    renderWithRouter(<Sidebar role="enrolled" />);
    expect(screen.getByText('IAA')).toBeInTheDocument();
  });

  test('shows Chat and Program List for enrolled users', () => {
    renderWithRouter(<Sidebar role="enrolled" />);
    expect(screen.getByText('Chat')).toBeInTheDocument();
    expect(screen.getByText('Program List')).toBeInTheDocument();
    expect(screen.getByText('Progress Check')).toBeInTheDocument();
  });

  test('shows Chat and Program List for prospective users', () => {
    renderWithRouter(<Sidebar role="prospective" />);
    expect(screen.getByText('Chat')).toBeInTheDocument();
    expect(screen.getByText('Program List')).toBeInTheDocument();
    expect(screen.getByText('Favorite Program')).toBeInTheDocument();
  });

  test('shows Manage User for sadmin users', () => {
    renderWithRouter(<Sidebar role="sadmin" />);
    expect(screen.getByText('Manage User')).toBeInTheDocument();
  });

  test('shows Upload Program and Upload Course for cadmin users', () => {
    renderWithRouter(<Sidebar role="cadmin" />);
    expect(screen.getByText('Upload Program')).toBeInTheDocument();
    expect(screen.getByText('Upload Course')).toBeInTheDocument();
  });

  test('does not show Progress Check for non-enrolled users', () => {
    renderWithRouter(<Sidebar role="prospective" />);
    expect(screen.queryByText('Progress Check')).not.toBeInTheDocument();
  });

  test('does not show Favorite Program for enrolled users', () => {
    renderWithRouter(<Sidebar role="enrolled" />);
    expect(screen.queryByText('Favorite Program')).not.toBeInTheDocument();
  });
}); 