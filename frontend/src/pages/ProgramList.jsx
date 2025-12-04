import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import SchoolIcon from "@mui/icons-material/School";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import { getUserInfo, updateUserInfo } from "../api";

const ProgramList = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  // User academic information
  const [userAcademicInfo, setUserAcademicInfo] = useState({
    enroll_year: "",
    degree: "",
    program: "",
    specialization: "",
    previous_degree: "",
    previous_program: "",
    previous_year: ""
  });
  const [isEditingAcademic, setIsEditingAcademic] = useState(false);
  const [editedAcademicInfo, setEditedAcademicInfo] = useState({});
  const [isSavingAcademic, setIsSavingAcademic] = useState(false);

  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const user = await getUserInfo();
        
        // Load user academic information
        setUserAcademicInfo({
          enroll_year: user.enroll_year || "",
          degree: user.degree || "",
          program: user.program || "",
          specialization: user.specialization || "",
          previous_degree: user.previous_degree || "",
          previous_program: user.previous_program || "",
          previous_year: user.previous_year || ""
        });
      } catch (err) {
        console.error("Auth failed:", err);
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    fetchUserInfo();
  }, [navigate]);

  // Handle academic information edit
  const handleEditAcademic = () => {
    setEditedAcademicInfo({ ...userAcademicInfo });
    setIsEditingAcademic(true);
  };

  const handleCancelEditAcademic = () => {
    setIsEditingAcademic(false);
    setEditedAcademicInfo({});
  };

  const handleSaveAcademic = async () => {
    setIsSavingAcademic(true);
    try {
      await updateUserInfo({
        enroll_year: editedAcademicInfo.enroll_year,
        degree: editedAcademicInfo.degree,
        program: editedAcademicInfo.program,
        specialization: editedAcademicInfo.specialization,
        previous_degree: editedAcademicInfo.previous_degree,
        previous_program: editedAcademicInfo.previous_program,
        previous_year: editedAcademicInfo.previous_year
      });
      setUserAcademicInfo({ ...editedAcademicInfo });
      setIsEditingAcademic(false);
      alert("Academic information updated successfully! AI will provide advice based on your new information.");
    } catch (err) {
      console.error("Failed to update academic info:", err);
      alert("Update failed: " + (err.message || "Unknown error"));
    } finally {
      setIsSavingAcademic(false);
    }
  };

  const handleAcademicFieldChange = (field, value) => {
    // Input validation based on field type
    let validatedValue = value;
    
    switch(field) {
      case 'enroll_year':
      case 'previous_year':
        // Only allow 4 digits
        validatedValue = value.replace(/\D/g, '').slice(0, 4);
        break;
      case 'program':
      case 'previous_program':
        // Only allow 4 digits
        validatedValue = value.replace(/\D/g, '').slice(0, 4);
        break;
      case 'specialization':
        // Only allow 6 uppercase letters
        validatedValue = value.replace(/[^A-Z]/gi, '').toUpperCase().slice(0, 6);
        break;
      default:
        validatedValue = value;
    }
    
    setEditedAcademicInfo(prev => ({
      ...prev,
      [field]: validatedValue
    }));
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-white">
        <Sidebar role="loading" />
        <div className="flex flex-col flex-1">
          <Topbar />
          <main className="p-6">Loading...</main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar role="enrolled" />
      <div className="flex flex-col flex-1">
        <Topbar />

        <main className="flex-1 bg-gray-100 px-10 py-6 overflow-y-auto">
          {/* User Academic Information Card */}
          <div className="bg-gradient-to-br from-yellow-50 to-white shadow-md rounded-xl p-6 mb-6 border border-yellow-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-800">My Academic Information</h2>
              {!isEditingAcademic ? (
                <button
                  onClick={handleEditAcademic}
                  className="flex items-center gap-2 px-4 py-2 bg-yellow-300 hover:bg-yellow-400 text-white rounded-lg transition"
                >
                  <EditIcon fontSize="small" />
                  Edit
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveAcademic}
                    disabled={isSavingAcademic}
                    className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition disabled:opacity-50"
                  >
                    <SaveIcon fontSize="small" />
                    {isSavingAcademic ? "Saving..." : "Save"}
                  </button>
                  <button
                    onClick={handleCancelEditAcademic}
                    disabled={isSavingAcademic}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition disabled:opacity-50"
                  >
                    <CancelIcon fontSize="small" />
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Enroll Year */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <CalendarMonthIcon fontSize="small" />
                  Enroll Year
                </div>
                {isEditingAcademic ? (
                  <input
                    type="text"
                    value={editedAcademicInfo.enroll_year || ""}
                    onChange={(e) => handleAcademicFieldChange("enroll_year", e.target.value)}
                    placeholder="e.g., 2023"
                    maxLength={4}
                    pattern="\d{4}"
                    title="Please enter 4 digits (e.g., 2023)"
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-300"
                  />
                ) : (
                  <div className="px-3 py-2 bg-white rounded-lg border border-gray-200">
                    {userAcademicInfo.enroll_year || <span className="text-gray-400">Not Set</span>}
                  </div>
                )}
              </div>

              {/* Degree */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <SchoolIcon fontSize="small" />
                  Degree
                </div>
                {isEditingAcademic ? (
                  <select
                    value={editedAcademicInfo.degree || ""}
                    onChange={(e) => handleAcademicFieldChange("degree", e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-300"
                  >
                    <option value="">Select Degree</option>
                    <option value="Bachelor">Bachelor</option>
                    <option value="Master">Master</option>
                    <option value="PhD">PhD</option>
                  </select>
                ) : (
                  <div className="px-3 py-2 bg-white rounded-lg border border-gray-200">
                    {userAcademicInfo.degree || <span className="text-gray-400">Not Set</span>}
                  </div>
                )}
              </div>

              {/* Program */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <MenuBookIcon fontSize="small" />
                  Program Code
                </div>
                {isEditingAcademic ? (
                  <input
                    type="text"
                    value={editedAcademicInfo.program || ""}
                    onChange={(e) => handleAcademicFieldChange("program", e.target.value)}
                    placeholder="e.g., 8543"
                    maxLength={4}
                    pattern="\d{4}"
                    title="Please enter 4 digits (e.g., 8543)"
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-300"
                  />
                ) : (
                  <div className="px-3 py-2 bg-white rounded-lg border border-gray-200">
                    {userAcademicInfo.program || <span className="text-gray-400">Not Set</span>}
                  </div>
                )}
              </div>

              {/* Specialization */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <WorkspacePremiumIcon fontSize="small" />
                  Specialization
                </div>
                {isEditingAcademic ? (
                  <input
                    type="text"
                    value={editedAcademicInfo.specialization || ""}
                    onChange={(e) => handleAcademicFieldChange("specialization", e.target.value)}
                    placeholder="e.g., COMPAQ"
                    maxLength={6}
                    pattern="[A-Z]{6}"
                    title="Please enter 6 uppercase letters (e.g., COMPAQ)"
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-300"
                  />
                ) : (
                  <div className="px-3 py-2 bg-white rounded-lg border border-gray-200">
                    {userAcademicInfo.specialization || <span className="text-gray-400">Not Set</span>}
                  </div>
                )}
              </div>
            </div>

            {/* Previous Education Section */}
            {(isEditingAcademic || userAcademicInfo.previous_degree || userAcademicInfo.previous_program) && (
              <>
                <div className="mt-6 mb-3 border-t pt-4">
                  <h3 className="text-lg font-semibold text-gray-700 mb-4">Previous Education (Optional)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Previous Degree */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-gray-700 font-medium">
                        <SchoolIcon fontSize="small" />
                        Previous Degree
                      </div>
                      {isEditingAcademic ? (
                        <select
                          value={editedAcademicInfo.previous_degree || ""}
                          onChange={(e) => handleAcademicFieldChange("previous_degree", e.target.value)}
                          className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-300"
                        >
                          <option value="">Select Previous Degree</option>
                          <option value="Bachelor">Bachelor</option>
                          <option value="Master">Master</option>
                        </select>
                      ) : (
                        <div className="px-3 py-2 bg-white rounded-lg border border-gray-200">
                          {userAcademicInfo.previous_degree || <span className="text-gray-400">Not Set</span>}
                        </div>
                      )}
                    </div>

                    {/* Previous Program */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-gray-700 font-medium">
                        <MenuBookIcon fontSize="small" />
                        Previous Program
                      </div>
                      {isEditingAcademic ? (
                        <input
                          type="text"
                          value={editedAcademicInfo.previous_program || ""}
                          onChange={(e) => handleAcademicFieldChange("previous_program", e.target.value)}
                          placeholder="e.g., 3778"
                          maxLength={4}
                          pattern="\d{4}"
                          title="Please enter 4 digits (e.g., 3778)"
                          className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-300"
                        />
                      ) : (
                        <div className="px-3 py-2 bg-white rounded-lg border border-gray-200">
                          {userAcademicInfo.previous_program || <span className="text-gray-400">Not Set</span>}
                        </div>
                      )}
                    </div>

                    {/* Previous Year */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-gray-700 font-medium">
                        <CalendarMonthIcon fontSize="small" />
                        Graduation Year
                      </div>
                      {isEditingAcademic ? (
                        <input
                          type="text"
                          value={editedAcademicInfo.previous_year || ""}
                          onChange={(e) => handleAcademicFieldChange("previous_year", e.target.value)}
                          placeholder="e.g., 2020"
                          maxLength={4}
                          pattern="\d{4}"
                          title="Please enter 4 digits (e.g., 2020)"
                          className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-300"
                        />
                      ) : (
                        <div className="px-3 py-2 bg-white rounded-lg border border-gray-200">
                          {userAcademicInfo.previous_year || <span className="text-gray-400">Not Set</span>}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {!isEditingAcademic && (!userAcademicInfo.degree || !userAcademicInfo.program) && (
              <div className="mt-4 p-3 bg-yellow-100 border border-yellow-300 rounded-lg">
                <p className="text-sm text-yellow-800">
                  💡 <strong>Tip:</strong> Please set your academic information to help AI provide more accurate advice based on your situation.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default ProgramList;
