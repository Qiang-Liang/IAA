// src/components/EditUserCard.jsx
import React, { useState } from "react";
import PersonIcon from "@mui/icons-material/Person";
import LockIcon from "@mui/icons-material/Lock";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { updateUserByAdmin } from "../api.js"

const EditUserCard = ({ user, onClose, onSave }) => {
  const formatRole = (userType) => {
    switch (userType) {
      case "sadmin":
        return "System Admin";
      case "cadmin":
        return "Course Admin";
      case "Enrolled":
      case "Prospective":
        return userType;
      default:
        return "Enrolled";
    }
  };

  const [form, setForm] = useState({
    name: user.accountName || "",
    role: formatRole(user.userType) || "Enrolled",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const roleMap = {
      "Enrolled": "Enrolled",
      "Prospective": "Prospective",
      "System Admin": "sadmin",
      "Course Admin": "cadmin",
    };

    const updatedUser = {
      ...user,
      userType: roleMap[form.role],
      accountName: form.name,
    };

    const payload = {
      accountName: form.name,
      userType: roleMap[form.role],
    };

    try {
      await updateUserByAdmin(user.user_id, payload); // Use the encapsulated function
      onSave(updatedUser);
      onClose();  // Close the card
    } catch (err) {
      alert("Update failed: " + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-[360px] relative">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-black text-lg"
        >
          ✕
        </button>

        <h2 className="text-xl font-bold mb-6">Edit Account</h2>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Username */}
          <div className="flex items-center border-b border-gray-300">
            <PersonIcon className="text-gray-500 mr-3" />
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full py-1 text-sm outline-none bg-transparent text-gray-500"
              required
            />
          </div>

          {/* Role */}
          <div className="pt-2 text-sm">
            {["Enrolled", "Prospective"].includes(form.role) ? (
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Enrolled", value: "Enrolled" },
                  { label: "Prospective", value: "Prospective" },
                ].map(({ label, value }) => (
                  <label key={value} className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="role"
                      value={value}
                      checked={form.role === value}
                      onChange={handleChange}
                    />
                    {label}
                  </label>
                ))}
              </div>
            ) : (
              <div className="text-gray-500">
                <span className="font-medium">Role: </span>
                {form.role}
              </div>
            )}
          </div>


          <button
            type="submit"
            className="mt-4 w-full bg-[#161B26] hover:bg-[#0f141e] text-white py-2 rounded-full"
          >
            Save
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditUserCard;
