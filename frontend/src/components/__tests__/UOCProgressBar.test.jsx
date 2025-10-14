import { render, screen, fireEvent } from '@testing-library/react';
import UOCProgressBar from '../UOCProgressBar';

describe('UOCProgressBar', () => {
  test('renders user info, toggles specialisation, and shows progress segments', () => {
    const user = {
      accountName: 'Ada Lovelace',
      email: 'ada@lovelace.io',
      user_id: 'U123',
      program: '8543',
      specialization: 'AINS',
      enroll_year: '2024',
    };

    const { container } = render(
      <UOCProgressBar
        taken={36}
        enrolled={12}
        required={96}
        user={user}
        programName="Computer Science"
        specializationName="Artificial Intelligence"
      />
    );

    // Avatar initials + basic information
    expect(screen.getByText(/^AL$/)).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText(/U123/)).toBeInTheDocument();
    expect(screen.getByText(/ada@lovelace\.io/)).toBeInTheDocument();
    expect(screen.getByText(/EY 2024/)).toBeInTheDocument();

    // Program copy (Specialization row is not displayed when not expanded)
    expect(
      screen.getByText(/Computer Science \[8543\]/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Specialisation/i)).not.toBeInTheDocument();

    // Click to expand Specialisation
    fireEvent.click(screen.getByText(/Computer Science \[8543\]/));
    expect(screen.getByText(/Specialisation/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Artificial Intelligence \[AINS\]/)
    ).toBeInTheDocument();

    // Progress Digital Copywriting
    expect(screen.getByText('36 TAKEN')).toBeInTheDocument();
    expect(screen.getByText('12 ENROLLED')).toBeInTheDocument();
    expect(screen.getByText('48 REMAINING')).toBeInTheDocument();

    // Verify the width of the three sections of the progress bar (taken=36, enrolled=12, required=96)
    // 37.5% / 12.5% / 50%
    const bars = container.querySelectorAll(
      '.h-2.w-full.rounded-full.overflow-hidden.flex > div'
    );
    expect(bars.length).toBe(3);
    expect(bars[0]).toHaveStyle({ width: '37.5%' }); // taken
    expect(bars[1]).toHaveStyle({ width: '12.5%' }); // enrolled
    expect(bars[2]).toHaveStyle({ width: '50%' });   // remaining
  });

  test('handles missing names and zero progress gracefully', () => {
    const user = {
      accountName: '',
      email: '',
      user_id: '',
      program: '',
      specialization: '',
      enroll_year: '',
    };

    const { container } = render(
      <UOCProgressBar taken={0} enrolled={0} required={96} user={user} />
    );

    // Avatar question mark placeholder & Name placeholder
    expect(screen.getByText('?')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();

    // REMAINING full amount
    expect(screen.getByText('0 TAKEN')).toBeInTheDocument();
    expect(screen.getByText('0 ENROLLED')).toBeInTheDocument();
    expect(screen.getByText('96 REMAINING')).toBeInTheDocument();

    const bars = container.querySelectorAll(
      '.h-2.w-full.rounded-full.overflow-hidden.flex > div'
    );
    expect(bars.length).toBe(3);
    expect(bars[0]).toHaveStyle({ width: '0%' });
    expect(bars[1]).toHaveStyle({ width: '0%' });
    expect(bars[2]).toHaveStyle({ width: '100%' });
  });
});
