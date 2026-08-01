<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessCsvJob;
use App\Models\Upload;
use App\Models\ImportRecord;
use Illuminate\Http\Request;

class ImportController extends Controller
{
    // Upload CSV
    public function upload(Request $request)
    {
        $request->validate([
            'csv_file' => 'required|file|mimes:csv,txt|max:5120'
        ]);

        $file = $request->file('csv_file');
        $path = $file->store('imports');

        $upload = Upload::create([
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'status'    => 'pending'
        ]);

        ProcessCsvJob::dispatch($upload);

        return response()->json([
            'success' => true,
            'message' => 'CSV uploaded successfully. Import started.',
            'data'    => $upload
        ]);
    }

    // Dashboard Data Endpoint
    public function index()
    {
        $uploads = Upload::with(['importRecords.product'])
            ->latest()
            ->get();

        // Top Summary Cards Calculation
        $stats = [
            'total_imports'       => $uploads->count(),
            'successful_products' => ImportRecord::where('status', 'successful')->count(),
            'failed_products'     => ImportRecord::where('status', 'failed')->count(),
        ];

        // Format Upload History List
        $history = $uploads->map(function ($upload) {
            return [
                'id'         => $upload->id,
                'file'       => $upload->file_name,
                'status'     => ucfirst($upload->status), // Pending, Processing, Completed, Failed
                'products'   => $upload->total_records ?? $upload->importRecords->count(),
                'success'    => $upload->processed_successful ?? $upload->importRecords->where('status', 'successful')->count(),
                'failed'     => $upload->processed_failed ?? $upload->importRecords->where('status', 'failed')->count(),
                'date'       => $upload->created_at->format('d M Y, h:i A'),
                'records'    => $upload->importRecords->map(function ($record) {
                    return [
                        'id'      => $record->id,
                        'name'    => $record->product ? $record->product->title : "Row #{$record->row_number}",
                        'status'  => ucfirst($record->status),
                        'error'   => $record->error_message ?? '-'
                    ];
                })
            ];
        });

        return response()->json([
            'stats'   => $stats,
            'history' => $history
        ]);
    }
}