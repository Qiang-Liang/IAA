import { render, screen, fireEvent } from '@testing-library/react';
import EnrolledProgramCard from '../EnrolledProgramCard';

test('shows favorite for prospective and fires toggle', () => {
  const onToggle = jest.fn();
  render(
    <EnrolledProgramCard
      degree="PG"
      programName="Prog"
      schoolName="School"
      facultyName="Faculty"
      programLink="https://x"
      userType="prospective"
      isFavorited={false}
      onToggleFavorite={onToggle}
    />
  );
  fireEvent.click(screen.getByRole('button')); // favorites button
  expect(onToggle).toHaveBeenCalled();
  expect(screen.getByRole('link', { name: /prog/i })).toHaveAttribute('href', 'https://x');
});
