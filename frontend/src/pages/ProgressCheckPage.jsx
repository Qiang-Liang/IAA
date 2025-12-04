import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import UOCProgressBar from "../components/UOCProgressBar";
import { getUserInfo, getProgramCheck, updateUserInfo } from "../api";
import CheckIcon from '@mui/icons-material/Check';
import ClearIcon from '@mui/icons-material/Clear';
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import KeyboardArrowDownOutlinedIcon from '@mui/icons-material/KeyboardArrowDownOutlined';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { TextField, MenuItem, IconButton, Tooltip } from '@mui/material';


const ProgressCheckPage = () => {
  const navigate = useNavigate();
  const [userType, setUserType] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uoc, setUoc] = useState(0);
  const [requiredUOC, setRequiredUOC] = useState(96);
  const [enrolledUOC, setEnrolledUOC] = useState(0);
  const [programName, setProgramName] = useState("");
  const [specializationName, setSpecializationName] = useState("");
  const [userInfo, setUserInfo] = useState({});
  const [groupedCourses, setGroupedCourses] = useState({ structure: [], passedMap: {} });
  const [errorMessage, setErrorMessage] = useState("");
  const [expandedMap, setExpandedMap] = useState({});
  
  // Edit mode states
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    enrollYear: "",
    degree: "",
    program: "",
    specialization: "",
    courses: []
  });

  const handleEditClick = () => {
    // Enter edit mode and populate form with current data
    setEditForm({
      enrollYear: userInfo.enroll_year || "",
      degree: userInfo.degree || "",
      program: userInfo.program || "",
      specialization: userInfo.specialization || "",
      courses: userInfo.courses || []
    });
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditForm({
      enrollYear: "",
      degree: "",
      program: "",
      specialization: "",
      courses: []
    });
  };

  const handleSaveEdit = async () => {
    setIsSaving(true);
    try {
      await updateUserInfo({
        enroll_year: editForm.enrollYear,
        degree: editForm.degree,
        program: editForm.program,
        specialization: editForm.specialization,
        courses: editForm.courses
      });
      
      // Refresh data after save
      const user = await getUserInfo();
      setUserInfo(user);
      const data = await getProgramCheck();
      
      // Update all states
      const passed = data.result || [];
      const totalTakenUOC = Number(data.total_uoc || 0);
      setUoc(totalTakenUOC);
      
      const enrolledCourses = passed.filter(course => 
        course.status === "Enrolled" || (course.status !== "Taken" && course.grade !== "Pass")
      );
      const totalEnrolledUOC = enrolledCourses.reduce((sum, course) => {
        const uocStr = course.course_uoc || "";
        const match = uocStr.match(/\d+/);
        return sum + (match ? parseInt(match[0]) : 0);
      }, 0);
      setEnrolledUOC(totalEnrolledUOC);
      
      const programUOC = Number(passed[0]?.program_uoc || 96);
      setRequiredUOC(programUOC);
      setProgramName(passed[0]?.program_name || "");
      setSpecializationName(passed[0]?.specialization_name || "");
      
      const passedMap = passed.reduce((acc, course) => {
        const cat = course.course_category || "My Courses";
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(course);
        return acc;
      }, {});
      
      const sortedStructure = (data.structure || []).sort((a, b) =>
        (a.course_category || "").localeCompare(b.course_category || "")
      );
      
      // Apply same logic as initial load: create structure if empty
      let finalStructure = sortedStructure;
      if (finalStructure.length === 0) {
        const hasCoursesInResult = passed.length > 0;
        const hasCoursesInMap = Object.keys(passedMap).length > 0;
        
        if (hasCoursesInResult || hasCoursesInMap) {
          const categories = Object.keys(passedMap);
          finalStructure = categories.map(cat => ({
            course_category: cat,
            credit_requirement: ""
          }));
        } else if (user.courses && user.courses.length > 0) {
          finalStructure = [{
            course_category: "My Courses",
            credit_requirement: ""
          }];
        }
      }
      
      setGroupedCourses({ structure: finalStructure, passedMap });
      setErrorMessage("");
      
      setIsEditMode(false);
      alert("Academic information updated successfully!");
    } catch (err) {
      console.error("Failed to save:", err);
      alert(err.message || "Failed to save changes");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddCourse = () => {
    setEditForm(prev => ({
      ...prev,
      courses: [...prev.courses, { code: "", status: "Enrolled", grade: "" }]
    }));
  };

  const handleRemoveCourse = (index) => {
    setEditForm(prev => ({
      ...prev,
      courses: prev.courses.filter((_, i) => i !== index)
    }));
  };

  const handleCourseChange = (index, field, value) => {
    let validatedValue = value;
    
    // Validate course code input
    if (field === 'code') {
      // Only allow uppercase letters and numbers, max 8 characters (e.g., COMP9900)
      validatedValue = value.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 8);
      
      // Check for duplicates (excluding current index)
      const isDuplicate = editForm.courses.some((course, i) => 
        i !== index && course.code.toUpperCase() === validatedValue.toUpperCase() && validatedValue !== ""
      );
      
      if (isDuplicate) {
        alert(`⚠️ Course "${validatedValue}" has already been added. Please choose a different course.`);
        return; // Don't update if duplicate
      }
    }
    
    setEditForm(prev => ({
      ...prev,
      courses: prev.courses.map((course, i) => 
        i === index ? { ...course, [field]: validatedValue } : course
      )
    }));
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const user = await getUserInfo();
        const type = user.userType?.toLowerCase() || "enrolled";
        setUserType(type);
        setUserInfo(user);

        if (type !== "enrolled") {
          navigate("/unauthorized");
          return;
        }

        const data = await getProgramCheck();
        console.log("[ProgressCheck] Received data:", data);
        console.log("[ProgressCheck] Structure:", data.structure);
        console.log("[ProgressCheck] Structure length:", data.structure?.length);

        const passed = data.result || [];

        // Calculate TAKEN: courses with status "Taken" and grade "Pass"
        const totalTakenUOC = Number(data.total_uoc || 0);
        setUoc(totalTakenUOC);

        // Calculate ENROLLED: courses with status "Enrolled" (not yet completed)
        const enrolledCourses = passed.filter(course => 
          course.status === "Enrolled" || (course.status !== "Taken" && course.grade !== "Pass")
        );
        const totalEnrolledUOC = enrolledCourses.reduce((sum, course) => {
          const uocStr = course.course_uoc || "";
          const match = uocStr.match(/\d+/);
          return sum + (match ? parseInt(match[0]) : 0);
        }, 0);
        setEnrolledUOC(totalEnrolledUOC);

        const programUOC = Number(passed[0]?.program_uoc || 96);
        setRequiredUOC(programUOC);

        setProgramName(passed[0]?.program_name || user.program || "My Program");
        setSpecializationName(passed[0]?.specialization_name || user.specialization || "");

        const passedMap = passed.reduce((acc, course) => {
          const cat = course.course_category || "My Courses";
          if (!acc[cat]) acc[cat] = [];
          acc[cat].push(course);
          return acc;
        }, {});
        
        console.log("[ProgressCheck] Passed courses:", passed);
        console.log("[ProgressCheck] PassedMap:", passedMap);
        console.log("[ProgressCheck] PassedMap keys:", Object.keys(passedMap));

        const sortedStructure = (data.structure || []).sort((a, b) =>
          (a.course_category || "").localeCompare(b.course_category || "")
        );

        // If no structure from database, create a simple structure from user's courses or result
        let finalStructure = sortedStructure;
        console.log("[ProgressCheck] Initial structure length:", finalStructure.length);
        
        if (finalStructure.length === 0) {
          // Check if we have any courses in result or passedMap
          const hasCoursesInResult = passed.length > 0;
          const hasCoursesInMap = Object.keys(passedMap).length > 0;
          
          console.log("[ProgressCheck] Has courses in result:", hasCoursesInResult);
          console.log("[ProgressCheck] Has courses in map:", hasCoursesInMap);
          
          if (hasCoursesInResult || hasCoursesInMap) {
            // Create structure based on existing categories in passedMap
            const categories = Object.keys(passedMap);
            finalStructure = categories.map(cat => ({
              course_category: cat,
              credit_requirement: ""
            }));
            console.log("[ProgressCheck] Created structure from passedMap:", finalStructure);
          } else if (user.courses && user.courses.length > 0) {
            // Fallback: create default structure if user has courses defined
            finalStructure = [{
              course_category: "My Courses",
              credit_requirement: ""
            }];
            console.log("[ProgressCheck] Created default structure");
          }
        }
        
        console.log("[ProgressCheck] Final structure:", finalStructure);
        console.log("[ProgressCheck] Final passedMap:", passedMap);

        setGroupedCourses({
          structure: finalStructure,
          passedMap
        });
        
      } catch (err) {
        console.error("Failed to load progress check data:", err);
        // Don't show error for missing academic info, just show empty state
        // User can still edit and add their information
        if (err.status === 401 || err.status === 403) {
          navigate("/login");
        } else {
          // For any other error (including 404/missing data), just show empty state
          setErrorMessage("");
          setProgramName(user.program ? `Program ${user.program}` : "My Program");
          setSpecializationName(user.specialization || "");
          
          // Create structure from user's courses if available
          if (user.courses && user.courses.length > 0) {
            const defaultCourses = user.courses.map(course => ({
              code: course.code || course,
              status: course.status || "Enrolled",
              grade: course.grade || "",
              course_name: "",
              course_uoc: "6 UOC",
              course_category: "My Courses"
            }));
            
            setGroupedCourses({
              structure: [{ course_category: "My Courses", credit_requirement: "" }],
              passedMap: { "My Courses": defaultCourses }
            });
          } else {
            setGroupedCourses({
              structure: [],
              passedMap: {}
            });
          }
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  useEffect(() => {
    const defaultExpanded = {};
    (groupedCourses.structure || []).forEach(group => {
      const key = group.course_category;
      defaultExpanded[key] = true;
    });
    setExpandedMap(defaultExpanded);
  }, [groupedCourses.structure]);

  if (userType === null || loading) {
    return (
      <div className="flex h-screen bg-white">
        <Sidebar role="loading" />
        <div className="flex flex-col flex-1">
          <Topbar />
          <main className="p-6">Loading progress check...</main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar role={userType} />
      <div className="flex flex-col flex-1">
        <Topbar />
        <main className="flex-1 bg-gray-100 px-10 py-6 overflow-y-auto space-y-10">
          {/* Always show content area */}
          {(
            <>
              {/* Top UOC and basic information - with edit button */}
              <div className="relative">
                <UOCProgressBar
                  taken={uoc}
                  enrolled={enrolledUOC}
                  required={requiredUOC}
                  user={userInfo}
                  programName={programName}
                  specializationName={specializationName}
                />
                {/* Edit/Save/Cancel buttons */}
                {!isEditMode ? (
                  <button
                    onClick={handleEditClick}
                    className="absolute top-4 right-4 flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors duration-200 shadow-sm z-10"
                  >
                    <EditIcon sx={{ fontSize: 18 }} />
                    <span className="text-sm font-medium">Edit Academic Info</span>
                  </button>
                ) : (
                  <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                    <button
                      onClick={handleSaveEdit}
                      disabled={isSaving}
                      className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors duration-200 shadow-sm disabled:opacity-50"
                    >
                      <SaveIcon sx={{ fontSize: 18 }} />
                      <span className="text-sm font-medium">{isSaving ? "Saving..." : "Save"}</span>
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      disabled={isSaving}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors duration-200 shadow-sm disabled:opacity-50"
                    >
                      <CancelIcon sx={{ fontSize: 18 }} />
                      <span className="text-sm font-medium">Cancel</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Edit Form - shown when in edit mode */}
              {isEditMode && (
                <div className="bg-white shadow rounded-lg p-6 space-y-4">
                  <h3 className="text-xl font-bold text-gray-800 mb-4">Edit Academic Information</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <TextField
                      label="Enroll Year"
                      type="text"
                      value={editForm.enrollYear}
                      onChange={(e) => {
                        // Only allow 4 digits
                        const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setEditForm({ ...editForm, enrollYear: value });
                      }}
                      placeholder="e.g., 2023"
                      inputProps={{ 
                        maxLength: 4,
                        pattern: "\\d{4}",
                        title: "Please enter 4 digits (e.g., 2023)"
                      }}
                      fullWidth
                    />
                    
                    <TextField
                      select
                      label="Degree"
                      value={editForm.degree}
                      onChange={(e) => setEditForm({ ...editForm, degree: e.target.value })}
                      fullWidth
                    >
                      <MenuItem value="Bachelor">Bachelor</MenuItem>
                      <MenuItem value="Master">Master</MenuItem>
                      <MenuItem value="PhD">PhD</MenuItem>
                    </TextField>
                    
                    <TextField
                      label="Program Code"
                      type="text"
                      value={editForm.program}
                      onChange={(e) => {
                        // Only allow 4 digits
                        const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setEditForm({ ...editForm, program: value });
                      }}
                      placeholder="e.g., 8543"
                      inputProps={{ 
                        maxLength: 4,
                        pattern: "\\d{4}",
                        title: "Please enter 4 digits (e.g., 8543)"
                      }}
                      fullWidth
                    />
                    
                    <TextField
                      label="Specialization"
                      type="text"
                      value={editForm.specialization}
                      onChange={(e) => {
                        // Only allow 6 uppercase letters
                        const value = e.target.value.replace(/[^A-Z]/gi, '').toUpperCase().slice(0, 6);
                        setEditForm({ ...editForm, specialization: value });
                      }}
                      placeholder="e.g., COMPAQ"
                      inputProps={{ 
                        maxLength: 6,
                        pattern: "[A-Z]{6}",
                        title: "Please enter 6 uppercase letters (e.g., COMPAQ)"
                      }}
                      fullWidth
                    />
                  </div>

                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-gray-700">Courses</h4>
                      <button
                        onClick={handleAddCourse}
                        className="flex items-center gap-1 px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm"
                      >
                        <AddIcon sx={{ fontSize: 16 }} />
                        Add Course
                      </button>
                    </div>
                    
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {editForm.courses.map((course, index) => (
                        <div key={index} className="flex items-center gap-2 bg-gray-50 p-3 rounded">
                          <TextField
                            label="Course Code"
                            value={course.code}
                            onChange={(e) => handleCourseChange(index, 'code', e.target.value)}
                            placeholder="e.g., COMP9900"
                            size="small"
                            className="flex-1"
                            inputProps={{ 
                              maxLength: 8,
                              pattern: "[A-Z0-9]{4,8}",
                              title: "Course code (e.g., COMP9900, ACCT2589)"
                            }}
                          />
                          
                          <TextField
                            select
                            label="Status"
                            value={course.status}
                            onChange={(e) => handleCourseChange(index, 'status', e.target.value)}
                            size="small"
                            className="w-32"
                          >
                            <MenuItem value="Enrolled">Enrolled</MenuItem>
                            <MenuItem value="Taken">Taken</MenuItem>
                          </TextField>
                          
                          {course.status === "Taken" && (
                            <TextField
                              select
                              label="Grade"
                              value={course.grade}
                              onChange={(e) => handleCourseChange(index, 'grade', e.target.value)}
                              size="small"
                              className="w-28"
                            >
                              <MenuItem value="Pass">Pass</MenuItem>
                              <MenuItem value="Failed">Failed</MenuItem>
                            </TextField>
                          )}
                          
                          <Tooltip title="Remove Course">
                            <IconButton
                              onClick={() => handleRemoveCourse(index)}
                              size="small"
                              className="text-red-500"
                            >
                              <RemoveIcon />
                            </IconButton>
                          </Tooltip>
                        </div>
                      ))}
                      
                      {editForm.courses.length === 0 && (
                        <div className="text-center text-gray-400 py-4">
                          No courses added yet. Click "Add Course" to get started.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Grouped display of courses (tree structure indentation) */}
              <div className="bg-white shadow rounded-lg p-6 space-y-8">
                {/* Program layer (outermost) */}
                <div className="flex items-center justify-between border-b pb-3 mb-4">
                  <h2 className="text-2xl font-bold text-gray-800">
                    {userInfo?.program 
                      ? `Program [${userInfo.program}]`
                      : (programName || "Program Name") + (specializationName ? ` [${specializationName}]` : "")
                    }
                  </h2>
                  <span className="text-sm text-gray-600">Total: {requiredUOC} Units of Credit</span>
                </div>

                {/* Category layer (second layer, with indentation) */}
                <div className="pl-12 space-y-6">
                  {groupedCourses.structure.length > 0 ? groupedCourses.structure.map((group, index) => {
                    const category = group.course_category;
                    const courses = groupedCourses.passedMap?.[category] || [];

                    const expanded = expandedMap[category] ?? true;

                    return (
                      <div key={index}>
                        <div
                          className="flex items-center justify-between border-b pb-1 mb-2 cursor-pointer"
                          onClick={() =>
                            setExpandedMap(prev => ({ ...prev, [category]: !prev[category] }))
                          }
                        >
                          <div className="flex items-center gap-2 text-gray-700 hover:text-[#2977ff]">
                            <h3 className="text-base font-semibold">{category}</h3>
                            {expanded ? (
                              <KeyboardArrowDownOutlinedIcon fontSize="small" />
                            ) : (
                              <ChevronRightOutlinedIcon fontSize="small" />
                            )}
                          </div>
                          <span className="text-sm text-gray-500">
                            {group.credit_requirement
                              ? `Need: ${group.credit_requirement.replace(/:$/, "")}`
                              : ``}
                          </span>
                        </div>

                        {/* List of courses under the category (collapsible) */}
                        {expanded && (
                          <div className="pl-12 space-y-2">
                            {courses.length > 0 ? (
                              courses.map((course, idx) => {
                                let statusBg = "bg-gray-300";
                                let IconComponent = CheckIcon;

                                if (course.status === "Taken" && course.grade === "Pass") {
                                  statusBg = "bg-[#2ca67c]";
                                } else if (course.status === "Enrolled") {
                                  statusBg = "bg-[#f8ac41]";
                                } else if (course.status === "Taken" && course.grade === "Failed") {
                                  statusBg = "bg-[#db3700]";
                                  IconComponent = ClearIcon;
                                }

                                return (
                                  <div
                                    key={idx}
                                    className="flex items-start justify-between px-3 py-2 border rounded border-gray-400"
                                  >
                                    <div className="mr-3 flex-shrink-0 pt-1">
                                      <div
                                        className={`w-6 h-6 flex items-center justify-center rounded ${statusBg}`}
                                        title={course.status}
                                      >
                                        <IconComponent className="text-white" style={{ fontSize: 16 }} />
                                      </div>
                                    </div>

                                    <div className="flex-1">
                                      <div className="font-semibold text-gray-800">{course.code}</div>
                                      <div className="text-sm text-gray-500 italic">
                                        {course.course_name || "Course name"}
                                      </div>
                                    </div>

                                    <div className="text-right text-sm text-gray-700 whitespace-nowrap">
                                      <div>{course.course_uoc}</div>
                                      <div>{course.status}</div>
                                      <div>{course.grade}</div>
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <div className="text-sm text-gray-400 italic">No courses yet</div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  }) : (
                    <div className="text-center py-12">
                      <div className="text-gray-400 text-lg mb-4">
                        📚 No courses yet
                      </div>
                      <p className="text-gray-500 mb-6">
                        Click "Edit Academic Info" above to set up your program and add courses
                      </p>
                    </div>
                  )}

                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default ProgressCheckPage;
