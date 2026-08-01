# Shopify Product CSV Importer

A full-stack application built with Laravel 12 and React (Vite) to handle bulk product imports to Shopify via CSV files. CSVs are processed asynchronously using Laravel Queues to prevent HTTP timeout issues on larger datasets.

# Features
- Drag & Drop Upload: React frontend with client-side CSV validation (MIME type and file size).

- Async Queue Processing: Offloads CSV parsing and Shopify API sync to Laravel background queue jobs.

- Shopify API Sync: Automatically creates new products or updates existing ones using matching SKUs.

- Import Dashboard: Real-time import tracking, job status updates (pending, processing, completed, failed), and row-level error logging.

#Tech Stack
Backend: Laravel 12, MySQL, Laravel Queues

Frontend: React.js (Vite), Tailwind CSS, Axios

API: Shopify Admin API

# Prerequisites
- PHP >= 8.2 & Composer
- Node.js >= 18.x & npm
- MySQL
- Shopify Partner Development Store Credentials

# Setup Instructions

1. Backend Setup (Laravel)
Run these commands from the project root:

git clone https://github.com/Vasu-Rupolia/vrhunec_laravel_assessment.git

cd vrhunec_laravel_assessment/backend

composer install

cp .env.example .env

php artisan key:generate

Configure your MySQL database and Shopify credentials in .env:

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=vrhunec_assessment
DB_USERNAME=root
DB_PASSWORD=

QUEUE_CONNECTION=database

SHOPIFY_STORE_URL=your-store.myshopify.com
SHOPIFY_ACCESS_TOKEN=shpat_xxxxxxxxxxxxxxxxxxxxxxxx
SHOPIFY_COLLECTION_ID=collection id
SHOPIFY_API_VERSION=2026-07

After updating .env, run migrations:

php artisan migrate
php artisan storage:link

2. Frontend Setup (React + Vite)
In a new terminal, navigate to the frontend folder from project root:

cd vrhunec_laravel_assessment/frontend

npm install

cp .env.example .env

Ensure VITE_API_BASE_URL in .env points to your Laravel server URL:

VITE_API_BASE_URL=http://localhost:8000/api

# Running the Application
Open 3 separate terminal windows from the project root (vrhunec_laravel_assessment):

Terminal 1 (Laravel Server):
cd backend
php artisan serve

Terminal 2 (Queue Worker - Mandatory for processing CSVs):
cd backend
php artisan queue:work

Terminal 3 (React Frontend):
cd frontend
npm run dev

The frontend will be accessible at http://localhost:5173.

Design Decisions & Assumptions
Queue Architecture: CSV parsing and Shopify REST API calls run inside a queued job (ProcessCsvImportJob) to ensure smooth performance even for larger CSVs.

Demo Video

https://www.loom.com/share/983b4ea60fa44abab2e6b58999b1fc88