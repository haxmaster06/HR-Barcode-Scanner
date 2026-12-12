'use client';

import { useState, useCallback } from 'react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import Cropper from 'react-easy-crop';
import type { Area, Point } from 'react-easy-crop';

interface ImageCropModalProps {
  imageSrc: string;
  onComplete: (croppedFile: File) => void;
  onCancel: () => void;
  aspect?: number;
  title?: string;
}

/**
 * Crops an image given the source URL and crop area,
 * returning a Blob of the cropped result.
 */
async function getCroppedImg(imageSrc: string, pixelCrop: Area): Promise<Blob> {
  const image = new Image();
  image.crossOrigin = 'anonymous';

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = reject;
    image.src = imageSrc;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas toBlob failed'));
      },
      'image/jpeg',
      0.92,
    );
  });
}

export default function ImageCropModal({
  imageSrc,
  onComplete,
  onCancel,
  aspect = 3 / 4,
  title = 'Atur Foto',
}: ImageCropModalProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    setProcessing(true);
    try {
      const blob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const file = new File([blob], 'cropped-photo.jpg', { type: 'image/jpeg' });
      onComplete(file);
    } catch (err) {
      console.error('Crop failed:', err);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open onClose={onCancel} className="relative z-[100]">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200" aria-hidden />
      <div className="fixed inset-0 flex items-center justify-center p-4">
      <DialogPanel className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-float-hover animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/10">
          <DialogTitle className="type-title text-on-surface">{title}</DialogTitle>
          <button
            onClick={onCancel}
            className="w-11 h-11 rounded-xl flex items-center justify-center text-on-surface-variant hover:bg-primary/5 hover:text-primary transition-all"
            aria-label="Tutup"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Crop Area */}
        <div className="relative w-full h-80 sm:h-96 bg-black">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={aspect}
            onCropChange={setCrop}
            onCropComplete={onCropComplete}
            onZoomChange={setZoom}
            cropShape="rect"
            showGrid={true}
            style={{
              containerStyle: { background: '#000' },
              cropAreaStyle: {
                border: '2px solid rgba(255,255,255,0.6)',
                borderRadius: '12px',
              },
            }}
          />
        </div>

        {/* Controls */}
        <div className="px-6 py-4 space-y-4 border-t border-outline-variant/10">
          {/* Zoom */}
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-on-surface-variant/60 text-lg">zoom_out</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 h-1.5 bg-primary/15 rounded-full appearance-none cursor-pointer accent-primary
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer
                [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
            />
            <span className="material-symbols-outlined text-on-surface-variant/60 text-lg">zoom_in</span>
          </div>

          {/* Rotation */}
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-on-surface-variant/60 text-lg">rotate_left</span>
            <input
              type="range"
              min={-45}
              max={45}
              step={1}
              value={rotation}
              onChange={(e) => setRotation(Number(e.target.value))}
              className="flex-1 h-1.5 bg-primary/15 rounded-full appearance-none cursor-pointer accent-primary
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer
                [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
            />
            <span className="material-symbols-outlined text-on-surface-variant/60 text-lg">rotate_right</span>
            {rotation !== 0 && (
              <button
                onClick={() => setRotation(0)}
                className="type-meta font-bold text-primary hover:underline ml-1"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 py-4 border-t border-outline-variant/10">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl font-bold type-body text-on-surface bg-white ring-1 ring-inset ring-outline-variant/60 hover:ring-primary/50 transition-all"
          >
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={processing}
            className={`flex-1 py-3 rounded-xl font-bold type-body text-on-primary signature-texture-cta shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 ${processing ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {processing ? (
              <span className="animate-pulse">Memproses...</span>
            ) : (
              <>
                <span className="material-symbols-outlined text-lg">check</span>
                Gunakan Foto Ini
              </>
            )}
          </button>
        </div>
      </DialogPanel>
      </div>
    </Dialog>
  );
}
