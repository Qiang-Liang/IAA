import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser, getUserInfo } from '../api.js';
import { Alert, Collapse, Stack } from '@mui/material';
import CircularProgress from '@mui/material/CircularProgress';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ForgetPasswordDialog from '../components/ForgetPasswordDialog';

function LoginPage() {
  const [accountId, setAccountId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false); // show password
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [showAlert, setShowAlert] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showForget, setShowForget] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const loginData = {
      user_id: accountId, 
      password,
    };

    try {
      const result = await loginUser(loginData);

      if (result.status === "Success") {
        setLoading(true);
        localStorage.setItem("token", result.token);
        setAlert({ type: 'success', message: 'Login successful' });
        setShowAlert(true);

        // Get current user information
        const userInfo = await getUserInfo();

        setTimeout(() => {
          setLoading(false);
          if (userInfo.userType === "sadmin") {
            navigate('/sadmin/manage-user');
          } else if (userInfo.userType === "cadmin") {
            navigate('/cadmin/upload-program');
          } else {
            navigate('/chat');
          }
        }, 1500);
      } else {
        // Password does not match
        setAlert({ type: 'error', message: result.msg || 'Invalid credentials.' });
        setShowAlert(true);
        setTimeout(() => setShowAlert(false), 2000);
      }
    } catch (err) {
      console.error('Login failed:', err);
      setAlert({ type: 'error', message: 'Something went wrong during login.' });
      setShowAlert(true);
      setTimeout(() => setShowAlert(false), 2000);
    }

  };

  return (
    <>
      {/* Loading animation mask after login */}
      {loading && (
        <div className="fixed inset-0 bg-white bg-opacity-70 flex items-center justify-center z-50">
          <CircularProgress />
        </div>
      )}
      
      {/* Global alert at the top of the page */}
      <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4">
        <Collapse in={showAlert}>
          <Stack sx={{ width: '100%' }} spacing={2}>
            <Alert severity={alert.type}>{alert.message}</Alert>
          </Stack>
        </Collapse>
      </div>
      
      <div className="flex min-h-screen">
        {/* Left introduction */}
        <div className="relative w-1/2 flex items-center justify-center overflow-hidden bg-white">
          <div className="absolute w-[80%] h-[80%] bg-yellow-300 transform -rotate-22 -left-1/5 top-0"></div>
          <div className="relative z-10 px-12 max-w-md">
            <h2 className="text-3xl md:text-4xl font-bold text-black mb-4 leading-snug">
              An AI-assisted <br />
              intelligent academic <br />
              advisor platform
            </h2>
            <p className="text-sm md:text-base text-black">
              We use artificial intelligence to help you make academic decisions, course planning and major change
              evaluations more easily – whether you are a freshman or about to graduate.
            </p>
          </div>
        </div>

        {/* Separator */}
      <div className="w-px bg-gray-300 mx-6 my-12 rounded-full"></div>

        {/* Right form area */}
        <div className="w-1/2 flex items-center justify-center bg-white">
          <div className="w-full max-w-sm px-6 py-10">
            <h1 className="text-3xl font-medium mb-8 text-center">Login</h1>

            <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Username input box */}
            <div className="flex items-center border-b border-gray-400 py-2">
              <AccountCircleIcon className="text-gray-500 mr-3" />
              <input
                type="text"
                placeholder="Name/Email"
                className="w-full focus:outline-none text-sm"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              />
            </div>

            {/* Password input box */}
            <div className="flex items-center border-b border-gray-400 py-2">
              <LockIcon className="text-gray-500 mr-3" />

              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                className="w-full focus:outline-none text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              {/* Eye icon: switch password visibility */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="ml-2 focus:outline-none"
              >
                {showPassword ? (
                  <VisibilityIcon className="text-gray-500" />
                ) : (
                  <VisibilityOffIcon className="text-gray-500" />
                )}
              </button>
            </div>
            
            {/* Login button */}
            <button
              type="submit"
              className="w-full bg-black text-white py-3 rounded-full hover:bg-gray-900 transition"
            >
              Login
            </button>
          </form>


            {/* Redirect to registration */}
            <p className="text-center mt-4 text-sm">
              Don't have account?{' '}
              <button
                type="button"
                className="text-blue-600 cursor-pointer hover:underline"
                onClick={() => navigate('/register')}
              >
                Register
              </button>
            </p>

            {/* Redirect to forgot password */}
            <p className="text-center mt-2 text-sm">
              <button
                type="button"
                className="text-blue-500 hover:underline"
                onClick={() => setShowForget(true)}
              >
                Forgot Password?
              </button>
            </p>
          </div>
        </div>    
      </div>
      {showForget && (
        <ForgetPasswordDialog open={showForget} onClose={() => setShowForget(false)} />
      )}
    </>
  );
}

export default LoginPage;