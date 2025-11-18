import React, { useEffect, useState } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import { Navigate } from 'react-router-dom';
import { getUserInfo } from '../api';

function ProtectedRoute({ element, requiredType }) {
  const [authState, setAuthState] = useState({ loading: true, isAllowed: false });

  useEffect(() => {
    const checkPermission = async () => {
      try {
        const user = await getUserInfo();
        
        // Super admin (sadmin) can access all routes
        if (user.userType === 'sadmin') {
          setAuthState({ loading: false, isAllowed: true });
        } else if (!requiredType || user.userType === requiredType) {
          setAuthState({ loading: false, isAllowed: true });
        } else {
          setAuthState({ loading: false, isAllowed: false });
        }
      } catch (err) {
        setAuthState({ loading: false, isAllowed: false });
      }
    };

    checkPermission();
  }, [requiredType]);

  if (authState.loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <CircularProgress />
      </div>
    );
  }

  return authState.isAllowed ? element : <Navigate to="/login" />;
}

export default ProtectedRoute;
