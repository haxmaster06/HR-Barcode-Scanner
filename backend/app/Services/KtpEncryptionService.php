<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Crypt;

class KtpEncryptionService
{
    /**
     * Encrypt a file and save it to storage.
     *
     * @param \Illuminate\Http\UploadedFile $file
     * @param string $path
     * @return string The stored path
     */
    public function encryptAndStore($file, $path)
    {
        $contents = file_get_contents($file->getRealPath());
        $encrypted = Crypt::encryptString($contents);
        
        $filename = $file->hashName();
        $fullPath = rtrim($path, '/') . '/' . $filename;
        
        Storage::disk('public')->put($fullPath, $encrypted);
        
        return $fullPath; // Stored in public disk (which is a persistent volume) but encrypted for security
    }

    /**
     * Decrypt a file from storage.
     *
     * @param string $path
     * @return string|null The decrypted contents, or null if not found
     */
    public function decrypt($path)
    {
        if (!Storage::disk('public')->exists($path)) {
            // Check local disk for legacy files
            if (Storage::disk('local')->exists($path)) {
                $encrypted = Storage::disk('local')->get($path);
                try {
                    return Crypt::decryptString($encrypted);
                } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                    return $encrypted;
                }
            }
            return null;
        }

        $encrypted = Storage::disk('public')->get($path);
        try {
            return Crypt::decryptString($encrypted);
        } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
            // If decryption fails, it might be an unencrypted file saved in public disk
            return $encrypted;
        }
    }

    /**
     * Delete a file from storage.
     *
     * @param string $path
     * @return bool
     */
    public function delete($path)
    {
        $deleted = false;
        if (Storage::disk('public')->exists($path)) {
            $deleted = Storage::disk('public')->delete($path) || $deleted;
        }
        if (Storage::disk('local')->exists($path)) {
            $deleted = Storage::disk('local')->delete($path) || $deleted;
        }
        return $deleted;
    }
}
