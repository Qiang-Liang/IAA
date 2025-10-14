// EnrolledAcademicInfoCard.jsx
import React, { useState } from "react";
import EditIcon from "@mui/icons-material/Edit";
import SchoolIcon from "@mui/icons-material/School";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import EditEnrolledAcademicInfoCard from "./EditEnrolledAcademicInfoCard";
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';

const EnrolledAcademicInfoCard = ({ user }) => {
  const [showEdit, setShowEdit] = useState(false);

  const [academicData, setAcademicData] = useState({
    enroll_year: user.enroll_year || "",
    degree: user.degree || "",
    program: user.program || "",
    specialization: user.specialization || "",
    courses: user.courses || [],
  });

  const openEditCard = () => setShowEdit(true);
  const closeEditCard = () => setShowEdit(false);

  return (
    <div className="bg-white shadow-md rounded-xl p-10 w-full md:w-[500px] relative border border-gray-200">
      <div 
        className="absolute top-4 right-4 text-blue-600 cursor-pointer text-sm flex items-center gap-1"
        onClick={openEditCard}
      >
        <EditIcon sx={{ fontSize: 16 }} />
        Edit
      </div>
      <div className="text-xl font-bold mb-4">Academic Detail</div>

      {/* Enroll year */}
      <div className="flex items-center justify-between mb-3 text-gray-800">
        <div className="flex items-center gap-2">
          <CalendarMonthIcon fontSize="small" /> Enroll year
        </div>
        <span className="text-sm text-gray-600">{academicData.enroll_year}</span>
      </div>

      {/* Degree */}
      <div className="flex items-center justify-between mb-3 text-gray-800">
        <div className="flex items-center gap-2">
          <SchoolIcon fontSize="small" /> Degree
        </div>
        <span className="text-sm text-gray-600">{academicData.degree}</span>
      </div>

      {/* Program */}
      <div className="flex items-center justify-between mb-3 text-gray-800">
        <div className="flex items-center gap-2">
          <MenuBookIcon fontSize="small" /> Program
        </div>
        <span className="text-sm text-gray-600">{academicData.program}</span>
      </div>

      {/* specialization */}
      <div className="flex items-center justify-between mb-3 text-gray-800">
        <div className="flex items-center gap-2">
          <WorkspacePremiumIcon fontSize="small" /> Specialization
        </div>
        <span className="text-sm text-gray-600">{academicData.specialization}</span>
      </div>

      {/* Courses */}
      <div className="mb-2 text-gray-800">
        <div className="flex items-center gap-2 mb-3">
          <FormatListBulletedIcon fontSize="small" /> Courses
        </div>

        <div className="pl-7 space-y-2">
          <div className="grid grid-cols-3 gap-4 text-sm font-medium text-gray-400">
            <span>Course Code</span>
            <span className="text-center">Status</span>
            <span className="text-right">Grade</span>
          </div>

          {academicData.courses.map((course, idx) => (
            <div key={idx} className="grid grid-cols-3 gap-4 text-sm text-gray-600">
              <span>{course.code}</span>
              <span className="text-center">{course.status}</span>
              <span className="text-right">
                {course.grade ? (
                  <span className={`inline-block px-2 py-0.5 rounded text-xs ${
                    course.grade === "Pass"
                      ? "bg-green-100 text-green-700"
                      : course.grade === "Failed"
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-500"
                  }`}>
                    {course.grade}
                  </span>
                ) : (
                  <span className="text-xs text-gray-400">None</span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Edit pop-up */}
      {showEdit && (
        <EditEnrolledAcademicInfoCard
          initialData={academicData}
          onClose={closeEditCard}
          onSave={(updatedData) => setAcademicData(updatedData)}
        />
      )}
    </div>
  );
};

export default EnrolledAcademicInfoCard;
