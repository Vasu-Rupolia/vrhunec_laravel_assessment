import { useEffect, useState } from "react";
import Header from "../components/Header";

export default function Dashboard() {
    const [stats, setStats] = useState({
        total_imports: 0,
        successful_products: 0,
        failed_products: 0
    });
    const [imports, setImports] = useState([]);
    const [selectedImport, setSelectedImport] = useState(null);
    const [loading, setLoading] = useState(true);

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        prev_page_url: null,
        next_page_url: null
    });

    // Fetching API Data
    const fetchDashboardData = async (page = 1) => {
        try {
            const res = await fetch(`http://localhost:8000/api/imports?page=${page}`);
            const data = await res.json();

            setStats(data.stats || { total_imports: 0, successful_products: 0, failed_products: 0 });

            // Handles both Paginated Array (data.history.data) and Flat Array (data.history)
            const historyList = Array.isArray(data.history?.data)
                ? data.history.data
                : Array.isArray(data.history)
                ? data.history
                : [];

            setImports(historyList);

            if (data.history?.current_page) {
                setPagination({
                    current_page: data.history.current_page,
                    last_page: data.history.last_page,
                    prev_page_url: data.history.prev_page_url,
                    next_page_url: data.history.next_page_url
                });
            }

            // Sync currently open logs modal during background polling
            if (selectedImport) {
                const updatedSelected = historyList.find((item) => item.id === selectedImport.id);
                if (updatedSelected) setSelectedImport(updatedSelected);
            }
        } catch (error) {
            console.error("Error fetching dashboard data:", error);
        } finally {
            setLoading(false);
        }
    };

    // Refetch when page changes & set 3s polling interval
    useEffect(() => {
        fetchDashboardData(currentPage);

        const interval = setInterval(() => {
            fetchDashboardData(currentPage);
        }, 3000);

        return () => clearInterval(interval);
    }, [currentPage, selectedImport?.id]);

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.last_page) {
            setCurrentPage(newPage);
        }
    };

    // Color Badges for Statuses
    const getBadgeStyle = (status) => {
        switch (status?.toLowerCase()) {
            case "completed":
            case "successful":
                return "bg-green-100 text-green-800 border border-green-200";
            case "processing":
            case "pending":
                return "bg-amber-100 text-amber-800 border border-amber-200 animate-pulse";
            case "failed":
                return "bg-red-100 text-red-800 border border-red-200";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    return (
        <>
            <Header />

            <div className="min-h-[calc(100vh-64px)] bg-gray-100 p-6">
                <h1 className="text-3xl font-bold mb-6">Import Dashboard</h1>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white rounded-xl shadow p-6">
                        <h3 className="text-gray-500 font-medium">Total Imports</h3>
                        <p className="text-3xl font-bold mt-2 text-gray-800">
                            {loading ? "..." : stats.total_imports}
                        </p>
                    </div>

                    <div className="bg-white rounded-xl shadow p-6">
                        <h3 className="text-gray-500 font-medium">Successful Products</h3>
                        <p className="text-3xl font-bold mt-2 text-green-600">
                            {loading ? "..." : stats.successful_products}
                        </p>
                    </div>

                    <div className="bg-white rounded-xl shadow p-6">
                        <h3 className="text-gray-500 font-medium">Failed Products</h3>
                        <p className="text-3xl font-bold mt-2 text-red-600">
                            {loading ? "..." : stats.failed_products}
                        </p>
                    </div>
                </div>

                {/* Imports History Table */}
                <div className="bg-white rounded-xl shadow p-6 mb-8">
                    <h2 className="text-xl font-bold mb-4">Import History</h2>

                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b text-left text-gray-600 bg-gray-50">
                                    <th className="p-3">File</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Total Products</th>
                                    <th className="p-3">Success</th>
                                    <th className="p-3">Failed</th>
                                    <th className="p-3">Date</th>
                                    <th className="p-3">Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {imports.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="p-4 text-center text-gray-500">
                                            {loading ? "Loading records..." : "No import records found."}
                                        </td>
                                    </tr>
                                ) : (
                                    imports.map((item) => (
                                        <tr key={item.id} className="border-b hover:bg-gray-50">
                                            <td className="p-3 font-medium">{item.file}</td>
                                            <td className="p-3">
                                                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getBadgeStyle(item.status)}`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                            <td className="p-3">{item.products}</td>
                                            <td className="p-3 text-green-600 font-semibold">{item.success}</td>
                                            <td className="p-3 text-red-600 font-semibold">{item.failed}</td>
                                            <td className="p-3 text-gray-500 text-sm">{item.date}</td>
                                            <td className="p-3">
                                                <button
                                                    onClick={() => setSelectedImport(item)}
                                                    className="text-indigo-600 hover:text-indigo-900 text-sm font-semibold underline"
                                                >
                                                    View Details
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Bar */}
                    {pagination.last_page > 1 && (
                        <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 mt-4">
                            <span className="text-sm text-gray-700">
                                Page <span className="font-semibold">{pagination.current_page}</span> of{" "}
                                <span className="font-semibold">{pagination.last_page}</span>
                            </span>
                            <div className="flex space-x-2">
                                <button
                                    onClick={() => handlePageChange(currentPage - 1)}
                                    disabled={!pagination.prev_page_url}
                                    className="px-3 py-1 border rounded text-sm bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Previous
                                </button>
                                <button
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    disabled={!pagination.next_page_url}
                                    className="px-3 py-1 border rounded text-sm bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Logs Table */}
                {selectedImport && (
                    <div className="bg-white rounded-xl shadow p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold">
                                Product Logs for File: <span className="text-indigo-600">{selectedImport.file}</span>
                            </h2>
                            <button
                                onClick={() => setSelectedImport(null)}
                                className="text-sm bg-gray-200 px-3 py-1 rounded hover:bg-gray-300"
                            >
                                Close Logs
                            </button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b text-left text-gray-600 bg-gray-50">
                                        <th className="p-3">Product Name</th>
                                        <th className="p-3">Status</th>
                                        <th className="p-3">Error Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {!selectedImport.records || selectedImport.records.length === 0 ? (
                                        <tr>
                                            <td colSpan="3" className="p-4 text-center text-gray-500">
                                                No row logs found for this batch.
                                            </td>
                                        </tr>
                                    ) : (
                                        selectedImport.records.map((product, index) => (
                                            <tr key={product.id || index} className="border-b">
                                                <td className="p-3 font-medium">{product.name}</td>
                                                <td className="p-3">
                                                    <span className={`px-2 py-1 text-xs font-semibold rounded ${getBadgeStyle(product.status)}`}>
                                                        {product.status}
                                                    </span>
                                                </td>
                                                <td className="p-3 text-red-500 font-mono text-sm">
                                                    {product.error}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}