"use client";

import type { CSSProperties } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { attendanceApi } from "@/lib/api/attendance";
import { buildAttendanceVerificationSignals } from "@/lib/attendance/join-signals";
import type {
  AttendanceMarkReceipt,
  FaceBoundingBox,
  FaceVerificationPayload,
  FaceVerificationStatus,
} from "@/types/attendance-session-live";

const MEDIAPIPE_TASKS_VERSION = "0.10.35";
const MEDIAPIPE_WASM_ROOT = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_TASKS_VERSION}/wasm`;
const MEDIAPIPE_FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

type CameraState =
  | "idle"
  | "requesting_permission"
  | "starting"
  | "ready"
  | "permission_denied"
  | "error";

type DetectorState = "idle" | "loading" | "ready" | "error";

type FaceDetectorLike = {
  detectForVideo?: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => { detections?: unknown[] };
  close?: () => void;
};

type DetectionSnapshot = {
  status: FaceVerificationStatus;
  message: string;
  faceCount: number;
  detectionConfidence: number | null;
  brightnessScore: number | null;
  faceAreaRatio: number | null;
  frameWidth: number | null;
  frameHeight: number | null;
  boundingBox: FaceBoundingBox | null;
  capturedAt: string;
};

const FACE_PROVIDER = "MEDIAPIPE";
const MIN_CONFIDENCE = 0.65;
const MIN_BRIGHTNESS = 35;
const MIN_FACE_AREA_RATIO = 0.08;

function getDetectorMessage(status: FaceVerificationStatus) {
  switch (status) {
    case "FACE_DETECTED":
      return "Face detected. Hold still and verify when ready.";
    case "FACE_NOT_FOUND":
      return "Face not found. Please position your face inside the frame.";
    case "MOVE_CLOSER":
      return "Move closer to the camera so your face fits clearly inside the frame.";
    case "LIGHTING_TOO_DARK":
      return "Lighting is too dark. Please move to a brighter area.";
    case "MULTIPLE_FACES_DETECTED":
      return "Multiple faces detected. Only one face should be visible.";
    case "LOW_CONFIDENCE":
      return "Low confidence detection. Look directly at the camera and try again.";
    case "FACE_MISMATCH":
      return "Live face does not match the registered profile.";
    case "VERIFICATION_SUCCESS":
      return "Verification success.";
    default:
      return "Face detection is preparing.";
  }
}

function normalizeBoundingBox(
  raw: Record<string, unknown> | null,
): FaceBoundingBox | null {
  if (!raw) return null;
  const x = Number(raw.originX ?? raw.x ?? 0);
  const y = Number(raw.originY ?? raw.y ?? 0);
  const width = Number(raw.width ?? 0);
  const height = Number(raw.height ?? 0);
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }
  return { x, y, width, height };
}

function sampleBrightness(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): number | null {
  const width = 64;
  const height = 48;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  canvas.width = width;
  canvas.height = height;
  context.drawImage(video, 0, 0, width, height);
  const frame = context.getImageData(0, 0, width, height).data;
  let total = 0;
  for (let index = 0; index < frame.length; index += 4) {
    total +=
      0.2126 * (frame[index] ?? 0) +
      0.7152 * (frame[index + 1] ?? 0) +
      0.0722 * (frame[index + 2] ?? 0);
  }
  return Number((total / (width * height)).toFixed(1));
}

function deriveSnapshot(
  video: HTMLVideoElement,
  detectionPayload: Array<Record<string, unknown>>,
  canvas: HTMLCanvasElement,
): DetectionSnapshot {
  const faceCount = detectionPayload.length;
  const firstDetection = detectionPayload[0] ?? null;
  const categories = Array.isArray(firstDetection?.categories)
    ? (firstDetection?.categories as Array<Record<string, unknown>>)
    : [];
  const confidence = categories.length
    ? Number(categories[0]?.score ?? 0)
    : null;
  const boundingBox = normalizeBoundingBox(
    firstDetection?.boundingBox as Record<string, unknown> | null,
  );
  const frameWidth = video.videoWidth || null;
  const frameHeight = video.videoHeight || null;
  const brightness = sampleBrightness(video, canvas);
  const faceAreaRatio =
    boundingBox && frameWidth && frameHeight
      ? Number(
          (
            (boundingBox.width * boundingBox.height) /
            (frameWidth * frameHeight)
          ).toFixed(4),
        )
      : null;

  let status: FaceVerificationStatus = "FACE_NOT_FOUND";
  if (faceCount <= 0) {
    status = "FACE_NOT_FOUND";
  } else if (faceCount > 1) {
    status = "MULTIPLE_FACES_DETECTED";
  } else if (brightness !== null && brightness < MIN_BRIGHTNESS) {
    status = "LIGHTING_TOO_DARK";
  } else if (confidence === null || confidence < MIN_CONFIDENCE) {
    status = "LOW_CONFIDENCE";
  } else if (faceAreaRatio === null || faceAreaRatio < MIN_FACE_AREA_RATIO) {
    status = "MOVE_CLOSER";
  } else {
    status = "FACE_DETECTED";
  }

  return {
    status,
    message: getDetectorMessage(status),
    faceCount,
    detectionConfidence:
      confidence !== null && Number.isFinite(confidence)
        ? Number(confidence.toFixed(3))
        : null,
    brightnessScore: brightness,
    faceAreaRatio,
    frameWidth,
    frameHeight,
    boundingBox,
    capturedAt: new Date().toISOString(),
  };
}

export function useSessionFaceVerification(sessionId: string | null) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const detectorRef = useRef<FaceDetectorLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const lastFaceCountRef = useRef<number | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [cameraMessage, setCameraMessage] = useState(
    "Please allow camera access to continue with face verification.",
  );
  const [detectorState, setDetectorState] = useState<DetectorState>("idle");
  const [detection, setDetection] = useState<DetectionSnapshot | null>(null);
  const [receipt, setReceipt] = useState<AttendanceMarkReceipt | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastVideoTimeRef.current = -1;
    lastFaceCountRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const captureLiveImage = useCallback(() => {
    if (!videoRef.current) {
      throw new Error("Camera preview is not available.");
    }
    if (!canvasRef.current) {
      canvasRef.current = document.createElement("canvas");
    }
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) {
      throw new Error("Camera frame is not ready yet.");
    }
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Unable to capture the live face frame.");
    }
    context.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.9);
  }, []);

  const ensureDetector = useCallback(async () => {
    if (detectorRef.current) return detectorRef.current;
    setDetectorState("loading");
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const resolver =
        await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_ROOT);
      detectorRef.current = await vision.FaceDetector.createFromOptions(
        resolver,
        {
          baseOptions: {
            modelAssetPath: MEDIAPIPE_FACE_MODEL,
          },
          runningMode: "VIDEO",
          minDetectionConfidence: MIN_CONFIDENCE,
        },
      );
      setDetectorState("ready");
      return detectorRef.current;
    } catch (error) {
      setDetectorState("error");
      console.error("[FaceDetection] Detection Errors", error);
      throw error;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (cameraState === "ready" || !videoRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState("error");
      setCameraMessage("Camera access is not supported in this browser.");
      return;
    }

    try {
      setCameraState("requesting_permission");
      setCameraMessage("Requesting camera permission...");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraState("starting");
      setCameraMessage("Starting camera preview...");
      videoRef.current.srcObject = stream;
      await new Promise<void>((resolve) => {
        const video = videoRef.current;
        if (!video) {
          resolve();
          return;
        }
        if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
          resolve();
          return;
        }
        const onLoadedMetadata = () => {
          video.removeEventListener("loadedmetadata", onLoadedMetadata);
          resolve();
        };
        video.addEventListener("loadedmetadata", onLoadedMetadata);
      });
      await videoRef.current.play();
      setCameraState("ready");
      setCameraMessage("Camera preview ready.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to access camera.";
      if (/permission|denied|notallowed/i.test(message)) {
        setCameraState("permission_denied");
        setCameraMessage("Camera permission denied.");
      } else {
        setCameraState("error");
        setCameraMessage(message);
      }
      console.error("[FaceDetection] Detection Errors", error);
    }
  }, [cameraState]);

  useEffect(() => {
    if (cameraState !== "ready" || !videoRef.current || !sessionId) return;

    let cancelled = false;

    const run = async () => {
      try {
        const detector = await ensureDetector();
        if (cancelled || !videoRef.current) return;
        if (!canvasRef.current) {
          canvasRef.current = document.createElement("canvas");
        }

        const tick = () => {
          if (
            cancelled ||
            !videoRef.current ||
            !canvasRef.current ||
            !detector?.detectForVideo
          ) {
            return;
          }

          if (
            videoRef.current.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
          ) {
            rafRef.current = window.requestAnimationFrame(tick);
            return;
          }
          if (videoRef.current.currentTime === lastVideoTimeRef.current) {
            rafRef.current = window.requestAnimationFrame(tick);
            return;
          }
          lastVideoTimeRef.current = videoRef.current.currentTime;

          const result = detector.detectForVideo(
            videoRef.current,
            performance.now(),
          );
          const detections = Array.isArray(result?.detections)
            ? (result.detections as Array<Record<string, unknown>>)
            : [];
          if (lastFaceCountRef.current !== detections.length) {
            lastFaceCountRef.current = detections.length;
          }
          setDetection(
            deriveSnapshot(videoRef.current, detections, canvasRef.current),
          );
          rafRef.current = window.requestAnimationFrame(tick);
        };

        tick();
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Face detector failed to start.";
        setDetectorState("error");
        setCameraMessage(message);
        console.error("[FaceDetection] Detection Errors", error);
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cameraState, ensureDetector, sessionId]);

  useEffect(() => {
    return () => {
      stopCamera();
      detectorRef.current?.close?.();
      detectorRef.current = null;
    };
  }, [stopCamera]);

  const verifyFace = useCallback(async () => {
    if (!sessionId || !detection) return;
    if (cameraState !== "ready") {
      toast.error("Camera is not ready yet.");
      return;
    }

    setIsSubmitting(true);
    try {
      const signals = await buildAttendanceVerificationSignals();
      const imageDataUrl = captureLiveImage();
      const payload: FaceVerificationPayload = {
        session_id: sessionId,
        provider: FACE_PROVIDER,
        face_count: detection.faceCount,
        image_data_url: imageDataUrl,
        detection_confidence: detection.detectionConfidence ?? undefined,
        brightness_score: detection.brightnessScore ?? undefined,
        face_area_ratio: detection.faceAreaRatio ?? undefined,
        frame_width: detection.frameWidth ?? undefined,
        frame_height: detection.frameHeight ?? undefined,
        captured_at: detection.capturedAt,
        bounding_box: detection.boundingBox ?? undefined,
        ...signals,
      };

      const verification = await attendanceApi.verifyFace(payload);
      if (!verification.verified || !verification.verification_token) {
        setDetection((current) =>
          current
            ? {
                ...current,
                status: verification.status,
                message: verification.message,
              }
            : null,
        );
        return;
      }

      const marked = await attendanceApi.markAttendance({
        ...payload,
        verification_token: verification.verification_token,
      });
      setReceipt(marked);
      setDetection((current) =>
        current
          ? {
              ...current,
              status: "VERIFICATION_SUCCESS",
              message: "Attendance successfully marked.",
            }
          : null,
      );
      toast.success("Attendance successfully marked.");
      stopCamera();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Face verification failed.";
      toast.error(message);
      setDetection((current) =>
        current
          ? {
              ...current,
              message,
            }
          : null,
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [cameraState, captureLiveImage, detection, sessionId, stopCamera]);

  const progress = useMemo(() => {
    if (receipt) return 100;
    if (isSubmitting) return 90;
    if (detection?.status === "FACE_DETECTED") return 72;
    if (cameraState === "ready") return 48;
    if (cameraState === "starting" || cameraState === "requesting_permission") {
      return 24;
    }
    return 10;
  }, [cameraState, detection?.status, isSubmitting, receipt]);

  const frameStyle = useMemo<CSSProperties | null>(() => {
    const bbox = detection?.boundingBox;
    if (!bbox || !detection?.frameWidth || !detection.frameHeight) {
      return null;
    }
    return {
      left: `${(bbox.x / detection.frameWidth) * 100}%`,
      top: `${(bbox.y / detection.frameHeight) * 100}%`,
      width: `${(bbox.width / detection.frameWidth) * 100}%`,
      height: `${(bbox.height / detection.frameHeight) * 100}%`,
    };
  }, [detection]);

  return {
    videoRef,
    startCamera,
    stopCamera,
    verifyFace,
    cameraState,
    cameraMessage,
    detectorState,
    detection,
    receipt,
    isSubmitting,
    progress,
    frameStyle,
    canVerify:
      cameraState === "ready" &&
      detectorState === "ready" &&
      !isSubmitting &&
      !receipt,
  };
}
