"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { studentApi } from "@/lib/api/student";
import { STUDENT_DASHBOARD_ROUTES } from "@/constants/student-dashboard";
import { useAuth } from "@/providers/auth-provider";
import { useAuthStore } from "@/stores/auth-store";
import type {
  FaceCaptureAngle,
  FaceRegistrationCapturePayload,
  StudentFaceRegisterPayload,
  StudentFaceRegisterResponse,
} from "@/types/student-profile";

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

type DetectionState = "no_face" | "multiple_faces" | "ready";

type FaceDetectorLike = {
  detectForVideo?: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => { detections?: unknown[] };
  close?: () => void;
};

type FaceDetectionSnapshot = {
  faceCount: number;
  detectionConfidence: number | null;
  state: DetectionState;
  message: string;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
};

type CapturedAngle = FaceRegistrationCapturePayload & {
  previewUrl: string;
};

export const REQUIRED_FACE_ANGLES: Array<{
  id: FaceCaptureAngle;
  label: string;
  hint: string;
}> = [
  {
    id: "front",
    label: "Looking straight",
    hint: "Face the camera directly and keep your head centered.",
  },
  {
    id: "left",
    label: "Looking left",
    hint: "Turn slightly to your left while keeping your face in frame.",
  },
  {
    id: "right",
    label: "Looking right",
    hint: "Turn slightly to your right while keeping your face in frame.",
  },
  {
    id: "up",
    label: "Slightly up",
    hint: "Tilt your chin a little upward.",
  },
  {
    id: "down",
    label: "Slightly down",
    hint: "Tilt your chin a little downward.",
  },
];

const MIN_CONFIDENCE = 0.6;

function updateFaceRegisteredInStore(response: StudentFaceRegisterResponse) {
  const current = useAuthStore.getState().user;
  if (!current) return;
  useAuthStore.setState({
    user: {
      ...current,
      face_registered: response.status.face_registered,
    },
  });
}

function deriveDetectionState(detections: unknown[]): FaceDetectionSnapshot {
  const faceCount = detections.length;
  const firstDetection =
    faceCount > 0 ? (detections[0] as Record<string, unknown>) : null;
  const categories = Array.isArray(firstDetection?.categories)
    ? (firstDetection.categories as Array<Record<string, unknown>>)
    : [];
  const detectionConfidence =
    categories.length > 0 ? Number(categories[0]?.score ?? 0) : null;
  const rawBoundingBox =
    firstDetection && typeof firstDetection.boundingBox === "object"
      ? (firstDetection.boundingBox as Record<string, unknown>)
      : null;
  const boundingBox =
    rawBoundingBox &&
    Number(rawBoundingBox.width ?? 0) > 0 &&
    Number(rawBoundingBox.height ?? 0) > 0
      ? {
          x: Number(rawBoundingBox.originX ?? rawBoundingBox.x ?? 0),
          y: Number(rawBoundingBox.originY ?? rawBoundingBox.y ?? 0),
          width: Number(rawBoundingBox.width ?? 0),
          height: Number(rawBoundingBox.height ?? 0),
        }
      : null;

  if (faceCount <= 0) {
    return {
      faceCount,
      detectionConfidence,
      state: "no_face",
      message: "No face detected. Position your face inside the frame.",
      boundingBox,
    };
  }

  if (faceCount > 1) {
    return {
      faceCount,
      detectionConfidence,
      state: "multiple_faces",
      message: "More than one face detected. Only one face should be visible.",
      boundingBox,
    };
  }

  if (
    detectionConfidence !== null &&
    Number.isFinite(detectionConfidence) &&
    detectionConfidence < MIN_CONFIDENCE
  ) {
    return {
      faceCount,
      detectionConfidence,
      state: "no_face",
      message:
        "Face detected with low confidence. Move closer and improve lighting.",
      boundingBox,
    };
  }

  return {
    faceCount,
    detectionConfidence,
    state: "ready",
    message: "Exactly one face detected. You can capture this angle.",
    boundingBox,
  };
}

export function useStudentFaceRegistration() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<FaceDetectorLike | null>(null);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const lastFaceCountRef = useRef<number | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [cameraMessage, setCameraMessage] = useState(
    "Allow camera access to start face registration.",
  );
  const [detection, setDetection] = useState<FaceDetectionSnapshot | null>(
    null,
  );
  const [captures, setCaptures] = useState<CapturedAngle[]>([]);
  const [completed, setCompleted] =
    useState<StudentFaceRegisterResponse | null>(null);

  const currentStep = captures.length;
  const currentAngle = REQUIRED_FACE_ANGLES[currentStep] ?? null;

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

  const ensureDetector = useCallback(async () => {
    if (detectorRef.current) return detectorRef.current;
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
    return detectorRef.current;
  }, []);

  const startCamera = useCallback(async () => {
    if (!videoRef.current || cameraState === "ready") return;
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
    if (cameraState !== "ready" || !videoRef.current) return;

    let cancelled = false;
    const run = async () => {
      try {
        const detector = await ensureDetector();
        if (cancelled || !videoRef.current) return;

        const tick = () => {
          if (cancelled || !videoRef.current || !detector?.detectForVideo) {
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
            ? result.detections
            : [];
          if (lastFaceCountRef.current !== detections.length) {
            lastFaceCountRef.current = detections.length;
          }
          setDetection(deriveDetectionState(detections));
          rafRef.current = window.requestAnimationFrame(tick);
        };

        tick();
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Face detector failed to load.";
        setCameraState("error");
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
  }, [cameraState, ensureDetector]);

  useEffect(() => {
    return () => {
      stopCamera();
      detectorRef.current?.close?.();
      detectorRef.current = null;
    };
  }, [stopCamera]);

  const { mutateAsync: registerFace, isPending: isSubmitting } = useMutation({
    mutationFn: (payload: StudentFaceRegisterPayload) =>
      studentApi.registerFace(payload),
    onSuccess: (response) => {
      updateFaceRegisteredInStore(response);
      queryClient.invalidateQueries({ queryKey: ["student", "face-status"] });
      queryClient.invalidateQueries({ queryKey: ["student", "profile"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      setCompleted(response);
      stopCamera();
      toast.success("Face registration completed.");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Face registration failed.");
    },
  });

  const captureCurrentAngle = useCallback(() => {
    if (!currentAngle || !videoRef.current) return;
    if (detection?.state !== "ready") {
      toast.error(detection?.message || "Exactly one face must be visible.");
      return;
    }
    if (!canvasRef.current) {
      canvasRef.current = document.createElement("canvas");
    }
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      toast.error("Could not capture frame.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageDataUrl = canvas.toDataURL("image/jpeg", 0.86);
    setCaptures((current) => [
      ...current,
      {
        angle: currentAngle.id,
        image_data_url: imageDataUrl,
        face_count: detection.faceCount,
        detection_confidence: detection.detectionConfidence ?? undefined,
        captured_at: new Date().toISOString(),
        bounding_box: detection.boundingBox ?? undefined,
        previewUrl: imageDataUrl,
      },
    ]);
    toast.success(`${currentAngle.label} captured.`);
  }, [currentAngle, detection]);

  const submitRegistration = useCallback(async () => {
    if (captures.length !== REQUIRED_FACE_ANGLES.length) {
      toast.error("Capture all five angles before registering your face.");
      return;
    }
    await registerFace({
      captures: captures.map((capture) => ({
        angle: capture.angle,
        image_data_url: capture.image_data_url,
        face_count: capture.face_count,
        detection_confidence: capture.detection_confidence ?? undefined,
        captured_at: capture.captured_at ?? undefined,
        bounding_box: capture.bounding_box ?? undefined,
      })),
    });
  }, [captures, registerFace]);

  const resetRegistration = useCallback(() => {
    setCaptures([]);
    setCompleted(null);
  }, []);

  const progress = useMemo(
    () => Math.round((captures.length / REQUIRED_FACE_ANGLES.length) * 100),
    [captures.length],
  );

  return {
    user,
    videoRef,
    cameraState,
    cameraMessage,
    detection,
    captures,
    currentAngle,
    completed,
    progress,
    isSubmitting,
    startCamera,
    stopCamera,
    captureCurrentAngle,
    submitRegistration,
    resetRegistration,
    backToDashboardHref: STUDENT_DASHBOARD_ROUTES.overview,
  };
}
