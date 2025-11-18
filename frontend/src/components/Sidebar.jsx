import React from "react";
import { NavLink } from "react-router-dom";
import ChatIcon from "@mui/icons-material/Chat";
import SchoolIcon from "@mui/icons-material/School";
import AssessmentIcon from "@mui/icons-material/Assessment";
import FavoriteIcon from "@mui/icons-material/Favorite";
import PeopleIcon from "@mui/icons-material/People";
import UploadFileIcon from "@mui/icons-material/UploadFile";

const Sidebar = ({ role }) => {
  const navItemClass = "flex items-center px-3 py-2 rounded-md hover:bg-gray-600";

  return (
    <aside className="w-64 bg-[#161B26] text-white flex flex-col">
      <div className="bg-yellow-300 text-black text-2xl font-bold h-16 flex items-center pl-6 gap-3">
        <span>IAA</span>
        <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
      </div>
      <nav className="flex-1 mt-6">
        <ul className="space-y-2 px-4">
          {/* Common for Enrolled & Prospective */}
          {(role === "enrolled" || role === "prospective") && (
            <>
              <li>
                <NavLink
                  to="/chat"
                  className={({ isActive }) =>
                    `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                  }
                >
                  <ChatIcon fontSize="small" />
                  <span className="ml-2">Chat</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/program-list"
                  className={({ isActive }) =>
                    `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                  }
                >
                  <SchoolIcon fontSize="small" />
                  <span className="ml-2">Program List</span>
                </NavLink>
              </li>
            </>
          )}

          {/* Enrolled only: Progress Check */}
          {role === "enrolled" && (
            <li>
              <NavLink
                to="/progress-check"
                className={({ isActive }) =>
                  `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                }
              >
                <AssessmentIcon fontSize="small" />
                <span className="ml-2">Progress Check</span>
              </NavLink>
            </li>
          )}

          {/* Prospective only: Favorite Program */}
          {role === "prospective" && (
            <li>
              <NavLink
                to="/favorite-program"
                className={({ isActive }) =>
                  `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                }
              >
                <FavoriteIcon fontSize="small" />
                <span className="ml-2">Favorite Program</span>
              </NavLink>
            </li>
          )}

          {/* System Admin only: Manage User & Upload Files */}
          {role === "sadmin" && (
            <>
              <li>
                <NavLink
                  to="/sadmin/manage-user"
                  className={({ isActive }) =>
                    `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                  }
                >
                  <PeopleIcon fontSize="small" />
                  <span className="ml-2">Manage User</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/cadmin/upload-program"
                  className={({ isActive }) =>
                    `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                  }
                >
                  <UploadFileIcon fontSize="small" />
                  <span className="ml-2">Upload Program</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/cadmin/upload-course"
                  className={({ isActive }) =>
                    `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                  }
                >
                  <UploadFileIcon fontSize="small" />
                  <span className="ml-2">Upload Course</span>
                </NavLink>
              </li>
            </>
          )}

          {/* Course Admin only: Upload Program & Upload Course */}
          {role === "cadmin" && (
            <>
              <li>
                <NavLink
                  to="/cadmin/upload-program"
                  className={({ isActive }) =>
                    `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                  }
                >
                  <UploadFileIcon fontSize="small" />
                  <span className="ml-2">Upload Program</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/cadmin/upload-course"
                  className={({ isActive }) =>
                    `${navItemClass} ${isActive ? "bg-gray-600" : ""}`
                  }
                >
                  <UploadFileIcon fontSize="small" />
                  <span className="ml-2">Upload Course</span>
                </NavLink>
              </li>
            </>
          )}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
