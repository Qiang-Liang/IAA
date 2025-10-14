import React, { useState, useEffect } from "react";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import ShareIcon from "@mui/icons-material/Share";
import BadgeIcon from "@mui/icons-material/Badge";
import { updateUserInfo } from "../api";

const EditProspectiveAcademicInfoCard = ({ initialData, onClose, onSave }) => {
  const [academicBackground, setAcademicBackground] = useState("");
  const [interests, setInterests] = useState("");
  const [careerAspirations, setCareerAspirations] = useState("");

  useEffect(() => {
    if (initialData) {
      setAcademicBackground(initialData.academicBackground || "");
      setInterests(initialData.interests || "");
      setCareerAspirations(initialData.careerAspirations || "");
    }
  }, [initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const updatedData = {
      academic_background: academicBackground,
      interest: interests,
      career_aspirations: careerAspirations,
    };

    try {
      await updateUserInfo(updatedData); // Call the backend interface to update
      onSave({
        academicBackground,
        interests,
        careerAspirations,
      });
      onClose();
    } catch (err) {
      console.error("Update failed:", err);
      alert("Failed to update user info.");
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/30 z-50">
      <div className="bg-white shadow-md rounded-xl p-8 w-[90%] md:w-[500px] border border-gray-200 relative">
        {/* Close button */}
        <div
          className="absolute top-4 right-4 text-gray-500 cursor-pointer text-sm hover:text-black"
          onClick={onClose}
        >
          ✕
        </div>

        <h2 className="text-xl font-bold mb-6">Edit Academic Detail</h2>

        <form onSubmit={handleSubmit}>
          {/* Academic Background */}
          <div className="mb-3">
            <div className="flex items-center gap-2 text-gray-800 mb-3">
              <MenuBookIcon fontSize="small" />
              <span className="font-medium text-sm">Academic Background</span>
            </div>
            <textarea
              value={academicBackground}
              onChange={(e) => setAcademicBackground(e.target.value)}
              className="w-full border border-gray-300 focus:outline-none focus:border-black text-sm bg-transparent resize-y min-h-[80px] py-2 px-3 rounded-md"
              rows={2}
            />
          </div>

          {/* Interests */}
          <div className="mb-3">
            <div className="flex items-center gap-2 text-gray-800 mb-3">
              <ShareIcon fontSize="small" />
              <span className="font-medium text-sm">Interests</span>
            </div>
            <textarea
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className="w-full border border-gray-300 focus:outline-none focus:border-black text-sm bg-transparent resize-y min-h-[80px] py-2 px-3 rounded-md"
              rows={2}
            />
          </div>

          {/* Career Aspirations */}
          <div className="mb-3">
            <div className="flex items-center gap-2 text-gray-800 mb-3">
              <BadgeIcon fontSize="small" />
              <span className="font-medium text-sm">Career Aspirations</span>
            </div>
            <textarea
              value={careerAspirations}
              onChange={(e) => setCareerAspirations(e.target.value)}
              className="w-full border border-gray-300 focus:outline-none focus:border-black text-sm bg-transparent resize-y min-h-[80px] py-2 px-3 rounded-md"
              rows={2}
            />
          </div>

          {/* Save button */}
          <div className="mt-6 flex justify-center">
            <button
              type="submit"
              className="bg-[#161B26] hover:bg-[#0f141e] text-white py-2 px-6 rounded-full transition w-full cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProspectiveAcademicInfoCard;
