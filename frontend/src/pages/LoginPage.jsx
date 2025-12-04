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
import AnimatedBackground from '../components/AnimatedBackground';

function LoginPage() {
  const [accountId, setAccountId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false); // show password
  const [agreePolicy, setAgreePolicy] = useState(false); // privacy policy agreement
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [showAlert, setShowAlert] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showForget, setShowForget] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check privacy policy agreement
    if (!agreePolicy) {
      setAlert({ type: 'error', message: 'Please agree to the Privacy Policy to continue.' });
      setShowAlert(true);
      setTimeout(() => setShowAlert(false), 3000);
      return;
    }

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
        // Login failed - show generic error from backend
        setAlert({ type: 'error', message: result.msg || 'Invalid credentials.' });
        setShowAlert(true);
        setTimeout(() => setShowAlert(false), 3000);
      }
    } catch (err) {
      console.error('Login failed:', err);
      
      // Provide specific error messages based on error status
      let errorMessage = 'Something went wrong during login.';
      
      if (err.status === 404 || err.message?.includes('User not found')) {
        errorMessage = '❌ User not found. Please check your email/ID or register a new account.';
      } else if (err.status === 401 || err.message?.includes('Wrong password')) {
        errorMessage = '🔒 Incorrect password. Please try again or use "Forgot Password" to reset.';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setAlert({ type: 'error', message: errorMessage });
      setShowAlert(true);
      setTimeout(() => setShowAlert(false), 4000);
    }

  };

  return (
    <>
      <AnimatedBackground />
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
      
      <div className="relative flex min-h-screen overflow-hidden">
        <div className="sunrise-orb sunrise-orb--left w-[580px] h-[580px] -left-40 -top-32"></div>
        <div className="sunrise-orb sunrise-orb--right w-[520px] h-[520px] right-[-160px] bottom-[-160px]"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-200/20 via-transparent to-white pointer-events-none"></div>

        <div className="relative z-10 flex flex-1 flex-col lg:flex-row">
          {/* Left introduction */}
          <div className="flex-1 flex items-center justify-center px-10 lg:px-20 py-12">
            <div className="max-w-lg">
              <p className="uppercase tracking-[0.3em] text-xs text-slate-600/80 mb-5">
                Welcome back
              </p>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6 leading-snug">
                Rediscover your study momentum with an intelligent academic advisor.
              </h2>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                Leverage real-time data and course insights to stay in control of every stage of your academic journey — from planning and tracking to problem solving — all in one place.
                Sign in to continue your intelligent learning experience.
              </p>
            </div>
          </div>

          {/* Right form area */}
          <div className="flex-1 flex items-center justify-center px-6 pb-12 lg:px-16">
            <div className="surface-gradient rounded-3xl w-full max-w-md px-8 py-10 text-slate-800">
              <h1 className="text-3xl font-semibold mb-8 text-center text-slate-900">Login</h1>

              <form className="space-y-5" onSubmit={handleSubmit}>
                {/* Username input box */}
                <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-4 py-3 shadow-sm transition focus-within:border-yellow-400 focus-within:shadow-[0_12px_24px_-16px_rgba(234,179,8,0.55)]">
                  <AccountCircleIcon className="text-slate-500" />
                  <input
                    type="text"
                    placeholder="Name / Email"
                    className="w-full bg-transparent focus:outline-none text-sm md:text-base text-slate-700 placeholder:text-slate-400"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                  />
                </div>

                {/* Password input box */}
                <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-4 py-3 shadow-sm transition focus-within:border-yellow-400 focus-within:shadow-[0_12px_24px_-16px_rgba(234,179,8,0.55)]">
                  <LockIcon className="text-slate-500" />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    className="w-full bg-transparent focus:outline-none text-sm md:text-base text-slate-700 placeholder:text-slate-400"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />

                  {/* Eye icon: switch password visibility */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="ml-2 focus:outline-none text-slate-400 hover:text-slate-600 transition"
                  >
                    {showPassword ? (
                      <VisibilityIcon fontSize="small" />
                    ) : (
                      <VisibilityOffIcon fontSize="small" />
                    )}
                  </button>
                </div>
                
                {/* Privacy Policy Agreement */}
                <div className="flex items-start gap-3 px-2">
                  <input
                    type="checkbox"
                    id="privacy-policy"
                    checked={agreePolicy}
                    onChange={(e) => setAgreePolicy(e.target.checked)}
                    className="mt-1 w-4 h-4 text-yellow-400 bg-white border-gray-300 rounded focus:ring-yellow-400 focus:ring-2 cursor-pointer"
                  />
                  <label htmlFor="privacy-policy" className="text-xs text-slate-600 leading-relaxed cursor-pointer">
                    I agree to the{' '}
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        alert('Privacy Policy:\n\nWe collect and use your academic information solely for providing personalized academic advisory services. Your data is stored locally and will not be shared with third parties without your consent.\n\nFor detailed information, please contact the system administrator.');
                      }}
                      className="text-yellow-600 hover:text-yellow-500 font-medium underline"
                    >
                      Privacy Policy
                    </a>
                    {' '}and{' '}
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        alert('Terms of Service:\n\n1. This system is for academic advisory purposes only\n2. AI-generated advice should be verified independently\n3. Users are responsible for their academic decisions\n4. Uploaded files must comply with copyright laws\n\nFor complete terms, please contact the system administrator.');
                      }}
                      className="text-yellow-600 hover:text-yellow-500 font-medium underline"
                    >
                      Terms of Service
                    </a>
                  </label>
                </div>
                
                {/* Login button */}
                <button
                  type="submit"
                  disabled={!agreePolicy}
                  className={`w-full rounded-full py-3 text-base font-semibold transition-all duration-200 ${
                    agreePolicy 
                      ? 'bg-gradient-to-r from-slate-900 via-slate-800 to-black text-white shadow-[0_20px_40px_-25px_rgba(17,24,39,0.85)] hover:shadow-[0_24px_45px_-20px_rgba(17,24,39,0.75)]' 
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  Login
                </button>
              </form>

              {/* Redirect to registration */}
              <p className="text-center mt-6 text-sm text-slate-500">
                Don't have account?{' '}
                <button
                  type="button"
                  className="text-slate-900 font-medium hover:underline"
                  onClick={() => navigate('/register')}
                >
                  Register
                </button>
              </p>

              {/* Redirect to forgot password */}
              <p className="text-center mt-2 text-sm">
                <button
                  type="button"
                  className="text-yellow-600 hover:text-yellow-500 font-medium transition"
                  onClick={() => setShowForget(true)}
                >
                  Forgot Password?
                </button>
              </p>
            </div>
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