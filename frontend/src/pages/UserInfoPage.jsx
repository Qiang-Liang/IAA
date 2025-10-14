// UserInfoPage.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import EditIcon from "@mui/icons-material/Edit";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import Avatar from "@mui/material/Avatar";
import EnrolledAcademicInfoCard from "../components/EnrolledAcademicInfoCard";
import PropectiveAcademicInfoCard from "../components/ProspectiveAcademicInfoCard";
import EditAccountCard from "../components/EditAccountCard";
import { getUserInfo } from "../api";

const UserInfoPage = () => {
  const navigate = useNavigate();
  const [showEdit, setShowEdit] = useState(false);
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
        console.log(user);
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

  const openEditCard = () => setShowEdit(true);
  const closeEditCard = () => setShowEdit(false);

  if (!currentUser) {
    return <div className="text-center mt-10">Loading...</div>;
  }

  const role = currentUser.user_type;

  return (
    <div className="min-h-screen bg-white">
      {/* Top horizontal bar */}
      <div className="bg-yellow-300 px-6 py-3 font-medium text-sm h-16 flex items-center">
        <span onClick={handleBack} className="cursor-pointer hover:text-white transition">
          {"<"} Back to main page
        </span>
      </div>

      {/* Main area */}
      <div className="flex flex-col md:flex-row justify-center items-start gap-20 p-8">
        {/* Left account information */}
        <div className="bg-white shadow-md rounded-xl p-12 w-full md:w-90 relative border border-gray-200">
          <div 
            className="absolute top-4 right-4 text-blue-600 cursor-pointer text-sm flex items-center gap-1"
            onClick={openEditCard}
          >
            <EditIcon sx={{ fontSize: 16 }} />
            Edit
          </div>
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

        {/* Right academic information */}
        {currentUser.userType === "Enrolled" && (
          <EnrolledAcademicInfoCard user={currentUser} />
        )}

        {currentUser.userType === "Prospective" && (
          <PropectiveAcademicInfoCard user={currentUser} />
        )}


      </div>

      {/* Pop-up edit card */}
      {showEdit && (
        <EditAccountCard
          user={currentUser}
          onClose={closeEditCard}
          onSave={(updatedUser) => setCurrentUser(updatedUser)}
        />
      )}
    </div>
  );
};

export default UserInfoPage;
