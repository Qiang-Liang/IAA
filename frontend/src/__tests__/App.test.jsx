import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from '../App';

// Mock the components
jest.mock('../components/Sidebar', () => {
  return function MockSidebar({ role }) {
    return <div data-testid="sidebar">Sidebar - {role}</div>;
  };
});

jest.mock('../components/Topbar', () => {
  return function MockTopbar() {
    return <div data-testid="topbar">Topbar</div>;
  };
});

// Mock the pages
jest.mock('../pages/Home', () => {
  return function MockHome() {
    return <div data-testid="home-page">Home Page</div>;
  };
});

jest.mock('../pages/LoginPage', () => {
  return function MockLoginPage() {
    return <div data-testid="login-page">Login Page</div>;
  };
});

jest.mock('../pages/RegisterPage', () => {
  return function MockRegisterPage() {
    return <div data-testid="register-page">Register Page</div>;
  };
});

jest.mock('../pages/ChatPage', () => {
  return function MockChatPage() {
    return <div data-testid="chat-page">Chat Page</div>;
  };
});

jest.mock('../pages/UserInfoPage', () => {
  return function MockUserInfoPage() {
    return <div data-testid="user-info-page">User Info Page</div>;
  };
});

jest.mock('../pages/ProgramList', () => {
  return function MockProgramList() {
    return <div data-testid="program-list-page">Program List Page</div>;
  };
});

jest.mock('../pages/FavoriteProgramList', () => {
  return function MockFavoriteProgramList() {
    return <div data-testid="favorite-program-page">Favorite Program Page</div>;
  };
});

jest.mock('../pages/ProgressCheckPage', () => {
  return function MockProgressCheckPage() {
    return <div data-testid="progress-check-page">Progress Check Page</div>;
  };
});

jest.mock('../pages/ManageUserPage', () => {
  return function MockManageUserPage() {
    return <div data-testid="manage-user-page">Manage User Page</div>;
  };
});

jest.mock('../pages/UploadProgramPage', () => {
  return function MockUploadProgramPage() {
    return <div data-testid="upload-program-page">Upload Program Page</div>;
  };
});

jest.mock('../pages/UploadCoursePage', () => {
  return function MockUploadCoursePage() {
    return <div data-testid="upload-course-page">Upload Course Page</div>;
  };
});

jest.mock('../components/ProtectedRoute', () => {
  return function MockProtectedRoute({ element, requiredType }) {
    return <div data-testid={`protected-route-${requiredType}`}>{element}</div>;
  };
});

const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('App Component', () => {
  test('renders without crashing', () => {
    renderWithRouter(<App />);
    expect(screen.getByTestId('home-page')).toBeInTheDocument();
  });

  test('renders home page at root path', () => {
    renderWithRouter(<App />);
    expect(screen.getByTestId('home-page')).toBeInTheDocument();
  });

  test('renders login page at /login path', () => {
    window.history.pushState({}, '', '/login');
    renderWithRouter(<App />);
    expect(screen.getByTestId('login-page')).toBeInTheDocument();
  });

  test('renders register page at /register path', () => {
    window.history.pushState({}, '', '/register');
    renderWithRouter(<App />);
    expect(screen.getByTestId('register-page')).toBeInTheDocument();
  });

  test('renders chat page at /chat path', () => {
    window.history.pushState({}, '', '/chat');
    renderWithRouter(<App />);
    expect(screen.getByTestId('chat-page')).toBeInTheDocument();
  });

  test('renders user info page at /user path', () => {
    window.history.pushState({}, '', '/user');
    renderWithRouter(<App />);
    expect(screen.getByTestId('user-info-page')).toBeInTheDocument();
  });

  test('renders program list page at /program-list path', () => {
    window.history.pushState({}, '', '/program-list');
    renderWithRouter(<App />);
    expect(screen.getByTestId('program-list-page')).toBeInTheDocument();
  });

  test('renders favorite program page at /favorite-program path', () => {
    window.history.pushState({}, '', '/favorite-program');
    renderWithRouter(<App />);
    expect(screen.getByTestId('favorite-program-page')).toBeInTheDocument();
  });

  test('renders progress check page at /progress-check path', () => {
    window.history.pushState({}, '', '/progress-check');
    renderWithRouter(<App />);
    expect(screen.getByTestId('progress-check-page')).toBeInTheDocument();
  });

  test('renders protected route for sadmin manage user page', () => {
    window.history.pushState({}, '', '/sadmin/manage-user');
    renderWithRouter(<App />);
    expect(screen.getByTestId('protected-route-sadmin')).toBeInTheDocument();
    expect(screen.getByTestId('manage-user-page')).toBeInTheDocument();
  });

  test('renders protected route for cadmin upload program page', () => {
    window.history.pushState({}, '', '/cadmin/upload-program');
    renderWithRouter(<App />);
    expect(screen.getByTestId('protected-route-cadmin')).toBeInTheDocument();
    expect(screen.getByTestId('upload-program-page')).toBeInTheDocument();
  });

  test('renders protected route for cadmin upload course page', () => {
    window.history.pushState({}, '', '/cadmin/upload-course');
    renderWithRouter(<App />);
    expect(screen.getByTestId('protected-route-cadmin')).toBeInTheDocument();
    expect(screen.getByTestId('upload-course-page')).toBeInTheDocument();
  });
}); 