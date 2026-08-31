"use client";

import { useState, useRef, useCallback } from "react";
import ReactCrop, {
  type Crop,
  type PixelCrop,
  centerCrop,
  makeAspectCrop,
  convertToPixelCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";

interface ImageCropModalProps {
  /** The image source URL (object URL from file picker) */
  imageSrc: string;
  /** Aspect ratio for the crop (e.g., 1 for square/circle). Undefined = free */
  aspect?: number;
  /** Whether to show a circular crop guide mask */
  circularCrop?: boolean;
  /** Label shown in the modal header */
  title?: string;
  /** Called with the cropped image blob on confirm */
  onCropDone: (croppedBlob: Blob, previewUrl: string) => void;
  /** Called when the user cancels */
  onCancel: () => void;
}

export default function ImageCropModal({
  imageSrc,
  aspect,
  circularCrop = false,
  title = "Crop Image",
  onCropDone,
  onCancel,
}: ImageCropModalProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);

  const onImageLoad = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      imgRef.current = e.currentTarget;
      const { naturalWidth, naturalHeight } = e.currentTarget;

      const targetAspect = aspect || (circularCrop ? 1 : undefined);

      let initialCrop: Crop;
      if (targetAspect) {
        initialCrop = centerCrop(
          makeAspectCrop(
            {
              unit: "%",
              width: 75,
            },
            targetAspect,
            naturalWidth,
            naturalHeight
          ),
          naturalWidth,
          naturalHeight
        );
      } else {
        initialCrop = {
          unit: "%",
          x: 10,
          y: 10,
          width: 80,
          height: 80,
        };
      }

      setCrop(initialCrop);
      setCompletedCrop(
        convertToPixelCrop(initialCrop, naturalWidth, naturalHeight)
      );
    },
    [aspect, circularCrop]
  );

  const handleConfirm = useCallback(() => {
    if (!imgRef.current || !completedCrop) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const image = imgRef.current;
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    // Use high resolution from actual image dimensions
    const pixelWidth = Math.round(completedCrop.width * scaleX);
    const pixelHeight = Math.round(completedCrop.height * scaleY);
    const pixelX = Math.round(completedCrop.x * scaleX);
    const pixelY = Math.round(completedCrop.y * scaleY);

    canvas.width = pixelWidth;
    canvas.height = pixelHeight;

    ctx.drawImage(
      image,
      pixelX,
      pixelY,
      pixelWidth,
      pixelHeight,
      0,
      0,
      pixelWidth,
      pixelHeight
    );

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const previewUrl = URL.createObjectURL(blob);
          onCropDone(blob, previewUrl);
        }
      },
      "image/jpeg",
      0.92
    );
  }, [completedCrop, onCropDone]);

  return (
    <div className="crop-modal-overlay" onClick={onCancel}>
      <div className="crop-modal" onClick={(e) => e.stopPropagation()}>
        <div className="crop-modal-header">
          <h3>{title}</h3>
          <button onClick={onCancel} className="crop-modal-close">
            ✕
          </button>
        </div>
        <div className="crop-modal-body">
          <p className="crop-hint">
            {circularCrop
              ? "🎯 Drag & scale the circle to choose exactly what appears inside the round frame on your website."
              : "Drag to select the area that will be visible on the website."}
          </p>
          <ReactCrop
            crop={crop}
            onChange={(c) => setCrop(c)}
            onComplete={(c) => setCompletedCrop(c)}
            aspect={aspect || (circularCrop ? 1 : undefined)}
            circularCrop={circularCrop}
          >
            <img
              src={imageSrc}
              alt="Crop preview"
              onLoad={onImageLoad}
              style={{ maxHeight: "60vh", maxWidth: "100%", objectFit: "contain" }}
            />
          </ReactCrop>
        </div>
        <div className="crop-modal-footer">
          <button onClick={onCancel} className="admin-btn admin-btn-outline">
            Cancel
          </button>
          <button onClick={handleConfirm} className="admin-btn admin-btn-primary">
            ✓ Crop & Save
          </button>
        </div>
      </div>
    </div>
  );
}
