import React, { useState, useEffect } from "react";
import { InputBase, IconButton } from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import CloseIcon from '@mui/icons-material/Close';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import { updateUserInfo, sendVerificationCode } from "../api";

const EditAccountCard = ({ user, onClose, onSave }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailCode, setEmailCode] = useState('');
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const [form, setForm] = useState({
    account: user.accountName || "",
    email: user.email || "",
    password: "",
    confirm: "",
    status: user.userType || "Enrolled",
  });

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
      onSave({ ...user, ...updatedFields });
      onClose();
    } catch (error) {
      console.error("Update failed:", error);
      alert("Update failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/30 z-50">
      <div className="bg-white rounded-xl shadow-lg w-[400px] p-6 relative">
        <button
          className="absolute top-3 right-3 text-gray-500 hover:text-black text-sm"
          onClick={onClose}
        >
          <CloseIcon fontSize="small" />
        </button>

        <h2 className="text-xl font-bold mb-6">Edit Account</h2>

        <form className="space-y-5 px-2 sm:px-6" onSubmit={handleSubmit}>
          <div className="flex items-center border-b border-gray-300">
            <PersonIcon className="text-gray-500 mr-5" />
            <InputBase
              name="account"
              value={form.account}
              onChange={handleChange}
              placeholder="Account name"
              fullWidth
              className="py-1 text-sm"
              required
            />
          </div>

          <div className="flex items-center border-b border-gray-300">
            <EmailIcon className="text-gray-500 mr-5" />
            <InputBase
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Email"
              type="email"
              fullWidth
              className="py-1 text-sm"
              required
            />
          </div>

          <div className="flex items-center border-b border-gray-300">
            <VerifiedUserIcon className="text-gray-500 mr-5" />
            <InputBase
              name="emailCode"
              value={emailCode}
              onChange={e => setEmailCode(e.target.value)}
              placeholder="Enter verification code"
              className="py-1 text-sm"
              style={{ flex: 1 }}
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
              className="ml-2 text-blue-600 text-xs"
            >
              {countdown > 0 ? `Resend in ${countdown}s` : (sending ? 'Sending...' : 'Send Code')}
            </button>
          </div>
          

          <div className="flex items-center border-b border-gray-300">
            <LockIcon className="text-gray-500 mr-5" />
            <InputBase
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="New Password (optional)"
              type={showPassword ? "text" : "password"}
              fullWidth
              className="py-1 text-sm"
            />
            <IconButton onClick={() => setShowPassword(!showPassword)} size="small">
              {showPassword ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
            </IconButton>
          </div>
          {passwordError && (
            <div className="text-xs text-red-500 mt-1">{passwordError}</div>
          )}

          <div className="flex items-center border-b border-gray-300">
            <CheckCircleIcon className="text-gray-500 mr-5" />
            <InputBase
              name="confirm"
              value={form.confirm}
              onChange={handleChange}
              placeholder="Confirm password"
              type={showConfirm ? "text" : "password"}
              fullWidth
              className="py-1 text-sm"
            />
            <IconButton onClick={() => setShowConfirm(!showConfirm)} size="small">
              {showConfirm ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
            </IconButton>
          </div>

          <div className="flex justify-center items-center gap-12 mt-2 text-sm">
            <label>
              <input
                type="radio"
                name="status"
                value="Enrolled"
                checked={form.status === "Enrolled"}
                onChange={handleChange}
                className="mr-1"
              />
              Enrolled
            </label>
            <label>
              <input
                type="radio"
                name="status"
                value="Prospective"
                checked={form.status === "Prospective"}
                onChange={handleChange}
                className="mr-1"
              />
              Prospective
            </label>
          </div>

          <button
            type="submit"
            className="w-full bg-[#161B26] text-white py-2 rounded-full mt-2"
            disabled={loading}
          >
            {loading ? "Saving..." : "Save"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditAccountCard;
