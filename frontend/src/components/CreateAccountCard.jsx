// src/components/CreateAccountCard.jsx
import React, { useState } from "react";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { registerUser } from "../api.js";

const CreateAccountCard = ({ onClose, onCreate }) => {
  

  const [form, setForm] = useState({
    account: "",
    email: "",
    // password: "",
    // confirm: "",
    role: "Enrolled",
  });

  const [error, setError] = useState("");


  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // if (form.password !== form.confirm) {
    //   alert("Passwords do not match");
    //   return;
    // }

    const roleMap = {
      "Enrolled": "Enrolled",
      "Prospective": "Prospective",
      "System Admin": "sadmin",
      "Course Admin": "cadmin",
    };

    const sendData = {
      accountName: form.account,
      email: form.email,
      password: "default123",
      userType: roleMap[form.role],
    };

    try {
      const res = await registerUser(sendData);

      if (res.status !== "Success") {
        throw new Error(res.msg || "Create failed");
      }

      const newUser = {
        name: sendData.accountName,
        type: sendData.userType.includes("Admin")
          ? sendData.userType[0] + "Admin"
          : sendData.userType,
        email: sendData.email,
        user_id: res.user_id,
      };

      onCreate(newUser);
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/30 z-50">
      <div className="bg-white rounded-2xl p-8 w-[360px] shadow-xl relative">
        <button
          className="absolute top-3 right-3 text-gray-400 hover:text-black text-lg"
          onClick={onClose}
        >
          ✕
        </button>

        <h2 className="text-xl font-bold mb-6">Create Account</h2>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Account Name */}
          <div className="flex items-center border-b border-gray-300">
            <PersonIcon className="text-gray-500 mr-3" />
            <input
              type="text"
              name="account"
              value={form.account}
              onChange={handleChange}
              placeholder="Account Name"
              className="w-full py-1 text-sm outline-none"
              required
            />
          </div>

          {/* Email */}
          <div className="flex items-center border-b border-gray-300">
            <EmailIcon className="text-gray-500 mr-3" />
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Email"
              className="w-full py-1 text-sm outline-none"
              required
            />
          </div>

          {/* Password */}
          {/* <div className="flex items-center border-b border-gray-300">
            <LockIcon className="text-gray-500 mr-3" />
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Password"
              className="w-full py-1 text-sm outline-none"
            />
          </div> */}

          {/* Confirm Password */}
          {/* <div className="flex items-center border-b border-gray-300">
            <CheckCircleIcon className="text-gray-500 mr-3" />
            <input
              type="password"
              name="confirm"
              value={form.confirm}
              onChange={handleChange}
              placeholder="Confirm Password"
              className="w-full py-1 text-sm outline-none"
            />
          </div> */}

          {/* Role selection */}
          <div className="grid grid-cols-2 gap-2 text-sm pt-2">
            {["Enrolled", "Prospective", "System Admin", "Course Admin"].map((role) => (
              <label key={role} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="role"
                  value={role}
                  checked={form.role === role}
                  onChange={handleChange}
                />
                {role}
              </label>
            ))}
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <button
            type="submit"
            className="mt-4 w-full bg-[#161B26] hover:bg-[#0f141e] text-white py-2 rounded-full"
          >
            Create
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateAccountCard;
