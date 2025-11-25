import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import EnrolledProgramCard from "../components/EnrolledProgramCard";
import SearchIcon from "@mui/icons-material/Search";
import { getUserInfo, getProgramList, searchProgram, bookmarkProgram } from "../api";

const ProgramList = () => {
  const navigate = useNavigate();
  const [userType, setUserType] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const programsPerPage = 9;

  const [favorites, setFavorites] = useState(new Set());

  useEffect(() => {
    const fetchUserAndPrograms = async () => {
      try {
        const user = await getUserInfo();
        const type = user.userType?.toLowerCase() || "enrolled";
        setUserType(type);

        // Fix the data structure parsing of the favorite list
        const favSet = new Set(
          (user.favorite_program || [])
            .map(p => p?.["Program Code"]?.replace(",", "").trim().toLowerCase())
            .filter(Boolean)
        );
        setFavorites(favSet);

        const programData = await getProgramList();
        setPrograms(programData || []);
      } catch (err) {
        console.error("Auth failed or failed to load programs:", err);
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndPrograms();
  }, [navigate]);

  const handleToggleFavorite = async (programCodeRaw) => {
    const programCode = (programCodeRaw || "").replace(",", "").trim().toLowerCase();
    const isAlreadyFav = favorites.has(programCode);

    // Switch the status immediately on the frontend
    setFavorites((prev) => {
      const newSet = new Set(prev);
      isAlreadyFav ? newSet.delete(programCode) : newSet.add(programCode);
      return newSet;
    });

    try {
      await bookmarkProgram(programCodeRaw, isAlreadyFav ? "unbookmark" : "bookmark");
    } catch (err) {
      console.error("Bookmark failed:", err.message);
      alert("Failed to update bookmark");

      // Rollback after failure
      setFavorites((prev) => {
        const newSet = new Set(prev);
        isAlreadyFav ? newSet.add(programCode) : newSet.delete(programCode);
        return newSet;
      });
    }
  };

  const handleSearch = async () => {
    if (!searchText.trim()) return;

    try {
      const result = await searchProgram(searchText.trim());
      setPrograms(result);
      setCurrentPage(1);
    } catch (err) {
      alert("Program not found or search failed");
      console.error("Search error:", err.message);
    }
  };

  const handleReset = async () => {
    try {
      const programData = await getProgramList();
      setPrograms(programData || []);
      setSearchText("");
      setCurrentPage(1);
    } catch (err) {
      console.error("Failed to reset program list:", err);
      alert("Reset failed.");
    }
  };

  const totalPages = Math.ceil(programs.length / programsPerPage);
  const indexOfLast = currentPage * programsPerPage;
  const indexOfFirst = indexOfLast - programsPerPage;
  const currentPrograms = programs.slice(indexOfFirst, indexOfLast);

  if (userType === null || loading) {
    return (
      <div className="flex h-screen bg-white">
        <Sidebar role="loading" />
        <div className="flex flex-col flex-1">
          <Topbar />
          <main className="p-6">Loading programs...</main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar role={userType} />
      <div className="flex flex-col flex-1">
        <Topbar />

        <main className="flex-1 bg-gray-100 px-10 py-6 overflow-y-auto">
          {/* Search bar */}
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center border border-gray-300 rounded px-3 py-2 w-64 bg-white shadow-sm">
              <SearchIcon className="text-gray-400 mr-2" fontSize="small" />
              <input
                type="text"
                placeholder="Search"
                className="w-full outline-none text-sm"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === "Enter") await handleSearch();
                }}
              />
            </div>
            <button
              className="bg-yellow-300 hover:bg-yellow-400 text-white font-semibold px-5 py-2 rounded cursor-pointer"
              onClick={handleSearch}
            >
              Search
            </button>
            <button
              className="bg-white hover:bg-gray-300 text-yellow-300 font-semibold px-5 py-2 rounded cursor-pointer"
              onClick={handleReset}
            >
              Reset
            </button>
          </div>

          {/* Total number of programs */}
          <div className="text-lg font-semibold mb-4">
            Total {programs.length} Programs
          </div>

          {/* Program cards */}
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
                  isFavorited={favorites.has(programCode)}
                  onToggleFavorite={() => handleToggleFavorite(programCode)}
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

export default ProgramList;
