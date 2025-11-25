import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import SchoolIcon from "@mui/icons-material/School";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import RemoveIcon from "@mui/icons-material/Remove";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import { getUserInfo, updateUserInfo } from "../api";

const AcademicEditPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enrollYear, setEnrollYear] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [degree, setDegree] = useState("");
  const [program, setProgram] = useState("");
  const [courses, setCourses] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const isValidCourseCode = (code) => /^[A-Z]{4}[0-9]{4}$/.test(code);
  const isValidEnrollYear = (year) => /^20\d{2}$/.test(year);
  const isValidProgram = (program) => /^\d{4}$/.test(program);
  const isValidSpecialization = (spec) => /^[A-Z]{6}$/.test(spec) || spec === "NO SPECIALISATION";
  const validDegrees = ["postgraduate", "undergraduate", "research"];

  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const user = await getUserInfo();
        setEnrollYear(user.enroll_year || "");
        setDegree(user.degree || "");
        setProgram(user.program || "");
        setSpecialization(user.specialization || "");
        setCourses(user.courses || []);
      } catch (err) {
        console.error("Failed to fetch user info:", err);
        setErrorMessage("Failed to load academic information.");
      } finally {
        setLoading(false);
      }
    };
    fetchUserInfo();
  }, []);

  const handleAddCourse = () => {
    setCourses([...courses, { code: "", status: "Enrolled", grade: "" }]);
  };

  const handleRemoveCourse = (idx) => {
    const updated = [...courses];
    updated.splice(idx, 1);
    setCourses(updated);
  };

  const updateCourse = (idx, field, value) => {
    const updated = [...courses];
    updated[idx][field] = value;
    if (field === "status" && value === "Enrolled") {
      updated[idx].grade = "";
    }
    setCourses(updated);
  };

  const isFormValid = () => {
    const enrollOk = !enrollYear || isValidEnrollYear(enrollYear);
    const degreeOk = !degree || validDegrees.includes(degree.toLowerCase());
    const programOk = !program || isValidProgram(program);
    const specOk = !specialization || isValidSpecialization(specialization);
    const coursesOk = courses.every((c) => c.code && isValidCourseCode(c.code));

    return enrollOk && degreeOk && programOk && specOk && coursesOk;
  };

  const handleSubmit = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    const payload = {
      enroll_year: enrollYear,
      degree,
      program,
      specialization,
      courses,
    };

    try {
      setSaving(true);
      await updateUserInfo(payload);
      setSuccessMessage("Academic information updated successfully!");
      setTimeout(() => navigate("/progress-check"), 1500);
    } catch (error) {
      console.error("Failed to update academic info:", error);
      setErrorMessage("Failed to update academic information.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Top bar with logo and back button */}
      <div className="bg-yellow-300 px-6 py-3 font-medium text-sm h-16 flex items-center">
        <button 
          onClick={() => navigate("/progress-check")} 
          className="flex items-center gap-2 cursor-pointer hover:text-white transition"
        >
          <ArrowBackIcon fontSize="small" />
          Back to Progress Check
        </button>
        <span className="text-2xl font-bold ml-auto">IAA</span>
        <img src="/logo.png" alt="Logo" className="h-10 w-10 ml-2" />
      </div>

      <div className="flex justify-center items-start p-8">
        <div className="bg-white shadow-md rounded-xl p-12 w-full max-w-2xl border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 mb-8 text-center">Edit Academic Information</h2>

          {successMessage && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-xl relative mb-4 text-sm">
              {successMessage}
            </div>
          )}
          {errorMessage && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl relative mb-4 text-sm">
              {errorMessage}
            </div>
          )}

          <div className="space-y-6">
            {/* Enroll Year */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 font-medium mb-2">
                <CalendarMonthIcon fontSize="small" />
                Enroll Year
              </label>
              <input
                type="text"
                placeholder="e.g., 2023"
                value={enrollYear}
                onChange={(e) => setEnrollYear(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {enrollYear && !isValidEnrollYear(enrollYear) && (
                <div className="text-xs text-red-500 mt-1">Format: 20XX (e.g., 2023)</div>
              )}
            </div>

            {/* Degree */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 font-medium mb-2">
                <WorkspacePremiumIcon fontSize="small" />
                Degree
              </label>
              <select
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select degree</option>
                <option value="undergraduate">Undergraduate</option>
                <option value="postgraduate">Postgraduate</option>
                <option value="research">Research</option>
              </select>
            </div>

            {/* Program */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 font-medium mb-2">
                <SchoolIcon fontSize="small" />
                Program
              </label>
              <input
                type="text"
                placeholder="e.g., 8543"
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {program && !isValidProgram(program) && (
                <div className="text-xs text-red-500 mt-1">Format: 4 digits (e.g., 8543)</div>
              )}
            </div>

            {/* Specialization */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 font-medium mb-2">
                <MenuBookIcon fontSize="small" />
                Specialization
              </label>
              <input
                type="text"
                placeholder="e.g., COMPAQ or NO SPECIALISATION"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value.toUpperCase())}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {specialization && !isValidSpecialization(specialization) && (
                <div className="text-xs text-red-500 mt-1">
                  Format: 6 uppercase letters (e.g., COMPAQ) or "NO SPECIALISATION"
                </div>
              )}
            </div>

            {/* Courses */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 font-medium mb-2">
                <FormatListBulletedIcon fontSize="small" />
                Courses
              </label>
              <div className="space-y-3">
                {courses.map((course, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-300">
                    <input
                      type="text"
                      placeholder="Course Code (e.g., COMP9900)"
                      value={course.code}
                      onChange={(e) => updateCourse(idx, "code", e.target.value.toUpperCase())}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <select
                      value={course.status}
                      onChange={(e) => updateCourse(idx, "status", e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Enrolled">Enrolled</option>
                      <option value="Taken">Taken</option>
                    </select>
                    {course.status === "Taken" && (
                      <select
                        value={course.grade}
                        onChange={(e) => updateCourse(idx, "grade", e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Grade</option>
                        <option value="Pass">Pass</option>
                        <option value="Failed">Failed</option>
                      </select>
                    )}
                    <button
                      onClick={() => handleRemoveCourse(idx)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    >
                      <RemoveIcon fontSize="small" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={handleAddCourse}
                  className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                >
                  <AddIcon fontSize="small" />
                  Add Course
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-4 mt-8">
              <button
                onClick={() => navigate("/progress-check")}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={!isFormValid() || saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 shadow-md disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AcademicEditPage;


