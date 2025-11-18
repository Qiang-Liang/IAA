import React, { useEffect, useRef, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import { Alert, Collapse, Stack } from "@mui/material";
import { uploadProgramFile, getProgramUploadLog, getUserInfo } from "../api";

const UploadProgramPage = () => {
  const [uploadRecords, setUploadRecords] = useState([]);
  const [successMessage, setSuccessMessage] = useState(null);
  const [userType, setUserType] = useState(null);
  const inputRef = useRef();

  //  Page load to get upload records and user info
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch user info
        const userInfo = await getUserInfo();
        setUserType(userInfo.userType);

        // Fetch upload log
        const logs = await getProgramUploadLog();
        const formatted = logs.map((item) => ({
          originalFileName: item.original_file_name || item["file_name"],
          renamedFileName: item.renamed_file_name || item["file_name"],
          programCode: item.program_code || "-",
          fileType: item["file type"] || item.file_type?.toUpperCase() || "JSON",
          uploadedBy: item.uploaded_by || "Unknown",
          time: new Date(item.time).toLocaleString("en-AU", {
            dateStyle: "long",
            timeStyle: "short",
          }),
          status: item.status === "success" ? "Success" : "Fail",
        }));
        setUploadRecords(formatted.reverse()); // Latest displayed at the top
      } catch (err) {
        console.error("Failed to fetch data:", err);
      }
    };

    fetchData();
  }, []);

  const handleTriggerUpload = () => {
    inputRef.current.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const now = new Date();
    const fileName = file.name;
    const fileType = file.name.split(".").pop().toUpperCase();

    const record = {
      fileName,
      fileType,
      time: now.toLocaleString("en-AU", { dateStyle: "long", timeStyle: "short" }),
      status: "Pending",
    };

    setUploadRecords((prev) => [record, ...prev]);

    try {
      await uploadProgramFile(file);
      setUploadRecords((prev) => {
        const updated = [...prev];
        updated[0].status = "Success";
        return updated;
      });
      setSuccessMessage(`File "${file.name}" uploaded successfully`);
    } catch (err) {
      console.error("Upload error:", err);
      setUploadRecords((prev) => {
        const updated = [...prev];
        updated[0].status = "Fail";
        return updated;
      });
      alert(err.message || "Upload failed");
    } finally {
      inputRef.current.value = null;
      setTimeout(() => setSuccessMessage(null), 2000);
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar role={userType || "loading"} />
      <div className="flex flex-col flex-1">
        <Topbar />

        {/* Top floating window prompt */}
        <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4">
          <Collapse in={!!successMessage}>
            <Stack sx={{ width: "100%" }} spacing={2}>
              <Alert severity="success" onClose={() => setSuccessMessage(null)}>
                {successMessage}
              </Alert>
            </Stack>
          </Collapse>
        </div>

        <main className="flex-1 bg-gray-100 px-10 py-6 overflow-auto">
          <div className="flex justify-between items-center mb-4">
            <button
              onClick={handleTriggerUpload}
              className="flex items-center gap-2 bg-yellow-300 hover:bg-yellow-400 text-black font-semibold px-4 py-2 rounded shadow"
            >
              <CloudUploadIcon fontSize="small" />
              Upload JSON File
            </button>
            <a
              href="/program_sample.json"
              download
              className="text-blue-600 hover:underline text-sm"
            >
              Click to download sample file
            </a>
            <input
              ref={inputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          <div className="bg-white rounded shadow p-4 overflow-x-auto">
            <h2 className="text-lg font-semibold mb-4">Upload History</h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b text-gray-400 border-gray-200">
                <tr>
                  <th className="py-3 px-4">Original Name</th>
                  <th className="py-3 px-4">Renamed As</th>
                  <th className="py-3 px-4">Program Code</th>
                  <th className="py-3 px-4">Uploaded By</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {uploadRecords.length === 0 ? (
                  <tr>
                    <td className="py-4 px-4 text-gray-400" colSpan="6">
                      No uploads yet.
                    </td>
                  </tr>
                ) : (
                  uploadRecords.map((record, idx) => (
                    <tr key={idx} className="border-b hover:bg-gray-50 border-gray-200">
                      <td className="py-4 px-4">
                        <div className="text-sm text-gray-800">{record.originalFileName}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm font-medium text-blue-600">{record.renamedFileName}</div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs font-medium">
                          {record.programCode}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm text-gray-700">{record.uploadedBy}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm text-gray-600">{record.time}</div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded-full ${
                            record.status === "Success"
                              ? "bg-green-100 text-green-700"
                              : record.status === "Fail"
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
};

export default UploadProgramPage;
