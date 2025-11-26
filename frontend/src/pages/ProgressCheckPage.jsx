import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import UOCProgressBar from "../components/UOCProgressBar";
import { getUserInfo, getProgramCheck } from "../api";
import CheckIcon from '@mui/icons-material/Check';
import ClearIcon from '@mui/icons-material/Clear';
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import KeyboardArrowDownOutlinedIcon from '@mui/icons-material/KeyboardArrowDownOutlined';
import EditIcon from '@mui/icons-material/Edit';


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

        setProgramName(passed[0]?.program_name || "");
        setSpecializationName(passed[0]?.specialization_name || "");

        const passedMap = passed.reduce((acc, course) => {
          const cat = course.course_category || "Uncategorized";
          if (!acc[cat]) acc[cat] = [];
          acc[cat].push(course);
          return acc;
        }, {});

        const sortedStructure = (data.structure || []).sort((a, b) =>
          (a.course_category || "").localeCompare(b.course_category || "")
        );

        setGroupedCourses({
          structure: sortedStructure,
          passedMap
        });
        
      } catch (err) {
        console.error("Failed to load progress check data:", err);
        if (err.status === 404) {
          setErrorMessage(err.message || "Missing required information.");
        } else if (err.response?.data?.need_setup) {
          // New student without academic info
          setErrorMessage(err.response.data.msg || "Please set your academic information first.");
        } else {
          navigate("/login");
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
          {errorMessage ? (
            <div className="bg-white shadow rounded-lg p-8 text-center">
              <div className="text-yellow-600 font-semibold text-xl mb-4">
                ⚠️ Academic Information Required
              </div>
              <p className="text-gray-700 mb-6">
                {errorMessage}
              </p>
              <button
                onClick={() => navigate('/program-list')}
                className="px-6 py-3 bg-yellow-400 hover:bg-yellow-500 text-white font-semibold rounded-lg transition-colors duration-200"
              >
                Go to Program List →
              </button>
            </div>
          ) : (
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
                {/* Edit button - positioned at top right of user info card */}
                <button
                  onClick={() => navigate('/academic/edit')}
                  className="absolute top-4 right-4 flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors duration-200 shadow-sm z-10"
                >
                  <EditIcon sx={{ fontSize: 18 }} />
                  <span className="text-sm font-medium">Edit Academic Info</span>
                </button>
              </div>

              {/* Grouped display of courses (tree structure indentation) */}
              <div className="bg-white shadow rounded-lg p-6 space-y-8">
                {/* Program layer (outermost) */}
                <div className="flex items-center justify-between border-b pb-3 mb-4">
                  <h2 className="text-2xl font-bold text-gray-800">
                    {(programName || "Program Name") + (specializationName ? ` [${specializationName}]` : "")}
                  </h2>
                  <span className="text-sm text-gray-600">Total: {requiredUOC} Units of Credit</span>
                </div>

                {/* Category layer (second layer, with indentation) */}
                <div className="pl-12 space-y-6">
                  {groupedCourses.structure.map((group, index) => {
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
                  })}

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
