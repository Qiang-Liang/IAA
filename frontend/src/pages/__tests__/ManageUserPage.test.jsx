import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ManageUserPage from '../ManageUserPage';

jest.mock('../../api');
jest.mock('../../api.js');

import * as api from '../../api';
import * as apiJs from '../../api.js';

jest.mock('../../components/CreateAccountCard', () => (props) => (
  <div data-testid="create-card">
    <button onClick={() => props.onCreate({
      accountName: 'NewUser',
      userType: 'enrolled',
      user_id: 'u3',
      email: 'new@ex.com',
      name: 'NewUser',
      type: 'enrolled',
    })}>
      __create__
    </button>
    <button onClick={props.onClose}>__close__</button>
  </div>
));
jest.mock('../../components/EditUserCard', () => (props) => (
  <div data-testid="edit-card">
    <button onClick={() => props.onSave({
      ...props.user,
      accountName: 'EditedName',
      name: 'EditedName',
    })}>
      __save__
    </button>
    <button onClick={props.onClose}>__close__</button>
  </div>
));

// mock useNavigate, easy to assert jump
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

// Make sure the method on a module exists and is jest.fn()
function ensureFn(mod, name) {
  if (!mod[name] || typeof mod[name] !== 'function' || !('mockResolvedValue' in mod[name])) {
    mod[name] = jest.fn();
  }
}

beforeEach(() => {
  jest.clearAllMocks();

  // Make sure these APIs are named jest.fn() in both namespaces.
  const names = [
    'getUserInfo',
    'getUserList',
    'deleteUser',
    'resetPassword',
    'createUser',
    'addUser',
    'updateUser',
  ];
  for (const n of names) {
    ensureFn(api, n);
    ensureFn(apiJs, n);
  }

  // Currently logged in user
  api.getUserInfo.mockResolvedValue({ user_id: 'u1' });
  apiJs.getUserInfo.mockResolvedValue({ user_id: 'u1' });

  // initial list
  const users = {
    user: [
      { accountName: 'Alice', userType: 'sadmin', user_id: 'u1', email: 'a@ex.com' },
      { accountName: 'Bob',   userType: 'cadmin', user_id: 'u2', email: 'b@ex.com' },
    ],
  };
  api.getUserList.mockResolvedValue(users);
  apiJs.getUserList.mockResolvedValue(users);

  // Operation class API
  api.deleteUser.mockResolvedValue({ status: 'ok' });
  apiJs.deleteUser.mockResolvedValue({ status: 'ok' });

  api.resetPassword.mockResolvedValue({ status: 'ok' });
  apiJs.resetPassword.mockResolvedValue({ status: 'ok' });

  // Compatible with two new/updated naming
  api.createUser.mockResolvedValue({ status: 'ok' });
  apiJs.createUser.mockResolvedValue({ status: 'ok' });
  api.addUser.mockResolvedValue({ status: 'ok' });
  apiJs.addUser.mockResolvedValue({ status: 'ok' });

  api.updateUser.mockResolvedValue({ status: 'ok' });
  apiJs.updateUser.mockResolvedValue({ status: 'ok' });

  // confirm Always "OK"
  jest.spyOn(window, 'confirm').mockReturnValue(true);
});

function renderPage() {
  return render(
    <BrowserRouter>
      <ManageUserPage />
    </BrowserRouter>
  );
}

test('renders initial user list', async () => {
  renderPage();

  const table = await screen.findByRole('table');
  const rows = within(table).getAllByRole('row');
  expect(rows.length).toBeGreaterThanOrEqual(3); // Header + 2 rows of data
  expect(within(table).getByText('Alice')).toBeInTheDocument();
  expect(within(table).getByText('Bob')).toBeInTheDocument();
});

test('click Delete removes row and shows success toast', async () => {
  renderPage();

  const table = await screen.findByRole('table');
  const bobCell = await within(table).findByText('Bob');
  const bobRow = bobCell.closest('tr');
  const delBtn = within(bobRow).getByRole('button', { name: /Delete/i });
  fireEvent.click(delBtn);

  await waitFor(() => expect(api.deleteUser).toHaveBeenCalledWith('u2'));
  await screen.findByText(/deleted successfully/i);

  // Bob disappears, but Alice remains
  expect(within(table).queryByText('Bob')).toBeNull();
  expect(within(table).getByText('Alice')).toBeInTheDocument();
});

test('click Reset Password calls API and shows success toast', async () => {
  renderPage();

  const table = await screen.findByRole('table');
  const aliceCell = await within(table).findByText('Alice');
  const aliceRow = aliceCell.closest('tr');
  const resetBtn = within(aliceRow).getByRole('button', { name: /Reset Password/i });
  fireEvent.click(resetBtn);

  await waitFor(() => expect(api.resetPassword).toHaveBeenCalledWith('u1'));
  await screen.findByText(/Password for "Alice" has been reset/i);
});


test('Create Account adds a new row and shows success toast', async () => {
  renderPage();
  const openBtn = await screen.findByRole('button', { name: /Create Account/i });
  fireEvent.click(openBtn);

  const card = await screen.findByTestId('create-card');
  fireEvent.click(within(card).getByText('__create__'));

  const table = await screen.findByRole('table');
  await screen.findByText(/created successfully/i);
  expect(within(table).getByText('NewUser')).toBeInTheDocument();
  expect(within(table).getByText('new@ex.com')).toBeInTheDocument();
});

test('Edit user updates row (smoke test)', async () => {
  renderPage();

  const table = await screen.findByRole('table');
  const bobCell = await within(table).findByText('Bob');
  const bobRow = bobCell.closest('tr');
  const editBtn = within(bobRow).getByRole('button', { name: /Edit/i });
  fireEvent.click(editBtn);

  const editCard = await screen.findByTestId('edit-card');
  fireEvent.click(within(editCard).getByText('__save__'));

  await screen.findByText('EditedName');
});
