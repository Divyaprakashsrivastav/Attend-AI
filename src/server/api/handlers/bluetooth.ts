import {
  getQueryParam,
  handleRequest,
  jsonResponse,
  readJsonBody,
  type AuthenticatedHandler,
} from "@/server/api/handle-request";
import * as bluetoothService from "@/server/bluetooth/bluetooth-service";
import { ValidationError } from "@/server/errors";

export const getTeacherStatus: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const sessionId = getQueryParam(request, "session_id");
    const status = await bluetoothService.getTeacherStatus(
      context.user,
      sessionId,
    );
    return jsonResponse(status);
  });

export const startBluetooth: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<{
      session_id: string;
      beacon_name?: string;
      rssi_threshold?: number;
      tx_power?: number;
      range_meters?: number;
    }>(request);
    const status = await bluetoothService.startSession(context.user, {
      sessionId: body.session_id,
      beaconName: body.beacon_name,
      rssiThreshold: body.rssi_threshold,
      txPower: body.tx_power,
      rangeMeters: body.range_meters,
    });
    return jsonResponse(status);
  });

export const stopBluetooth: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<{ session_id: string }>(request);
    const status = await bluetoothService.stopSession(
      context.user,
      body.session_id,
    );
    return jsonResponse(status);
  });

export const getStudentStatus: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const sessionId = getQueryParam(request, "session_id");
    if (!sessionId) {
      throw new ValidationError("session_id is required");
    }
    const status = await bluetoothService.getStudentStatus(
      context.user,
      sessionId,
    );
    return jsonResponse(status);
  });

export const getVerificationStatus: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const sessionId = getQueryParam(request, "session_id");
    if (!sessionId) {
      throw new ValidationError("session_id is required");
    }
    const status = await bluetoothService.getStudentStatus(
      context.user,
      sessionId,
    );
    return jsonResponse(status);
  });

export const reportDetection: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<{
      session_id: string;
      device_name?: string;
      device_identifier?: string;
      rssi: number;
      tx_power?: number;
      estimated_distance_meters?: number;
      detected_at?: string;
      payload?: Record<string, unknown>;
    }>(request);
    const status = await bluetoothService.reportDetection(context.user, {
      sessionId: body.session_id,
      deviceName: body.device_name,
      deviceIdentifier: body.device_identifier,
      rssi: body.rssi,
      txPower: body.tx_power,
      estimatedDistanceMeters: body.estimated_distance_meters,
      detectedAt: body.detected_at,
      payload: body.payload,
    });
    return jsonResponse(status);
  });

export const verifyBluetooth: AuthenticatedHandler = (request, context) =>
  handleRequest(async () => {
    const body = await readJsonBody<{
      session_id: string;
      device_name?: string;
      device_identifier?: string;
      rssi: number;
      tx_power?: number;
      estimated_distance_meters?: number;
      detected_at?: string;
      payload?: Record<string, unknown>;
    }>(request);
    const status = await bluetoothService.reportDetection(context.user, {
      sessionId: body.session_id,
      deviceName: body.device_name,
      deviceIdentifier: body.device_identifier,
      rssi: body.rssi,
      txPower: body.tx_power,
      estimatedDistanceMeters: body.estimated_distance_meters,
      detectedAt: body.detected_at,
      payload: body.payload,
    });
    return jsonResponse(status);
  });
