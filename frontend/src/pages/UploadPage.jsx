import { useState, useRef } from "react";
import api from "../api/axios";
import Header from "../components/Header";

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

  const handleFileChange = (selectedFile) => {
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith(".csv") && selectedFile.type !== "text/csv") {
      setStatus({ type: "error", message: "Please select a valid .csv file" });
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setStatus({ type: "", message: "" });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const uploadCSV = async () => {
    if (!file) {
      setStatus({ type: "error", message: "Please select a CSV file first" });
      return;
    }

    const formData = new FormData();
    formData.append("csv_file", file);

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const response = await api.post("/imports/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setStatus({
        type: "success",
        message: response.data.message || "CSV uploaded successfully!",
      });
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      const errorMsg =
        error.response?.data?.message || "Upload failed. Please try again.";
        console.log(error.message);
      setStatus({ type: "error", message: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <div className="min-h-[calc(100vh-64px)] bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 w-full max-w-lg">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-800">
              Upload Products CSV
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Import your inventory items easily using a CSV file.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !loading && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
              loading ? "cursor-not-allowed opacity-60" : "cursor-pointer"
            } ${
              isDragging
                ? "border-[#ff7b47] bg-[#ff7b47]/5"
                : "border-gray-300 hover:border-[#ff7b47] hover:bg-gray-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              disabled={loading}
              onChange={(e) => handleFileChange(e.target.files[0])}
              className="hidden"
            />

            <svg
              className="mx-auto h-12 w-12 text-gray-400 mb-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>

            {file ? (
              <div className="flex items-center justify-center space-x-2 text-sm font-medium text-gray-700">
                <span className="truncate max-w-xs">{file.name}</span>
                <span className="text-xs text-gray-400">
                  ({(file.size / 1024).toFixed(1)} KB)
                </span>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-gray-700">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-gray-400 mt-1">CSV files only</p>
              </div>
            )}
          </div>

          {/* Upload Button with Spinner */}
          <button
            onClick={uploadCSV}
            disabled={!file || loading}
            className={`mt-6 w-full py-3 px-4 rounded-xl font-medium text-white transition-all shadow-md flex items-center justify-center ${
              !file || loading
                ? "bg-gray-300 cursor-not-allowed shadow-none"
                : "bg-[#ff7b47] hover:bg-[#e66a38] active:scale-[0.99]"
            }`}
          >
            {loading ? (
              <div className="flex items-center space-x-2">
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>Uploading...</span>
              </div>
            ) : (
              "Upload CSV"
            )}
          </button>

          {/* Response Message */}
          {status.message && (
            <div
              className={`mt-4 p-3 rounded-lg text-sm text-center font-medium ${
                status.type === "error"
                  ? "bg-red-50 text-red-600 border border-red-100"
                  : "bg-green-50 text-green-600 border border-green-100"
              }`}
            >
              {status.message}
            </div>
          )}
        </div>
      </div>
    </>
  );
}