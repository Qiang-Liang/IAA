import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerUser, sendVerificationCode} from '../api.js';
import {
  AccountCircle,
  Email,
  Lock,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { Alert, Snackbar, Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';

function RegisterPage() {
  const [accountName, setAccountName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userType, setUserType] = useState('Enrolled');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showAlert, setShowAlert] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [generatedUserId, setGeneratedUserId] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const navigate = useNavigate();

  const handleSendCode = async () => {
    if (!email) {
      setErrorMsg('Please enter your email before sending code.');
      setShowAlert(true);
      return;
    }

    setSending(true);
    try {
      const result = await sendVerificationCode(email);
      if (result.status === 'success') {
        setCountdown(60);
      } else {
        setErrorMsg(result.msg || 'Failed to send code');
        setShowAlert(true);
      }
    } catch (err) {
      setErrorMsg('Error sending code');
      setShowAlert(true);
    } finally {
      setSending(false);
    }
  }

  function getPasswordError(pwd) {
    if (pwd.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Z]/.test(pwd)) return 'Password must include an uppercase letter.';
    if (!/[a-z]/.test(pwd)) return 'Password must include a lowercase letter.';
    if (!/\d/.test(pwd)) return 'Password must include a number.';
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)) return 'Password must include a special character.';
    return '';
  }

  const handleSubmit = async (e) => {
    e.preventDefault();  // Prevent default refresh behavior

    if (!userType) {
      setErrorMsg('Please select user type.');
      setShowAlert(true);
      return;
    }

    if (password != confirmPassword) {
    setErrorMsg('Passwords do not match!');
    setShowAlert(true);
    return;
    }

    if (getPasswordError(password)) {
      setErrorMsg(getPasswordError(password));
      setShowAlert(true);
      return;
    }

    // data structure
    const data = {
      accountName,
      email,
      password,
      userType,
      emailCode
    };

    // submit to backend
    try {
      const result = await registerUser(data);
      if (result.status === "Success") {
        setGeneratedUserId(result.user_id);
        setOpenDialog(true);  // Open success dialog
      } else {
        setErrorMsg(result.msg || 'Registration failed.');
        setShowAlert(true);
      }
    } catch (err) {
      console.error('Registration error:', err);
      setErrorMsg('Something went wrong during registration.');
      setShowAlert(true);
    }


  };

  return (
  <>
    {/* Error prompt Alert */}
    <Snackbar open={showAlert} autoHideDuration={4000} onClose={() => setShowAlert(false)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
      <Alert onClose={() => setShowAlert(false)} severity="error" variant="filled" sx={{ width: '100%' }}>
        {errorMsg}
      </Alert>
    </Snackbar>

    {/* Registration success dialog */}
    <Dialog
      open={openDialog}
      onClose={() => setOpenDialog(false)}
      PaperProps={{
        sx: {
          borderRadius: 4,
          padding: 3,
          minWidth: 360,
          textAlign: 'center',
        },
      }}
    >
      <DialogTitle
        sx={{
          fontSize: '1.5rem',
          fontWeight: 'bold',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
        }}
      >
        <CheckCircleIcon color="success" sx={{ fontSize: 30 }} />
        Registration Successful
      </DialogTitle>

      <DialogContent>
        <p className="text-base text-gray-700 mt-2">
          Your user ID is:
        </p>
        <p className="text-xl font-semibold text-black mt-1">
          {generatedUserId}
        </p>
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'center', marginTop: 2 }}>
        <Button
          onClick={() => {
            setOpenDialog(false);
            navigate('/login');
          }}
          variant="contained"
          color="primary"
          sx={{
            px: 4,
            py: 1,
            fontWeight: 'bold',
            borderRadius: 2,
            textTransform: 'none',
          }}
        >
          Go to Login
        </Button>
      </DialogActions>
    </Dialog>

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
            We use artificial intelligence to help you make academic decisions,
            course planning and major change evaluations more easily – whether
            you are a freshman or about to graduate.
          </p>
        </div>
      </div>

      {/* Separator */}
     <div className="w-px bg-gray-300 mx-6 my-12 rounded-full"></div>

      {/* Right registration form */}
      <div className="w-1/2 flex items-center justify-center p-10">
        <form
          className="w-full max-w-md bg-white"
          onSubmit={handleSubmit}
        >
          <h2 className="text-2xl font-semibold mb-6 text-center">Register</h2>

          {/* Account name */}
          <div className="flex items-center border-b border-gray-400 px-3 py-2 mb-4">
            <AccountCircle className="text-gray-500 mr-2" />
            <input
              type="text"
              placeholder="Account Name"
              className="w-full outline-none text-sm"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              required
            />
          </div>

          {/* Email */}
          <div className="flex items-center border-b border-gray-400 px-3 py-2 mb-4">
            <Email className="text-gray-500 mr-2" />
            <input
              type="email"
              placeholder="Email"
              className="w-full outline-none text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

            {/* Send verification code */}
          <div className="flex items-center border-b border-gray-400 px-3 py-2 mb-4">
            <VerifiedUserIcon className="text-gray-500 mr-2" />

            {/* Verification code input box */}
            <input
              type="text"
              placeholder="Enter verification code"
              className="w-full outline-none text-sm"
              value={emailCode}
              onChange={(e) => setEmailCode(e.target.value)}
              required
            />

            {/* Send verification code button */}
          <button
            type="button"
            disabled={sending || countdown > 0}
            onClick={handleSendCode}
            className="text-sm text-blue-600 hover:underline ml-3 whitespace-nowrap"
            >
            {countdown > 0 ? `Resend in ${countdown}s` : (sending ? 'Sending...' : 'Send Code')}
          </button>
        </div>
          
          {/* Password */}
          <div className="flex items-center border-b border-gray-400 px-3 py-2 mb-4">
            <Lock className="text-gray-500 mr-2" />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              className="w-full outline-none text-sm"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPasswordError(getPasswordError(e.target.value));
              }}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="focus:outline-none text-gray-500"
            >
              {showPassword ? <Visibility /> : <VisibilityOff />}
            </button>
          </div>
          {passwordError && (
            <div className="text-xs text-red-500 mt-1">{passwordError}</div>
          )}


          {/* Confirm password */}
          <div className="flex items-center border-b border-gray-400 px-3 py-2 mb-4">
            <CheckCircleIcon className="text-gray-500 mr-2" />
            <input
              type={showConfirm ? 'text' : 'password'}
              placeholder="Confirm Password"
              className="w-full outline-none text-sm"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="focus:outline-none text-gray-500"
            >
              {showConfirm ? <Visibility /> : <VisibilityOff />}
            </button>
          </div>

          {/* User type selection */}
          <div className="flex items-center gap-6 mb-6 text-sm pl-10">
            <span className="mr-10 text-base">I am</span>
            <label className="flex items-center gap-1 mr-6">
              <input
                type="radio"
                name="userType"
                value="Enrolled"
                checked={userType === 'Enrolled'}
                onChange={() => setUserType('Enrolled')}
              />
              Enrolled
            </label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="userType"
                value="Prospective"
                checked={userType === 'Prospective'}
                onChange={() => setUserType('Prospective')}
              />
              Prospective
            </label>
          </div>

          <button
            type="submit"
            className="w-full bg-black text-white py-3 rounded-full text-lg hover:bg-gray-900"
          >
            Register
          </button>

          <p className="text-center mt-4 text-sm">
            Have an Account?{' '}
            <button
              type="button"
              className="text-blue-500 hover:underline"
              onClick={() => navigate('/login')}
            >
              Login
            </button>
          </p>
        </form>
      </div>
    </div>
    </>
  );
}

export default RegisterPage;