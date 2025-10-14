import React, { useState } from "react";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import KeyboardArrowDownOutlinedIcon from '@mui/icons-material/KeyboardArrowDownOutlined';

const UOCProgressBar = ({
  taken = 0,
  enrolled = 0,
  required = 96,
  user = {},
  programName,
  specializationName
}) => {
  const total = taken + enrolled;
  const remaining = Math.max(required - total, 0);

  const takenPercent = (taken / required) * 100;
  const enrolledPercent = (enrolled / required) * 100;
  const remainingPercent = (remaining / required) * 100;
  
  const [showSpecialisations, setShowSpecialisations] = useState(false);

  const getInitials = (name) => {
    if (!name) return "";
    const parts = name.trim().split(" ");
    const first = parts[0]?.[0]?.toUpperCase() || "";
    const last = parts[1]?.[0]?.toUpperCase() || "";
    return first + last;
  };


  return (
    <div className="bg-white shadow rounded-lg p-6">
      {/* Top user information */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-start space-x-8">
          <div className="w-32 h-32 rounded-full bg-gray-300 flex items-center justify-center text-4xl font-bold text-white">
            {getInitials(user.accountName) || "?"}
          </div>
          <div className="mt-1">
            <div className="text-lg font-semibold">{user.accountName || "Name"}</div>
            <div className="text-sm text-gray-500">
              {user.user_id} &nbsp;  &nbsp; {user.email}
            </div>
            <div className="text-sm text-gray-500 mt-4 flex items-start space-x-3 hover:text-[#2977ff]">
              <SchoolOutlinedIcon fontSize="small"/>

              <div>
                {/* Main Program display row */}
                <div
                  onClick={() => setShowSpecialisations(!showSpecialisations)}
                  className="font-medium flex items-center space-x-1 cursor-pointer"
                >
                  <span>
                    {programName && user.program
                      ? `${programName} [${user.program}]`
                      : programName || user.program || "None"}
                  </span>
                  {showSpecialisations ? (
                    <KeyboardArrowDownOutlinedIcon fontSize="small" />
                  ) : (
                    <ChevronRightOutlinedIcon fontSize="small" />
                  )}
                </div>

                {showSpecialisations && (
                  <div className="text-gray-600 mt-2 text-sm ml-2">
                    <span className="font-semibold">Specialisation</span>:{" "}
                    <span className="text-gray-500">
                      {specializationName && user.specialization
                        ? `${specializationName} [${user.specialization}]`
                        : specializationName || user.specialization || "None"}
                    </span>
                  </div>
                )}
              </div>

            </div>

            <div className="text-sm text-gray-500 mt-2 flex items-start space-x-3">
              <EventAvailableOutlinedIcon fontSize="small"/>
              
              <div>
                <div className="text-gray-500 decoration-gray-400 flex items-center space-x-1">
                  <span>{user.enroll_year ? `EY ${user.enroll_year}` : "EY"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Title */}
      <div className="text-lg font-semibold mb-2">All Units of Credit</div>

      {/* Three segments of progress bars */}
      <div className="h-2 w-full rounded-full overflow-hidden flex">
        <div
          className="bg-[#2ca67c]"
          style={{ width: `${takenPercent}%` }}
        ></div>
        <div
          className="bg-[#f8ac41]"
          style={{ width: `${enrolledPercent}%` }}
        ></div>
        <div
          className="bg-gray-300"
          style={{ width: `${remainingPercent}%` }}
        ></div>
      </div>

      {/* Number description */}
      <div className="flex mt-4 space-x-4 text-sm">
        <div className="flex items-center space-x-2 text-[#2ca67c]">
          <span className="w-3 h-3 rounded-full bg-[#2ca67c] inline-block" />
          <span>{taken} TAKEN</span>
        </div>
        <div className="flex items-center space-x-2 text-[#f8ac41]">
          <span className="w-3 h-3 rounded-full bg-[#f8ac41] inline-block" />
          <span>{enrolled} ENROLLED</span>
        </div>
        <div className="flex items-center space-x-2 text-gray-400">
          <span className="w-3 h-3 rounded-full bg-gray-400 inline-block" />
          <span>{remaining} REMAINING</span>
        </div>
      </div>
    </div>
  );
};

export default UOCProgressBar;
