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
        // Paginate 10 per page while eager-loading relations
        $uploads = Upload::with(['importRecords.product'])
            ->latest()
            ->paginate(10);

        // Summary stats stay global
        $stats = [
            'total_imports'       => Upload::count(),
            'successful_products' => ImportRecord::where('status', 'successful')->count(),
            'failed_products'     => ImportRecord::where('status', 'failed')->count(),
        ];

        // Transform collection while keeping paginator structure intact
        $transformed = $uploads->getCollection()->map(function ($upload) {
            return [
                'id'       => $upload->id,
                'file'     => $upload->file_name,
                'status'   => ucfirst($upload->status),
                'products' => $upload->total_records ?? $upload->importRecords->count(),
                'success'  => $upload->processed_successful ?? $upload->importRecords->where('status', 'successful')->count(),
                'failed'   => $upload->processed_failed ?? $upload->importRecords->where('status', 'failed')->count(),
                'date'     => $upload->created_at->format('d M Y, h:i A'),
                'records'  => $upload->importRecords->map(function ($record) {
                    return [
                        'id'     => $record->id,
                        'name'   => $record->product ? $record->product->title : "Row #{$record->row_number}",
                        'status' => ucfirst($record->status),
                        'error'  => $record->error_message ?? '-'
                    ];
                })
            ];
        });

        // Re-attach transformed items to the paginator instance
        $uploads->setCollection($transformed);

        return response()->json([
            'stats'   => $stats,
            'history' => $uploads
        ]);
    }
}