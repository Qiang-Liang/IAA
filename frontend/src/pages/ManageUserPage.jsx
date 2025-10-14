import React, { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import CreateAccountCard from "../components/CreateAccountCard";
import EditUserCard from "../components/EditUserCard";
import { getUserList, deleteUser, resetPassword } from "../api.js";
import { Alert, Collapse, Stack } from "@mui/material";
import { getUserInfo } from "../api";

const ManageUserPage = () => {
  const [showCreate, setShowCreate] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);


  const handleOpen = () => setShowCreate(true);
  const handleClose = () => setShowCreate(false);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const userData = await getUserInfo();
        setCurrentUserId(userData.user_id);

        const data = await getUserList();
        setUsers(data.user);
        setLoading(false);
      } catch (err) {
        console.error("Failed to fetch users:", err);
        setLoading(false);
      }
    };
    loadUsers();
  }, []);

  const handleDelete = async (user) => {
    if (!window.confirm(`Are you sure you want to delete ${user.accountName}?`)) return;

    try {
      await deleteUser(user.user_id);
      setUsers((prev) => prev.filter((u) => u.user_id !== user.user_id));
      setSuccessMessage(`User "${user.accountName}" deleted successfully`);

      // If the user being deleted is the currently logged-in user, force logout
      if (user.user_id === currentUserId) {
        setTimeout(() => {
          localStorage.removeItem("token");
          localStorage.removeItem("user_id");
          window.location.href = "/login";
        }, 500);
      } else {
        setTimeout(() => setSuccessMessage(null), 2000);
      }
    } catch (err) {
      alert(`Failed to delete user: ${err.message}`);
    }
  };

  const handleResetPassword = async (user) => {
    if (!window.confirm(`Reset password for ${user.accountName}?`)) return;

    try {
      await resetPassword(user.user_id);
      setSuccessMessage(`Password for "${user.accountName}" has been reset`);
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (err) {
      alert("Failed to reset password: " + err.message);
    }
  };

  const handleCreateUser = (newUser) => {
    setUsers((prev) => [...prev, newUser]);
    setSuccessMessage(`User "${newUser.name}" created successfully`);
    setTimeout(() => setSuccessMessage(null), 2000);
  };

  const handleUpdateUser = (updatedUser) => {
    const newUsers = users.map((u) =>
      u.email === updatedUser.email ? updatedUser : u
    );
    setUsers(newUsers);
  };

  return (
    <div className="flex h-screen">
      <Sidebar role="sadmin" />
      <div className="flex flex-col flex-1">
        <Topbar />

        {/* Top global floating window prompt */}
        <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4">
          <Collapse in={!!successMessage}>
            <Stack sx={{ width: '100%' }} spacing={2}>
              <Alert severity="success" onClose={() => setSuccessMessage(null)}>
                {successMessage}
              </Alert>
            </Stack>
          </Collapse>
        </div>

        <main className="flex-1 bg-gray-100 px-10 py-6 overflow-auto">
          <div className="flex justify-between items-center mb-4">
            <button
              onClick={handleOpen}
              className="bg-yellow-300 hover:bg-yellow-400 text-black font-semibold px-4 py-2 rounded shadow"
            >
              Create Account
            </button>
          </div>

          <div className="bg-white rounded shadow p-4">
            {loading ? (
              <p className="text-center">Loading...</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b text-gray-400 border-gray-200">
                  <tr>
                    <th className="py-3 px-4">Account Name</th>
                    <th className="py-3 px-4">User Type</th>
                    <th className="py-3 px-4">User Id</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Operation</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, idx) => (
                    <tr key={idx} className="border-b hover:bg-gray-50 border-gray-200">
                      <td className="py-4 px-4">{user.accountName || user.name}</td>
                      <td className="py-4 px-4">{user.userType || user.type}</td>
                      <td className="py-4 px-4">{user.user_id}</td>
                      <td className="py-4 px-4">{user.email}</td>
                      <td className="py-4 px-4 flex gap-2">
                        <button
                          className="bg-red-100 text-red-600 text-xs px-3 py-1 rounded hover:bg-red-200"
                          onClick={() => handleDelete(user)}
                        >
                          Delete
                        </button>
                        <button
                          className="bg-yellow-100 text-yellow-700 text-xs px-3 py-1 rounded hover:bg-yellow-200"
                          onClick={() => setEditingUser(user)}
                        >
                          Edit
                        </button>
                        <button
                          className="bg-blue-100 text-blue-700 text-xs px-3 py-1 rounded hover:bg-blue-200"
                          onClick={() => handleResetPassword(user)}
                        >
                          Reset Password
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {showCreate && (
            <CreateAccountCard onClose={handleClose} onCreate={handleCreateUser} />
          )}
          {editingUser && (
            <EditUserCard
              user={editingUser}
              onClose={() => setEditingUser(null)}
              onSave={handleUpdateUser}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default ManageUserPage;
