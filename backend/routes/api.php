<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\CampaignController;
use App\Http\Controllers\ApplicationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\QrCodeController;
use App\Http\Controllers\QuestionController;
use App\Http\Controllers\MasterDataController;
use App\Http\Controllers\QuestionnaireTemplateController;
use App\Http\Controllers\MessageTemplateController;
use App\Http\Controllers\AuditLogController;

/*
|--------------------------------------------------------------------------
| Public Endpoints (Applicant Side)
|--------------------------------------------------------------------------
*/
Route::get('/campaigns/{token}', [CampaignController::class, 'showByToken']);
Route::post('/campaigns/{token}/apply', [ApplicationController::class, 'store']);
Route::post('/audit-log', [AuditLogController::class, 'store']);

// Applicant documents (PII) — self-authenticating via signed URL, no direct public
// storage access. Signed URLs are only ever generated for authenticated HR users.
Route::get('/files/applicant/{id}/{type}', [ApplicationController::class, 'serveFile'])
    ->middleware('signed')
    ->name('applicant.file');



// Public Master Data (diakses oleh form pelamar untuk dropdown)
Route::get('/master/education-levels', [MasterDataController::class, 'educationIndex']);
Route::get('/master/job-titles', [MasterDataController::class, 'jobTitleIndex']);
Route::get('/master/positions', [MasterDataController::class, 'positionIndex']);
Route::get('/master/skills', [MasterDataController::class, 'skillIndex']);
Route::get('/master/skills/categories', [MasterDataController::class, 'skillCategories']);
Route::get('/master/departments', [MasterDataController::class, 'departmentIndex']);
Route::get('/master/positions/departments', [MasterDataController::class, 'positionDepartments']);
Route::get('/master/education-levels/list', [MasterDataController::class, 'educationLevelsList']);

/*
|--------------------------------------------------------------------------
| Protected Endpoints (HR Dashboard Side)
|--------------------------------------------------------------------------
*/

// Authentication
Route::post('/login', [App\Http\Controllers\AuthController::class, 'login'])
    ->middleware('throttle:6,1');

Route::middleware('auth:sanctum')->group(function () {
    // Authentication
    Route::post('/logout', [App\Http\Controllers\AuthController::class, 'logout']);
    Route::get('/user', [App\Http\Controllers\AuthController::class, 'user']);

    // Admin Users Management
    Route::apiResource('users', App\Http\Controllers\UserController::class);

    // Dashboard Stats
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Audit Logs
    Route::get('/audit-logs', [AuditLogController::class, 'index']);
    Route::get('/audit-logs/stats', [AuditLogController::class, 'stats']);
    Route::get('/audit-logs/sessions/{sessionId}', [AuditLogController::class, 'sessionTimeline']);
    Route::delete('/audit-logs/{id}', [AuditLogController::class, 'destroy']);
    Route::post('/audit-logs/bulk-delete', [AuditLogController::class, 'bulkDestroy']);

    // Campaign Management
    Route::post('/campaigns-bulk-delete', [CampaignController::class, 'bulkDestroy']);
    Route::apiResource('campaigns', CampaignController::class)->except(['show']);
    Route::get('/campaigns/{id}', [CampaignController::class, 'show']);
    Route::get('/campaigns/{id}/qr', [QrCodeController::class, 'generate']);

    // Question Management
    Route::get('/campaigns/{id}/questions', [QuestionController::class, 'index']);
    Route::post('/campaigns/{id}/questions', [QuestionController::class, 'store']);
    Route::post('/campaigns/{id}/questions/reorder', [QuestionController::class, 'reorder']);
    Route::put('/campaigns/{id}/questions/{questionId}', [QuestionController::class, 'update']);
    Route::delete('/campaigns/{id}/questions/{questionId}', [QuestionController::class, 'destroy']);
    Route::delete('/campaigns/{id}/questions', [QuestionController::class, 'destroyAll']);

    // Applicants Management
    Route::get('/applicants', [ApplicationController::class, 'index']);
    Route::get('/applicants/{id}', [ApplicationController::class, 'show']);
    Route::put('/applicants/{id}/status', [ApplicationController::class, 'updateStatus']);
    Route::put('/applicants/{id}', [ApplicationController::class, 'update']);
    Route::delete('/applicants/{id}', [ApplicationController::class, 'destroy']);
    Route::post('/applicants/bulk-delete', [ApplicationController::class, 'bulkDestroy']);
    Route::get('/applicants/{id}/documents/{type}', [ApplicationController::class, 'downloadDocument']);
    Route::get('/applicants/{id}/ktp-image', [ApplicationController::class, 'ktpImage']);
    Route::post('/applicants/{id}/toggle-scoring', [ApplicationController::class, 'toggleScoring']);

    // Master Data Management (CUD — Read is public above)
    Route::post('/master/education-levels', [MasterDataController::class, 'educationStore']);
    Route::put('/master/education-levels/{id}', [MasterDataController::class, 'educationUpdate']);
    Route::delete('/master/education-levels/{id}', [MasterDataController::class, 'educationDestroy']);
    Route::post('/master/education-levels/bulk-delete', [MasterDataController::class, 'educationBulkDestroy']);

    Route::post('/master/job-titles', [MasterDataController::class, 'jobTitleStore']);
    Route::put('/master/job-titles/{id}', [MasterDataController::class, 'jobTitleUpdate']);
    Route::delete('/master/job-titles/{id}', [MasterDataController::class, 'jobTitleDestroy']);
    Route::post('/master/job-titles/bulk-delete', [MasterDataController::class, 'jobTitleBulkDestroy']);

    Route::post('/master/positions', [MasterDataController::class, 'positionStore']);
    Route::put('/master/positions/{id}', [MasterDataController::class, 'positionUpdate']);
    Route::delete('/master/positions/{id}', [MasterDataController::class, 'positionDestroy']);
    Route::post('/master/positions/bulk-delete', [MasterDataController::class, 'positionBulkDestroy']);

    Route::post('/master/skills', [MasterDataController::class, 'skillStore']);
    Route::post('/master/departments', [MasterDataController::class, 'departmentStore']);
    Route::put('/master/departments/{id}', [MasterDataController::class, 'departmentUpdate']);
    Route::delete('/master/departments/{id}', [MasterDataController::class, 'departmentDestroy']);
    Route::post('/master/departments/bulk-delete', [MasterDataController::class, 'departmentBulkDestroy']);
    Route::put('/master/skills/{id}', [MasterDataController::class, 'skillUpdate']);
    Route::delete('/master/skills/{id}', [MasterDataController::class, 'skillDestroy']);
    Route::post('/master/skills/bulk-delete', [MasterDataController::class, 'skillBulkDestroy']);

    // Questionnaire Template Management
    Route::get('/questionnaire-templates', [QuestionnaireTemplateController::class, 'index']);
    Route::get('/questionnaire-templates/{id}', [QuestionnaireTemplateController::class, 'show']);
    Route::post('/questionnaire-templates', [QuestionnaireTemplateController::class, 'store']);
    Route::put('/questionnaire-templates/{id}', [QuestionnaireTemplateController::class, 'update']);
    Route::delete('/questionnaire-templates/{id}', [QuestionnaireTemplateController::class, 'destroy']);
    Route::post('/questionnaire-templates/bulk-delete', [QuestionnaireTemplateController::class, 'bulkDestroy']);
    Route::post('/questionnaire-templates/from-campaign/{campaignId}', [QuestionnaireTemplateController::class, 'fromCampaign']);
    Route::post('/questionnaire-templates/{id}/apply/{campaignId}', [QuestionnaireTemplateController::class, 'applyToCampaign']);
    Route::post('/questionnaire-templates/{id}/items', [QuestionnaireTemplateController::class, 'storeItem']);
    Route::put('/questionnaire-templates/{id}/items/{itemId}', [QuestionnaireTemplateController::class, 'updateItem']);
    Route::delete('/questionnaire-templates/{id}/items/{itemId}', [QuestionnaireTemplateController::class, 'destroyItem']);
    Route::delete('/questionnaire-templates/{id}/items-all', [QuestionnaireTemplateController::class, 'destroyAllItems']);

    // Message Template Management (template pesan WhatsApp ke kandidat)
    Route::get('/message-templates', [MessageTemplateController::class, 'index']);
    Route::post('/message-templates', [MessageTemplateController::class, 'store']);
    Route::put('/message-templates/{id}', [MessageTemplateController::class, 'update']);
    Route::delete('/message-templates/{id}', [MessageTemplateController::class, 'destroy']);
    Route::post('/message-templates/{id}/duplicate', [MessageTemplateController::class, 'duplicate']);

    // Notifications
    Route::get('/notifications', [\App\Http\Controllers\NotificationController::class, 'index']);
    Route::patch('/notifications/{id}/read', [\App\Http\Controllers\NotificationController::class, 'markAsRead']);
    Route::post('/notifications/mark-all-read', [\App\Http\Controllers\NotificationController::class, 'markAllAsRead']);
    Route::delete('/notifications/{id}', [\App\Http\Controllers\NotificationController::class, 'destroy']);
    Route::delete('/notifications/clear-all/all', [\App\Http\Controllers\NotificationController::class, 'clearAll']);
    
    // Security & Access
    Route::post('/change-password', [\App\Http\Controllers\AuthController::class, 'changePassword']);
    Route::get('/sessions', [\App\Http\Controllers\AuthController::class, 'sessions']);
    Route::delete('/sessions/{id}', [\App\Http\Controllers\AuthController::class, 'revokeToken']);

    // Scoring Configuration
    Route::get('scoring-config', [\App\Http\Controllers\ScoringConfigController::class, 'index']);
    Route::put('scoring-config', [\App\Http\Controllers\ScoringConfigController::class, 'update']);
    Route::post('scoring-config/recalculate', [\App\Http\Controllers\ScoringConfigController::class, 'recalculate']);
});
