<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Campaign;
use SimpleSoftwareIO\QrCode\Facades\QrCode;
use Illuminate\Http\Response;

class QrCodeController extends Controller
{
    /**
     * Generate a QR code for a specific campaign.
     * Accessible publicly or for download.
     */
    public function generate(string $id)
    {
        $campaign = Campaign::findOrFail($id);
        
        // Define the target URL (Frontend URL /apply/{token})
        $targetUrl = config('app.frontend_url', 'http://localhost:3000') . '/' . $campaign->token;

        $logoPath = storage_path('app/public/assets/logo.png');
        
        // 1. Generate QR Code as PNG string
        $qrCodeData = QrCode::format('png')
            ->size(500)
            ->margin(2)
            ->errorCorrection('H')
            ->generate($targetUrl);

        // 2. Load images into GD
        $qrImage = imagecreatefromstring($qrCodeData);
        if (!$qrImage) {
            return response('Error generating QR code base', 500);
        }

        if (file_exists($logoPath)) {
            $logoImage = imagecreatefrompng($logoPath);
            if ($logoImage) {
                // Get image dimensions
                $qrWidth = imagesx($qrImage);
                $qrHeight = imagesy($qrImage);
                $logoWidth = imagesx($logoImage);
                $logoHeight = imagesy($logoImage);

                // Calculate logo size (25% of QR width)
                $targetLogoWidth = $qrWidth * 0.25;
                $targetLogoHeight = ($logoHeight / $logoWidth) * $targetLogoWidth;

                // Center coordinates
                $x = ($qrWidth - $targetLogoWidth) / 2;
                $y = ($qrHeight - $targetLogoHeight) / 2;

                // 3. Add white background margin for logo
                $marginSize = 10; // Margin in pixels
                $bgX = $x - $marginSize;
                $bgY = $y - $marginSize;
                $bgW = $targetLogoWidth + ($marginSize * 2);
                $bgH = $targetLogoHeight + ($marginSize * 2);

                $white = imagecolorallocate($qrImage, 255, 255, 255);
                imagefilledrectangle($qrImage, $bgX, $bgY, $bgX + $bgW, $bgY + $bgH, $white);

                // 4. Copy logo onto QR
                imagecopyresampled(
                    $qrImage, $logoImage,
                    $x, $y, 0, 0,
                    $targetLogoWidth, $targetLogoHeight,
                    $logoWidth, $logoHeight
                );

                imagedestroy($logoImage);
            }
        }

        // 5. Output processed image
        ob_start();
        imagepng($qrImage);
        $finalImage = ob_get_clean();
        imagedestroy($qrImage);

        return response($finalImage)
            ->header('Content-Type', 'image/png')
            ->header('Content-Disposition', 'inline; filename="qr-campaign-'.$campaign->token.'.png"');
    }
}
