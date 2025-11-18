// UserInfoPage.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import EditIcon from "@mui/icons-material/Edit";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { getUserInfo } from "../api";

const UserInfoPage = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);

  const getInitials = (name) => {
    if (!name) return "?";
    const parts = name.trim().split(" ");
    const first = parts[0]?.[0]?.toUpperCase() || "";
    const last = parts[1]?.[0]?.toUpperCase() || "";
    return first + last;
  };


  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await getUserInfo();
        console.log("=== USER INFO DEBUG ===");
        console.log("Full user object:", user);
        console.log("userType value:", user.userType);
        console.log("userType type:", typeof user.userType);
        console.log("Is enrolled?:", user.userType === "enrolled");
        console.log("======================");
        setCurrentUser(user);
      } catch (error) {
        console.error("Failed to fetch user info:", error);
        navigate("/login");
      }
    };

    fetchUser();
  }, [navigate]);

  const handleBack = () => {
    if (currentUser?.userType === "sadmin") {
      navigate("/sadmin/manage-user");
    } else if (currentUser?.userType === "cadmin") {
      navigate("/cadmin/upload-program");
    } else {
      navigate("/chat");
    }
  };

  const handleEdit = () => navigate("/profile/edit");

  if (!currentUser) {
    return <div className="text-center mt-10">Loading...</div>;
  }

  const role = currentUser.user_type;

  return (
    <div className="min-h-screen bg-white">
      {/* Top horizontal bar with logo */}
      <div className="bg-yellow-300 px-6 py-3 font-medium text-sm h-16 flex items-center">
        <button onClick={handleBack} className="flex items-center gap-2 cursor-pointer hover:text-white transition">
          <ArrowBackIcon fontSize="small" />
          Back to main page
        </button>
        <span className="text-2xl font-bold ml-auto">IAA</span>
        <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
      </div>

      {/* Main area */}
      <div className="flex justify-center items-start p-8">
        {/* Account information */}
        <div className="bg-white shadow-md rounded-xl p-12 w-full md:w-96 relative border border-gray-200">
          <button 
            className="absolute top-4 right-4 text-blue-600 hover:text-blue-800 cursor-pointer text-sm flex items-center gap-1 transition"
            onClick={handleEdit}
          >
            <EditIcon sx={{ fontSize: 16 }} />
            Edit
          </button>
          <div className="flex justify-center mb-4">
            <div className="w-24 h-24 rounded-full bg-gray-300 flex items-center justify-center text-4xl font-bold text-white">
              {getInitials(currentUser.accountName)}
            </div>
          </div>
          <div className="text-center text-xl font-bold mb-3">{currentUser.accountName}</div>
          <div className="text-center text-sm mb-3 text-gray-600">
            ID: {currentUser.user_id}
          </div>
          <div className="flex items-center justify-center gap-3 text-gray-600 text-sm mb-3">
            <LocalOfferOutlinedIcon fontSize="small" /> {currentUser.userType}
          </div>
          <div className="flex items-center justify-center gap-3 text-gray-600 text-sm">
            <EmailOutlinedIcon fontSize="small" /> {currentUser.email}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserInfoPage;
