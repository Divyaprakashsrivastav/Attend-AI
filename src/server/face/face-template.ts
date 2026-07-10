import sharp from "sharp";

import { ValidationError } from "@/server/errors";

export const EMBEDDING_IMAGE_SIZE = 24;
export const DEFAULT_SIMILARITY_THRESHOLD = 0.82;
export const IMAGE_EMBEDDING_PROVIDER = "IMAGE_EMBEDDING_V2";

export interface FaceBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FaceRegistrationCapture {
  angle: string;
  imageDataUrl: string;
  faceCount: number;
  detectionConfidence: number | null;
  capturedAt: Date | null;
  boundingBox?: FaceBoundingBox | null;
}

function decodeImageDataUrl(imageDataUrl: string): Buffer {
  if (!imageDataUrl.startsWith("data:image/") || !imageDataUrl.includes(",")) {
    throw new ValidationError("Invalid face image data");
  }

  const encoded = imageDataUrl.split(",", 2)[1];
  if (!encoded) {
    throw new ValidationError("Invalid face image data");
  }

  try {
    return Buffer.from(encoded, "base64");
  } catch {
    throw new ValidationError("Unable to decode face image data");
  }
}

function normalizedBox(
  bounds: FaceBoundingBox | null | undefined,
  width: number,
  height: number,
): { left: number; top: number; right: number; bottom: number } {
  if (!bounds) {
    const insetX = Math.floor(width * 0.12);
    const insetY = Math.floor(height * 0.12);
    return {
      left: insetX,
      top: insetY,
      right: Math.max(width - insetX, insetX + 1),
      bottom: Math.max(height - insetY, insetY + 1),
    };
  }

  const x = Math.max(0, bounds.x);
  const y = Math.max(0, bounds.y);
  const boxWidth = Math.max(1, bounds.width);
  const boxHeight = Math.max(1, bounds.height);
  const padX = boxWidth * 0.22;
  const padY = boxHeight * 0.26;

  let left = Math.max(0, Math.round(x - padX));
  let top = Math.max(0, Math.round(y - padY));
  let right = Math.min(width, Math.round(x + boxWidth + padX));
  let bottom = Math.min(height, Math.round(y + boxHeight + padY));

  if (right <= left || bottom <= top) {
    const insetX = Math.floor(width * 0.12);
    const insetY = Math.floor(height * 0.12);
    left = insetX;
    top = insetY;
    right = Math.max(width - insetX, insetX + 1);
    bottom = Math.max(height - insetY, insetY + 1);
  }

  return { left, top, right, bottom };
}

function vectorNorm(values: Float32Array): number {
  let sum = 0;
  for (const value of values) {
    sum += value * value;
  }
  return Math.sqrt(sum);
}

function vectorToList(vector: Float32Array): number[] {
  return Array.from(vector, (value) => Number(value.toFixed(6)));
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export async function buildFaceEmbedding(
  imageDataUrl: string,
  boundingBox?: FaceBoundingBox | null,
): Promise<number[]> {
  const raw = decodeImageDataUrl(imageDataUrl);
  const metadata = await sharp(raw).rotate().metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (width <= 0 || height <= 0) {
    throw new ValidationError("Unable to decode face image data");
  }

  const { left, top, right, bottom } = normalizedBox(
    boundingBox,
    width,
    height,
  );
  const pixels = await sharp(raw)
    .rotate()
    .extract({
      left,
      top,
      width: right - left,
      height: bottom - top,
    })
    .greyscale()
    .normalize()
    .resize(EMBEDDING_IMAGE_SIZE, EMBEDDING_IMAGE_SIZE, {
      fit: "cover",
      position: "centre",
    })
    .raw()
    .toBuffer();

  const size = EMBEDDING_IMAGE_SIZE;
  const pixelArray = new Float32Array(size * size);
  for (let i = 0; i < pixelArray.length; i++) {
    pixelArray[i] = pixels[i]! / 255;
  }

  let flat = new Float32Array(pixelArray);
  const flatMean = mean(Array.from(flat));
  flat = new Float32Array(flat.map((value) => value - flatMean));
  const flatStd = vectorNorm(flat) / Math.sqrt(flat.length);
  if (flatStd > 1e-6) {
    flat = new Float32Array(flat.map((value) => value / flatStd));
  }

  const horizontal = new Float32Array(size);
  const vertical = new Float32Array(size);
  for (let row = 0; row < size; row++) {
    let rowSum = 0;
    for (let col = 0; col < size; col++) {
      rowSum += pixelArray[row * size + col]!;
    }
    horizontal[row] = rowSum / size;
  }
  for (let col = 0; col < size; col++) {
    let colSum = 0;
    for (let row = 0; row < size; row++) {
      colSum += pixelArray[row * size + col]!;
    }
    vertical[col] = colSum / size;
  }

  const histogram = new Float32Array(16);
  for (const value of pixelArray) {
    const bucket = Math.min(15, Math.floor(value * 16));
    histogram[bucket]! += 1;
  }
  const histogramTotal = pixelArray.length;
  for (let i = 0; i < histogram.length; i++) {
    histogram[i] = histogram[i]! / histogramTotal;
  }

  const features = new Float32Array(
    flat.length + horizontal.length + vertical.length + histogram.length,
  );
  features.set(flat, 0);
  features.set(horizontal, flat.length);
  features.set(vertical, flat.length + horizontal.length);
  features.set(histogram, flat.length + horizontal.length + vertical.length);

  const norm = vectorNorm(features);
  if (norm <= 1e-8) {
    throw new ValidationError("Unable to generate a valid face embedding");
  }

  const normalized = new Float32Array(features.length);
  for (let i = 0; i < features.length; i++) {
    normalized[i] = features[i]! / norm;
  }

  return vectorToList(normalized);
}

export function compareFaceTemplate(
  template: Record<string, unknown>,
  imageDataUrl: string,
  boundingBox?: FaceBoundingBox | null,
): Promise<{
  provider: string;
  similarity_score: number;
  similarity_threshold: number;
  matched: boolean;
  matched_reference: string;
}> {
  return buildFaceEmbedding(imageDataUrl, boundingBox).then((liveEmbedding) => {
    const live = new Float32Array(liveEmbedding);
    const threshold = Number(
      template.similarity_threshold ?? DEFAULT_SIMILARITY_THRESHOLD,
    );

    const referenceVectors: Array<[string, Float32Array]> = [];
    const captures = Array.isArray(template.captures) ? template.captures : [];
    for (const capture of captures) {
      if (!capture || typeof capture !== "object") continue;
      const embedding = (capture as { embedding?: unknown }).embedding;
      const angle = String((capture as { angle?: unknown }).angle ?? "unknown");
      if (Array.isArray(embedding) && embedding.length > 0) {
        referenceVectors.push([angle, new Float32Array(embedding as number[])]);
      }
    }

    const averageEmbedding = template.average_embedding;
    if (Array.isArray(averageEmbedding) && averageEmbedding.length > 0) {
      referenceVectors.push([
        "average",
        new Float32Array(averageEmbedding as number[]),
      ]);
    }

    if (referenceVectors.length === 0) {
      throw new ValidationError(
        "Stored face template is outdated. Please register your face again.",
      );
    }

    let bestSimilarity = -1;
    let bestAngle = "unknown";
    for (const [angle, reference] of referenceVectors) {
      const denominator = vectorNorm(reference) * vectorNorm(live);
      if (denominator <= 1e-8) continue;
      let dot = 0;
      for (let i = 0; i < reference.length; i++) {
        dot += reference[i]! * live[i]!;
      }
      const similarity = dot / denominator;
      if (similarity > bestSimilarity) {
        bestSimilarity = similarity;
        bestAngle = angle;
      }
    }

    if (bestSimilarity < 0) {
      throw new ValidationError(
        "Unable to compare the live face with the registered template.",
      );
    }

    return {
      provider: String(template.provider ?? "UNKNOWN"),
      similarity_score: Number(bestSimilarity.toFixed(4)),
      similarity_threshold: Number(threshold.toFixed(4)),
      matched: bestSimilarity >= threshold,
      matched_reference: bestAngle,
    };
  });
}

export async function generateFaceTemplate(
  captures: FaceRegistrationCapture[],
): Promise<Record<string, unknown>> {
  if (captures.length === 0) {
    throw new ValidationError("No face captures provided");
  }

  const templateCaptures: Array<Record<string, unknown>> = [];
  const referenceVectors: Float32Array[] = [];

  for (const capture of captures) {
    const embedding = await buildFaceEmbedding(
      capture.imageDataUrl,
      capture.boundingBox,
    );
    templateCaptures.push({
      angle: capture.angle,
      captured_at: (capture.capturedAt ?? new Date()).toISOString(),
      detection_confidence: capture.detectionConfidence,
      embedding,
      bounding_box: capture.boundingBox ?? null,
    });
    referenceVectors.push(new Float32Array(embedding));
  }

  const dimensions = referenceVectors[0]!.length;
  const meanVector = new Float32Array(dimensions);
  for (const vector of referenceVectors) {
    for (let i = 0; i < dimensions; i++) {
      meanVector[i]! += vector[i]!;
    }
  }
  for (let i = 0; i < dimensions; i++) {
    meanVector[i]! /= referenceVectors.length;
  }

  const meanNorm = vectorNorm(meanVector);
  if (meanNorm <= 1e-8) {
    throw new ValidationError("Unable to generate a valid face template");
  }

  const averageEmbedding = vectorToList(
    new Float32Array(meanVector.map((value) => value / meanNorm)),
  );

  return {
    provider: IMAGE_EMBEDDING_PROVIDER,
    capture_count: captures.length,
    angles: captures.map((capture) => capture.angle),
    captures: templateCaptures,
    average_embedding: averageEmbedding,
    similarity_threshold: DEFAULT_SIMILARITY_THRESHOLD,
    generated_at: new Date().toISOString(),
  };
}
