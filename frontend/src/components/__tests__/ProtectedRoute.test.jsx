import { render, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../ProtectedRoute';

function ProtectedPage() { return <div>Secret</div>; }
function LoginPage() { return <div>Login</div>; }

test('redirects to login when not authenticated', async () => {
  window.localStorage.clear(); // Ensure not logged in path

  const { queryByRole, findByText } = render(
    <MemoryRouter initialEntries={['/secret']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/secret" element={<ProtectedPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );

  // Wait for loading to disappear (progress bar role=progressbar)
  await waitFor(() => expect(queryByRole('progressbar')).not.toBeInTheDocument());
  // Then assert that it's on login
  expect(await findByText(/login/i)).toBeInTheDocument();
});
