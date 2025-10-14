import React, { useState, useEffect } from "react";
import EditIcon from "@mui/icons-material/Edit";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import ShareIcon from "@mui/icons-material/Share";
import BadgeIcon from "@mui/icons-material/Badge";
import EditProspectiveAcademicInfoCard from "./EditProspectiveAcademicInfoCard";
import { getUserInfo } from "../api";

const PropectiveAcademicInfoCard = () => {
  const [academicData, setAcademicData] = useState(null);
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const user = await getUserInfo();
        setAcademicData({
          academicBackground: user.academic_background || "",
          interests: user.interest || "",
          careerAspirations: user.career_aspirations || "",
        });
      } catch (err) {
        console.error("Failed to load user academic data:", err);
      }
    };

    fetchData();
  }, []);

  if (!academicData) return <div className="text-center text-sm text-gray-500">Loading...</div>;

  return (
    <div className="bg-white shadow-md rounded-xl p-10 w-full md:w-[500px] relative border border-gray-200">
      {/* Edit button */}
      <div 
        className="absolute top-4 right-4 text-blue-600 cursor-pointer text-sm flex items-center gap-1"
        onClick={() => setShowEdit(true)}
      >
        <EditIcon sx={{ fontSize: 16 }} />
        Edit
      </div>

      <div className="text-xl font-bold mb-6">Academic Detail</div>

      {/* Academic Background */}
      <div className="mb-4">
        <div className="flex items-center gap-2 text-gray-800 font-medium mb-1">
          <MenuBookIcon fontSize="small" />
          Academic Background
        </div>
        <p className="text-sm text-gray-600 pl-6">{academicData.academicBackground}</p>
      </div>

      {/* Interests */}
      <div className="mb-4">
        <div className="flex items-center gap-2 text-gray-800 font-medium mb-1">
          <ShareIcon fontSize="small" />
          Interests
        </div>
        <p className="text-sm text-gray-600 pl-6">{academicData.interests}</p>
      </div>

      {/* Career Aspirations */}
      <div>
        <div className="flex items-center gap-2 text-gray-800 font-medium mb-1">
          <BadgeIcon fontSize="small" />
          Career Aspirations
        </div>
        <p className="text-sm text-gray-600 pl-6">{academicData.careerAspirations}</p>
      </div>

      {/* Edit card */}
      {showEdit && (
        <EditProspectiveAcademicInfoCard
          initialData={academicData}
          onClose={() => setShowEdit(false)}
          onSave={(updated) => {
            setAcademicData(updated);
            setShowEdit(false);
          }}
        />
      )}
    </div>
  );
};

export default PropectiveAcademicInfoCard;
