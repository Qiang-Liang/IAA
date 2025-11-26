import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ChatPage from './pages/ChatPage';
import UserInfoPage from './pages/UserInfoPage';
import ProfileEditPage from './pages/ProfileEditPage';
import AcademicEditPage from './pages/AcademicEditPage';
import ProgramList from './pages/ProgramList';
import FavoriteProgramList from './pages/FavoriteProgramList';
import ProgressCheckPage from './pages/ProgressCheckPage';
import ManageUserPage from './pages/ManageUserPage';
import UploadCoursePage from './pages/UploadCoursePage';
import ProtectedRoute from './components/ProtectedRoute';

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/profile" element={<UserInfoPage />} />
      <Route path="/profile/edit" element={<ProfileEditPage />} />
      <Route path="/academic/edit" element={<AcademicEditPage />} />
      {/* Legacy route - keep for backward compatibility */}
      <Route path="/user" element={<UserInfoPage />} />
      <Route path="/program-list" element={<ProgramList />} />
      <Route path="/favorite-program" element={<FavoriteProgramList />} />
      <Route path="/progress-check" element={<ProgressCheckPage />} />
      <Route
        path="/sadmin/manage-user"
        element={<ProtectedRoute element={<ManageUserPage />} requiredType="sadmin" />}
      />
      {/* Upload Course Page */}
      <Route
        path="/cadmin/upload-course"
        element={<ProtectedRoute element={<UploadCoursePage />} requiredType="cadmin" />}
      />
      {/* Redirect old upload routes to upload-course */}
      <Route
        path="/cadmin/upload-program"
        element={<Navigate to="/cadmin/upload-course" replace />}
      />
      <Route
        path="/cadmin/upload-pdf"
        element={<Navigate to="/cadmin/upload-course" replace />}
      />
    </Routes>
  );
};

export default App;