import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import EnrolledProgramCard from "../components/EnrolledProgramCard";
import { getUserInfo, bookmarkProgram } from "../api";

const FavoriteProgramList = () => {
  const navigate = useNavigate();
  const [userType, setUserType] = useState(null);
  const [favoritePrograms, setFavoritePrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const programsPerPage = 9;

  useEffect(() => {
    const fetchUserFavorites = async () => {
      try {
        const user = await getUserInfo();
        const type = user.userType?.toLowerCase() || "enrolled";
        setUserType(type);

        if (type !== "prospective") {
          navigate("/unauthorized");
          return;
        }

        const favPrograms = (user.favorite_program || []).filter(Boolean);
        setFavoritePrograms(favPrograms);
      } catch (err) {
        console.error("Failed to load favorite programs:", err);
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    fetchUserFavorites();
  }, [navigate]);

  const handleUnbookmark = async (programCodeRaw) => {
  const programCode = (programCodeRaw || "").replace(",", "").trim().toLowerCase();

  try {
    // Call the backend to cancel the bookmark
    await bookmarkProgram(programCodeRaw, "unbookmark");

    // Remove from the favorite list on the frontend
    setFavoritePrograms((prev) =>
      prev.filter((p) =>
        (p["Program Code"] || "").replace(",", "").trim().toLowerCase() !== programCode
      )
    );
  } catch (err) {
    console.error("Failed to unbookmark:", err.message);
    alert("Failed to remove bookmark");
  }
};


  const totalPages = Math.ceil(favoritePrograms.length / programsPerPage);
  const indexOfLast = currentPage * programsPerPage;
  const indexOfFirst = indexOfLast - programsPerPage;
  const currentPrograms = favoritePrograms.slice(indexOfFirst, indexOfLast);

  if (userType === null || loading) {
    return (
      <div className="flex h-screen bg-white">
        <Sidebar role="loading" />
        <div className="flex flex-col flex-1">
          <Topbar />
          <main className="p-6">Loading favorites...</main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar role={userType} />
      <div className="flex flex-col flex-1">
        <Topbar />

        <main className="flex-1 bg-gray-100 px-10 py-10 overflow-y-auto">
          <div className="text-xl font-semibold mb-10">
            My Favorite Programs ({favoritePrograms.length})
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {currentPrograms.map((program, idx) => {
              const programCode = (program["Program Code"] || "").replace(",", "").trim().toLowerCase();
              return (
                <EnrolledProgramCard
                  key={idx}
                  degree={program["Study Level"]}
                  programName={program["Program Name"]}
                  schoolName={programCode}
                  facultyName={program["Faculty"]}
                  programLink={program["Program Link"]}
                  userType={userType}
                  isFavorited={true}
                  onToggleFavorite={() => handleUnbookmark(program["Program Code"])}
                />
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex justify-center mt-8 flex-wrap gap-2 items-center">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50"
            >
              Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((page) => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
              .reduce((acc, page, idx, arr) => {
                if (idx > 0 && page - arr[idx - 1] > 1) acc.push("ellipsis");
                acc.push(page);
                return acc;
              }, [])
              .map((item, idx) =>
                item === "ellipsis" ? (
                  <span key={`ellipsis-${idx}`} className="px-2 py-1 text-gray-400">...</span>
                ) : (
                  <button
                    key={item}
                    onClick={() => setCurrentPage(item)}
                    className={`px-3 py-1 border rounded ${
                      item === currentPage ? "bg-black text-white" : "bg-white hover:bg-gray-100"
                    }`}
                  >
                    {item}
                  </button>
                )
              )}

            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50"
            >
              Next
            </button>

            <span className="ml-4 text-sm text-gray-500">Go to</span>
            <input
              type="number"
              min="1"
              max={totalPages}
              placeholder="Page"
              className="w-19 px-3 py-1 border rounded text-sm h-8.5"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const page = parseInt(e.target.value);
                  if (!isNaN(page) && page >= 1 && page <= totalPages) {
                    setCurrentPage(page);
                    e.target.value = "";
                  }
                }
              }}
            />
          </div>
        </main>
      </div>
    </div>
  );
};

export default FavoriteProgramList;
