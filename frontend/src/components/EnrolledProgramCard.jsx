import React, { useState } from "react";
import StarIcon from '@mui/icons-material/Star';
import StarOutlineIcon from '@mui/icons-material/StarOutline';

const EnrolledProgramCard = ({
  degree,
  programName,
  schoolName,
  facultyName,
  programLink,
  userType,
  isFavorited,
  onToggleFavorite,
}) => {
  const [hovered, setHovered] = useState(false);

  const showYellow = isFavorited || hovered;

  return (
    <div className="relative">
      <a
        href={programLink}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-white border border-gray-200 rounded-md p-4 shadow-sm hover:shadow-md transition h-[160px] flex flex-col justify-between"
      >
        {/* Top information */}
        <div>
          <div className="text-sm text-gray-500">{degree}</div>
          <div className="text-base font-semibold text-gray-800 mb-1 line-clamp-2">
            {programName}
          </div>
        </div>

        {/* Bottom Program Code and Faculty */}
        <div className="mt-2 text-sm text-gray-400">
          <div>{schoolName}</div>
          <div>{facultyName}</div>
        </div>
      </a>

      {/* Favorite button, only display for prospective users */}
      {userType === "prospective" && (
        <button
          onClick={(e) => {
            e.preventDefault();
            onToggleFavorite();
          }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="absolute top-2 right-2 p-1 rounded-full transition cursor-pointer"
        >
          {showYellow ? (
            <StarIcon className="text-yellow-500" fontSize="small" />
          ) : (
            <StarOutlineIcon className="text-gray-400" fontSize="small" />
          )}
        </button>
      )}
    </div>
  );
};

export default EnrolledProgramCard;
