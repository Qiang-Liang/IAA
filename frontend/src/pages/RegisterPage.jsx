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
import AnimatedBackground from '../components/AnimatedBackground';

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
  const [agreedToTerms, setAgreedToTerms] = useState(false);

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

    if (!agreedToTerms) {
      setErrorMsg('Please agree to the Privacy Policy and Terms of Use.');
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
    <AnimatedBackground />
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

    <div className="relative flex min-h-screen overflow-hidden">
      <div className="sunrise-orb sunrise-orb--left w-[620px] h-[620px] -left-48 -top-36"></div>
      <div className="sunrise-orb sunrise-orb--right w-[520px] h-[520px] right-[-180px] bottom-[-120px]"></div>
      <div className="absolute inset-0 bg-gradient-to-br from-yellow-200/22 via-transparent to-white pointer-events-none"></div>

      <div className="relative z-10 flex flex-1 flex-col lg:flex-row">
        {/* Left introduction */}
        <div className="flex-1 flex items-center justify-center px-10 lg:px-20 py-12">
          <div className="max-w-xl">
            <p className="uppercase tracking-[0.3em] text-xs text-slate-600/80 mb-5">
              Create your IAA account
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6 leading-snug">
              Build a personalised study pathway with an intelligent academic advisor.
            </h2>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              Use a single account to connect course planning, academic progress, and AI conversations.
              Complete registration to explore every academic possibility in one platform and stay in control of your learning rhythm.
            </p>
          </div>
        </div>

        {/* Right registration form */}
        <div className="flex-1 flex items-center justify-center px-6 pb-12 lg:px-16">
          <form
            className="surface-gradient rounded-3xl w-full max-w-lg px-8 py-10 text-slate-800"
            onSubmit={handleSubmit}
          >
            <h2 className="text-3xl font-semibold mb-8 text-center text-slate-900">Register</h2>

            {/* Account name */}
            <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-4 py-3 mb-4 shadow-sm transition focus-within:border-yellow-400 focus-within:shadow-[0_12px_24px_-16px_rgba(234,179,8,0.55)]">
              <AccountCircle className="text-slate-500" />
              <input
                type="text"
                placeholder="Name"
                className="w-full bg-transparent outline-none text-sm md:text-base text-slate-700 placeholder:text-slate-400"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                required
              />
            </div>

            {/* Email */}
            <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-4 py-3 mb-4 shadow-sm transition focus-within:border-yellow-400 focus-within:shadow-[0_12px_24px_-16px_rgba(234,179,8,0.55)]">
              <Email className="text-slate-500" />
              <input
                type="email"
                placeholder="Email"
                className="w-full bg-transparent outline-none text-sm md:text-base text-slate-700 placeholder:text-slate-400"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {/* Send verification code */}
            <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-4 py-3 mb-4 shadow-sm">
              <VerifiedUserIcon className="text-slate-500" />
              <input
                type="text"
                placeholder="Enter verification code"
                className="w-full bg-transparent outline-none text-sm md:text-base text-slate-700 placeholder:text-slate-400"
                value={emailCode}
                onChange={(e) => setEmailCode(e.target.value)}
                required
              />
              <button
                type="button"
                disabled={sending || countdown > 0}
                onClick={handleSendCode}
                className="text-xs md:text-sm font-medium text-yellow-700 hover:text-yellow-600 disabled:text-slate-400 whitespace-nowrap transition"
              >
                {countdown > 0 ? `Resend in ${countdown}s` : (sending ? 'Sending…' : 'Send Code')}
              </button>
            </div>

            {/* Password */}
            <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-4 py-3 mb-4 shadow-sm transition focus-within:border-yellow-400 focus-within:shadow-[0_12px_24px_-16px_rgba(234,179,8,0.55)]">
              <Lock className="text-slate-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                className="w-full bg-transparent outline-none text-sm md:text-base text-slate-700 placeholder:text-slate-400"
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
                className="text-slate-400 hover:text-slate-600 transition"
              >
                {showPassword ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
              </button>
            </div>
            {passwordError && (
              <div className="text-xs text-red-500 mb-4 pl-1">{passwordError}</div>
            )}

            {/* Confirm password */}
            <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/80 px-4 py-3 mb-4 shadow-sm transition focus-within:border-yellow-400 focus-within:shadow-[0_12px_24px_-16px_rgba(234,179,8,0.55)]">
              <CheckCircleIcon className="text-slate-500" />
              <input
                type={showConfirm ? 'text' : 'password'}
                placeholder="Confirm Password"
                className="w-full bg-transparent outline-none text-sm md:text-base text-slate-700 placeholder:text-slate-400"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="text-slate-400 hover:text-slate-600 transition"
              >
                {showConfirm ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
              </button>
            </div>

            {/* User type selection */}
            <div className="rounded-2xl border border-white/40 bg-white/70 px-5 py-4 mb-6 shadow-sm">
              <span className="block text-sm font-semibold text-slate-600 mb-3">I am</span>
              <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="userType"
                    value="Enrolled"
                    checked={userType === 'Enrolled'}
                    onChange={() => setUserType('Enrolled')}
                  />
                  Enrolled
                </label>
                <label className="flex items-center gap-2">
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
            </div>

            {/* Privacy Policy and Terms Agreement */}
            <div className="mb-6 px-2">
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-slate-900 cursor-pointer"
                />
                <span className="text-sm text-slate-600 leading-relaxed">
                  By creating an account you're confirming you've read, understood and agree to the IAA{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      // TODO: Open Privacy Policy page/modal
                      console.log('Open Privacy Policy');
                    }}
                    className="text-slate-900 font-semibold hover:underline"
                  >
                    Privacy Policy
                  </button>
                  {' '}and{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      // TODO: Open Terms of Use page/modal
                      console.log('Open Terms of Use');
                    }}
                    className="text-slate-900 font-semibold hover:underline"
                  >
                    Terms of Use
                  </button>.
                </span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-gradient-to-r from-slate-900 via-slate-800 to-black text-white py-3 text-base font-semibold shadow-[0_20px_40px_-25px_rgba(17,24,39,0.85)] hover:shadow-[0_24px_48px_-20px_rgba(17,24,39,0.75)] transition-all duration-200"
            >
              Register
            </button>

            <p className="text-center mt-6 text-sm text-slate-500">
              Have an Account?{' '}
              <button
                type="button"
                className="text-slate-900 font-medium hover:underline"
                onClick={() => navigate('/login')}
              >
                Login
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>

    </>
  );
}

export default RegisterPage;