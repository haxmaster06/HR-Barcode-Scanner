<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;

class NotificationController extends Controller
{
    /**
     * Get recent notifications
     */
    public function index(): JsonResponse
    {
        $notifications = Notification::orderBy('created_at', 'desc')->take(50)->get();
        $unreadCount = Notification::unread()->count();

        return response()->json([
            'status' => 'success',
            'unread_count' => $unreadCount,
            'data' => $notifications
        ]);
    }

    /**
     * Mark single notification as read
     */
    public function markAsRead(string $id): JsonResponse
    {
        $notification = Notification::findOrFail($id);
        
        if (is_null($notification->read_at)) {
            $notification->update(['read_at' => now()]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Notifikasi ditandai sudah dibaca',
            'data' => $notification
        ]);
    }

    /**
     * Mark all unread notifications as read
     */
    public function markAllAsRead(): JsonResponse
    {
        Notification::unread()->update(['read_at' => now()]);

        return response()->json([
            'status' => 'success',
            'message' => 'Semua notifikasi belum dibaca ditandai sudah dibaca'
        ]);
    }

    /**
     * Delete single notification
     */
    public function destroy(string $id): JsonResponse
    {
        $notification = Notification::findOrFail($id);
        $notification->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Notifikasi berhasil dihapus'
        ]);
    }

    /**
     * Clear all notifications
     */
    public function clearAll(): JsonResponse
    {
        Notification::query()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Semua notifikasi berhasil dihapus'
        ]);
    }
}
