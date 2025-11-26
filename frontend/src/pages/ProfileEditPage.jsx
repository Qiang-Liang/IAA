import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { InputBase, IconButton } from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { updateUserInfo, sendVerificationCode, getUserInfo } from "../api";

const ProfileEditPage = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailCode, setEmailCode] = useState('');
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [passwordError, setPasswordError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  const [form, setForm] = useState({
    account: "",
    email: "",
    password: "",
    confirm: "",
    status: "Enrolled",
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await getUserInfo();
        setCurrentUser(user);
        setForm({
          account: user.accountName || "",
          email: user.email || "",
          password: "",
          confirm: "",
          status: user.userType || "Enrolled",
        });
      } catch (error) {
        console.error("Failed to fetch user info:", error);
        navigate("/login");
      }
    };
    fetchUser();
  }, [navigate]);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  function getPasswordError(pwd) {
    if (!pwd) return '';
    if (pwd.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Z]/.test(pwd)) return 'Password must include an uppercase letter.';
    if (!/[a-z]/.test(pwd)) return 'Password must include a lowercase letter.';
    if (!/\d/.test(pwd)) return 'Password must include a number.';
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)) return 'Password must include a special character.';
    return '';
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (e.target.name === "password") {
      setPasswordError(getPasswordError(e.target.value));
    }
  };

  const handleBack = () => {
    navigate("/profile");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!emailCode) {
      alert("Please enter the verification code sent to your email.");
      return;
    }

    if (form.password !== form.confirm) {
      alert("Passwords do not match");
      return;
    }

    if (form.password && getPasswordError(form.password)) {
      alert(getPasswordError(form.password));
      return;
    }

    const updatedFields = {
      accountName: form.account,
      email: form.email,
      userType: form.status,
      emailCode: emailCode,
    };

    if (form.password) {
      updatedFields.password = form.password;
    }

    try {
      setLoading(true);
      await updateUserInfo(updatedFields);
      alert("Profile updated successfully!");
      navigate("/profile");
    } catch (error) {
      console.error("Update failed:", error);
      alert("Update failed.");
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return <div className="text-center mt-10">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Top bar with logo */}
      <div className="bg-yellow-300 px-6 py-3 font-medium text-sm h-16 flex items-center gap-3">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 hover:text-white transition cursor-pointer"
        >
          <ArrowBackIcon fontSize="small" />
          Back to Profile
        </button>
        <span className="text-2xl font-bold ml-auto">IAA</span>
        <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
      </div>

      {/* Main content */}
      <div className="flex justify-center items-start p-8">
        <div className="bg-white shadow-lg rounded-xl w-full max-w-2xl p-8">
          <h2 className="text-2xl font-bold mb-8 text-center">Edit Profile</h2>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Account Name */}
            <div className="flex items-center border-b border-gray-300 pb-2">
              <PersonIcon className="text-gray-500 mr-4" />
              <InputBase
                name="account"
                value={form.account}
                onChange={handleChange}
                placeholder="Account name"
                fullWidth
                className="py-2 text-base"
                required
              />
            </div>

            {/* Email */}
            <div className="flex items-center border-b border-gray-300 pb-2">
              <EmailIcon className="text-gray-500 mr-4" />
              <InputBase
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Email"
                type="email"
                fullWidth
                className="py-2 text-base"
                required
              />
            </div>

            {/* Verification Code */}
            <div className="flex items-center border-b border-gray-300 pb-2">
              <VerifiedUserIcon className="text-gray-500 mr-4" />
              <InputBase
                name="emailCode"
                value={emailCode}
                onChange={e => setEmailCode(e.target.value)}
                placeholder="Enter verification code"
                className="py-2 text-base"
                style={{ flex: 1 }}
                required
              />
              <button
                type="button"
                disabled={sending || countdown > 0}
                onClick={async () => {
                  if (!form.email) {
                    alert("Please enter your email first.");
                    return;
                  }
                  setSending(true);
                  try {
                    await sendVerificationCode(form.email);
                    setCountdown(60);
                  } catch (e) {
                    alert("Failed to send code.");
                  }
                  setSending(false);
                }}
                className="ml-3 text-blue-600 text-sm font-medium disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                {countdown > 0 ? `Resend in ${countdown}s` : (sending ? 'Sending...' : 'Send Code')}
              </button>
            </div>

            {/* New Password */}
            <div className="flex items-center border-b border-gray-300 pb-2">
              <LockIcon className="text-gray-500 mr-4" />
              <InputBase
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="New Password (optional)"
                type={showPassword ? "text" : "password"}
                fullWidth
                className="py-2 text-base"
              />
              <IconButton onClick={() => setShowPassword(!showPassword)} size="small">
                {showPassword ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
              </IconButton>
            </div>
            {passwordError && (
              <div className="text-sm text-red-500 mt-1 ml-12">{passwordError}</div>
            )}

            {/* Confirm Password */}
            <div className="flex items-center border-b border-gray-300 pb-2">
              <CheckCircleIcon className="text-gray-500 mr-4" />
              <InputBase
                name="confirm"
                value={form.confirm}
                onChange={handleChange}
                placeholder="Confirm password"
                type={showConfirm ? "text" : "password"}
                fullWidth
                className="py-2 text-base"
              />
              <IconButton onClick={() => setShowConfirm(!showConfirm)} size="small">
                {showConfirm ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
              </IconButton>
            </div>

            {/* User Type */}
            <div className="ml-12 mt-4">
              <div className="text-sm font-semibold text-gray-700 mb-2">User Type:</div>
              <div className="flex gap-8">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value="Enrolled"
                    checked={form.status === "Enrolled"}
                    onChange={handleChange}
                    className="mr-2"
                  />
                  <span className="text-base">Enrolled</span>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value="Prospective"
                    checked={form.status === "Prospective"}
                    onChange={handleChange}
                    className="mr-2"
                  />
                  <span className="text-base">Prospective</span>
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex gap-4 mt-8">
              <button
                type="button"
                onClick={handleBack}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-full font-semibold hover:bg-gray-300 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-[#161B26] text-white py-3 rounded-full font-semibold hover:bg-[#0f1419] transition disabled:opacity-50"
                disabled={loading}
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileEditPage;


