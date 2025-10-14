import React, { useState } from "react";
import SchoolIcon from "@mui/icons-material/School";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import RemoveIcon from "@mui/icons-material/Remove";
import AddIcon from "@mui/icons-material/Add";
import { updateUserInfo, uploadTranscript } from "../api";


const EditEnrolledAcademicInfoCard = ({ initialData, onClose, onSave }) => {
  const [enrollYear, setEnrollYear] = useState(initialData.enroll_year);
  const [specialization, setSpecialization] = useState(initialData.specialization);
  const [degree, setDegree] = useState(initialData.degree);
  const [program, setProgram] = useState(initialData.program);
  const [courses, setCourses] = useState(initialData.courses);
  const [loading, setLoading] = useState(false);
  const [transferedCodes, setTransferedCodes] = useState([]);


  const isValidCourseCode = (code) => /^[A-Z]{4}[0-9]{4}$/.test(code);
  const isValidEnrollYear = (year) => /^20\d{2}$/.test(year);
  const isValidProgram = (program) => /^\d{4}$/.test(program);
  const isValidSpecialization = (spec) => /^[A-Z]{6}$/.test(spec) || spec === "NO SPECIALISATION";
  const validDegrees = ["postgraduate", "undergraduate", "research"];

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
    const payload = {
      enroll_year: enrollYear,
      degree,
      program,
      specialization,
      courses,
    };

    try {
      setLoading(true);
      await updateUserInfo(payload); // Submit to the backend
      onSave(payload); // Update the parent component state
      onClose();
    } catch (error) {
      console.error("Failed to update academic info:", error);
      alert("Failed to update academic info");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/30 z-50">
      <div className="bg-white shadow-md rounded-xl p-8 w-[90%] md:w-[500px] border border-gray-200 relative">
        <div
          className="absolute top-4 right-4 text-gray-500 cursor-pointer text-sm hover:text-black"
          onClick={onClose}
        >
          ✕
        </div>

        <h2 className="text-xl font-bold mb-6">Edit Academic Detail</h2>

        {/* Enroll year */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-gray-800 py-2 mb-4">
            <SchoolIcon fontSize="small" />
            <span className="text-sm">Enroll Year</span>
          </div>
          <div className="flex flex-col items-end">
            <input
              type="text"
              value={enrollYear}
              onChange={(e) => setEnrollYear(e.target.value)}
              className={`text-sm text-gray-600 bg-transparent focus:outline-none w-72 border-b ${
                !enrollYear || isValidEnrollYear(enrollYear)
                  ? "border-gray-300 focus:border-black" 
                  : "border-red-500 focus:border-red-700"
              }`}
              placeholder="e.g., 2024"
            />
            <div className="text-xs text-red-500 mt-1 h-4">
              {!isValidEnrollYear(enrollYear) && enrollYear 
                ? "Must be a 4-digit year starting with 20" 
                : ""}
            </div>
          </div>
        </div>

        {/* Degree */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-gray-800 py-2 mb-4">
            <SchoolIcon fontSize="small" />
            <span className="text-sm">Degree</span>
          </div>
          <div className="flex flex-col items-end">
            <select
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              className={`text-sm text-gray-600 bg-transparent focus:outline-none w-72 border-b ${
               !degree || validDegrees.includes(degree.toLowerCase())
                  ? "border-gray-300 focus:border-black" 
                  : "border-red-500 focus:border-red-700"
              }`}
            >
              <option value="">Select degree type</option>
              <option value="undergraduate">Undergraduate</option>
              <option value="postgraduate">Postgraduate</option>
              <option value="research">Research</option>
            </select>
            <div className="text-xs text-red-500 mt-1 h-4">
              {!validDegrees.includes(degree.toLowerCase()) && degree 
                ? "Please select a valid degree type" 
                : ""}
            </div>
          </div>
        </div>

        {/* Program */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-gray-800 py-2 mb-4">
            <MenuBookIcon fontSize="small" />
            <span className="text-sm">Program</span>
          </div>
          <div className="flex flex-col items-end">
            <input
              type="text"
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className={`text-sm text-gray-600 bg-transparent focus:outline-none w-72 border-b ${
                !program || isValidProgram(program)
                  ? "border-gray-300 focus:border-black" 
                  : "border-red-500 focus:border-red-700"
              }`}
              placeholder="e.g., 8543"
            />
            <div className="text-xs text-red-500 mt-1 h-4">
              {!isValidProgram(program) && program 
                ? "Must be a 4-digit number" 
                : ""}
            </div>
          </div>
        </div>

        {/* specialization */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-gray-800 py-2 mb-4">
            <SchoolIcon fontSize="small" />
            <span className="text-sm">Specialization</span>
          </div>
          <div className="flex flex-col items-end">
            <input
              type="text"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value.toUpperCase())}
              className={`text-sm text-gray-600 bg-transparent focus:outline-none w-72 border-b ${
                !specialization || isValidSpecialization(specialization)
                  ? "border-gray-300 focus:border-black" 
                  : "border-red-500 focus:border-red-700"
              }`}
              placeholder="e.g., COMPSC or NO SPECIALISATION"
            />
            <div className="text-xs text-red-500 mt-1 h-4">
              {!isValidSpecialization(specialization) && specialization 
                ? "Must be 6 uppercase letters or 'NO SPECIALISATION'" 
                : ""}
            </div>
          </div>
        </div>

        {/* Courses */}
        <div className="text-gray-800 mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <FormatListBulletedIcon fontSize="small" />
              Courses
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-gray-400">
                *Only supports UNSW official transcripts
              </span>
              
              <label className="text-sm text-blue-600 cursor-pointer">
                Upload
                <input
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    try {
                      setLoading(true);
                      const { results, transfered } = await uploadTranscript(file);

                      const mapped = results.map((c) => ({
                        code: c.code || "",
                        status: c.state || "Enrolled",
                        grade: c.pass || "",
                      }));

                      setCourses(mapped); // Clear and overwrite
                      setTransferedCodes(transfered || []); // Store transferred credits
                    } catch (err) {
                      console.error("Upload failed:", err);
                      alert("Failed to upload or parse transcript");
                    } finally {
                      setLoading(false);
                      e.target.value = null;
                    }
                  }}
                />

              </label>

              <AddIcon
                fontSize="small"
                className="text-blue-600 cursor-pointer"
                onClick={handleAddCourse}
              />
            </div>
          </div>

          <div className="grid gap-4 text-sm text-red-400 mb-4 pl-7">
            Attention: Please manually match any exempted or transferred credits to courses code!
          </div>

          <div className="grid grid-cols-3 gap-4 text-sm text-gray-400 mb-4 pl-7">
            <span className="pl-3">Course Code</span>
            <span className="text-center pr-3">Status</span>
            <span className="text-right pr-12">Grade</span>
          </div>

          <div className="max-h-64 overflow-y-auto pr-1">
            {courses.map((course, idx) => (
              <div
                key={idx}
                className={`grid grid-cols-3 gap-4 text-sm text-gray-600 items-start pl-7 mb-2 ${
                  transferedCodes.includes(course.code) ? "bg-yellow-50" : ""
                }`}
              >
                {/* Course Code */}
                <div className="flex flex-col w-28">
                  <input
                    type="text"
                    value={course.code}
                    onChange={(e) => updateCourse(idx, "code", e.target.value)}
                    className={`bg-transparent border-b text-center focus:outline-none ${
                      isValidCourseCode(course.code) && !transferedCodes.includes(course.code)
                        ? "border-gray-300 focus:border-black"
                        : "border-red-500 focus:border-red-700"
                    }`}
                  />
                  <div className="text-xs text-red-500 mt-1 h-4">
                    {!isValidCourseCode(course.code)
                      ? "Format: ABCD1234"
                      : transferedCodes.includes(course.code)
                      ? "Credit transfer"
                      : ""}
                  </div>
                </div>


                {/* Status */}
                <div className="flex flex-col justify-center">
                  <select
                    value={course.status}
                    onChange={(e) => updateCourse(idx, "status", e.target.value)}
                    className="text-center bg-transparent border-b border-gray-300 focus:outline-none focus:border-black"
                  >
                    <option value="Taken">Taken</option>
                    <option value="Enrolled">Enrolled</option>
                  </select>
                  <div className="h-4" />
                </div>

                {/* Grade */}
                <div className="flex flex-col justify-center items-end gap-1">
                  <div className="flex items-center gap-3">
                    <select
                      value={course.grade}
                      onChange={(e) => updateCourse(idx, "grade", e.target.value)}
                      disabled={course.status === "Enrolled"}
                      className={`w-17 text-center text-xs rounded px-2 py-0.5 border-0 ${
                        course.grade === "Pass"
                          ? "bg-green-100 text-green-700"
                          : course.grade === "Failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-gray-100 text-gray-500"
                      } ${
                        course.status === "Enrolled"
                          ? "opacity-50 cursor-not-allowed"
                          : ""
                      }`}
                    >
                      <option value="">None</option>
                      <option value="Pass">Pass</option>
                      <option value="Failed">Failed</option>
                    </select>
                    <RemoveIcon
                      fontSize="small"
                      className="text-gray-400 cursor-pointer hover:text-red-600"
                      onClick={() => handleRemoveCourse(idx)}
                    />
                  </div>
                  <div className="h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Save button */}
        <div className="mt-6 flex justify-center">
          <button
            className={`py-2 px-6 rounded-full transition w-full ${
              loading || !isFormValid()
                ? "bg-gray-400 text-white cursor-not-allowed"
                : "bg-[#161B26] hover:bg-[#0f141e] text-white cursor-pointer"
            }`}
            onClick={handleSubmit}
            disabled={loading || !isFormValid()}
          >
            {loading ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditEnrolledAcademicInfoCard;
