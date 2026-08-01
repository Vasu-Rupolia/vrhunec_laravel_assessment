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

    // Fetching API Data
    const fetchDashboardData = async () => {
        try {
            const res = await fetch("http://localhost:8000/api/imports");
            const data = await res.json();

            setStats(data.stats);
            setImports(data.history);

            if (selectedImport) {
                const updatedSelected = data.history.find(item => item.id === selectedImport.id);
                if (updatedSelected) setSelectedImport(updatedSelected);
            }
        } catch (error) {
            console.error("Error fetching dashboard data:", error);
        } finally {
            setLoading(false);
        }
    };

    // Initial Load & Polling for In-Progress Jobs
    useEffect(() => {
        fetchDashboardData();

        const interval = setInterval(() => {
            fetchDashboardData();
        }, 3000); // 3 sec polling

        return () => clearInterval(interval);
    }, []);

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
                                    {selectedImport.records?.length === 0 ? (
                                        <tr>
                                            <td colSpan="3" className="p-4 text-center text-gray-500">
                                                No row logs found for this batch.
                                            </td>
                                        </tr>
                                    ) : (
                                        selectedImport.records?.map((product, index) => (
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