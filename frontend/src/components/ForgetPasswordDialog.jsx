import React, { useState, useEffect } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Box, Typography, Alert } from "@mui/material";
import { sendVerificationCode, resetPasswordWithCode } from "../api";

const ForgetPasswordDialog = ({ open, onClose }) => {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [alert, setAlert] = useState({ type: "", message: "" });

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

  const handleSendCode = async () => {
    if (!email) {
      setAlert({ type: "error", message: "Please enter your email." });
      return;
    }
    setSending(true);
    try {
      await sendVerificationCode(email);
      setCountdown(60);
      setAlert({ type: "success", message: "Verification code sent!" });
    } catch {
      setAlert({ type: "error", message: "Failed to send code." });
    }
    setSending(false);
  };

  const handleReset = async () => {
    setAlert({ type: "", message: "" });
    if (!email || !code || !newPassword || !confirmPassword) {
      setAlert({ type: "error", message: "Please fill all fields." });
      return;
    }
    if (getPasswordError(newPassword)) {
      setPasswordError(getPasswordError(newPassword));
      return;
    }
    if (newPassword !== confirmPassword) {
      setConfirmError("Passwords do not match.");
      return;
    }
    try {
      const res = await resetPasswordWithCode({ email, code, newPassword });
      if (res.status === "success" || res.status === "Success") {
        setAlert({ type: "success", message: "Password reset successfully!" });
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setAlert({ type: "error", message: res.msg || "Reset failed." });
      }
    } catch {
      setAlert({ type: "error", message: "Reset failed." });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ textAlign: "center", fontWeight: "bold" }}>Reset Password</DialogTitle>
      <DialogContent>
        <Box display="flex" flexDirection="column" gap={2} mt={1}>
          {alert.message && (
            <Alert severity={alert.type} onClose={() => setAlert({ type: "", message: "" })}>
              {alert.message}
            </Alert>
          )}
          <TextField
            label="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            fullWidth
            size="small"
            autoFocus
          />
          <Box display="flex" alignItems="center" gap={1}>
            <TextField
              label="Verification Code"
              value={code}
              onChange={e => setCode(e.target.value)}
              fullWidth
              size="small"
            />
            <Button
              onClick={handleSendCode}
              disabled={sending || countdown > 0}
              variant="outlined"
              size="small"
              sx={{ minWidth: 120 }}
            >
              {countdown > 0 ? `Resend in ${countdown}s` : (sending ? "Sending..." : "Send Code")}
            </Button>
          </Box>
          <TextField
            label="New Password"
            type="password"
            value={newPassword}
            onChange={e => {
              setNewPassword(e.target.value);
              setPasswordError(getPasswordError(e.target.value));
              setConfirmError(""); // Clear the confirmation password error
            }}
            error={!!passwordError}
            helperText={passwordError}
            fullWidth
            size="small"
          />
          <TextField
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={e => {
              setConfirmPassword(e.target.value);
              setConfirmError(e.target.value !== newPassword ? "Passwords do not match." : "");
            }}
            error={!!confirmError}
            helperText={confirmError}
            fullWidth
            size="small"
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ justifyContent: "center", pb: 2 }}>
        <Button onClick={onClose} variant="outlined" color="secondary">
          Cancel
        </Button>
        <Button onClick={handleReset} variant="contained" color="primary">
          Reset Password
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ForgetPasswordDialog;