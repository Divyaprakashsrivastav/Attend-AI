"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { EMPTY_SETTINGS } from "@/constants/settings";
import { useUserProfile } from "@/hooks/use-user-profile";
import type {
  AiSettings,
  BluetoothSettings,
  InstitutionProfile,
  NotificationSettings,
  SecuritySettings,
  SettingsSectionId,
  TeacherProfile,
} from "@/types/settings";

const LOADING_DELAY_MS = 300;

const SETTINGS_STORAGE_KEY = "attendai-teacher-settings";

function loadStoredSettings() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<typeof EMPTY_SETTINGS>) : null;
  } catch {
    return null;
  }
}

export function useSettings() {
  const { profile } = useUserProfile();
  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>("institution");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const [institution, setInstitution] = useState(EMPTY_SETTINGS.institution);
  const [teacher, setTeacher] = useState(EMPTY_SETTINGS.teacher);
  const [bluetooth, setBluetooth] = useState(EMPTY_SETTINGS.bluetooth);
  const [ai, setAi] = useState(EMPTY_SETTINGS.ai);
  const [notifications, setNotifications] = useState(
    EMPTY_SETTINGS.notifications,
  );
  const [security, setSecurity] = useState(EMPTY_SETTINGS.security);
  const [devices, setDevices] = useState(EMPTY_SETTINGS.devices);

  useEffect(() => {
    const stored = loadStoredSettings();
    if (stored?.bluetooth) setBluetooth(stored.bluetooth);
    if (stored?.ai) setAi(stored.ai);
    if (stored?.notifications) setNotifications(stored.notifications);
    if (stored?.security) setSecurity(stored.security);
    if (stored?.devices) setDevices(stored.devices);
  }, []);

  useEffect(() => {
    if (!profile) return;
    setInstitution((prev) => ({
      ...prev,
      name: profile.institutionName || prev.name,
      contactEmail: profile.email || prev.contactEmail,
    }));
    setTeacher((prev) => ({
      ...prev,
      name: profile.fullName,
      email: profile.email,
      employeeId: profile.employeeId ?? prev.employeeId,
      department: profile.department ?? prev.department,
      title: profile.title ?? prev.title,
    }));
    setIsLoading(false);
  }, [profile]);

  useEffect(() => {
    if (!profile) {
      const timer = setTimeout(() => setIsLoading(false), LOADING_DELAY_MS);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [profile]);

  const markChanged = useCallback(() => setHasChanges(true), []);

  const updateInstitution = useCallback(
    (patch: Partial<InstitutionProfile>) => {
      setInstitution((prev) => ({ ...prev, ...patch }));
      markChanged();
    },
    [markChanged],
  );

  const updateTeacher = useCallback(
    (patch: Partial<TeacherProfile>) => {
      setTeacher((prev) => ({ ...prev, ...patch }));
      markChanged();
    },
    [markChanged],
  );

  const updateBluetooth = useCallback(
    (patch: Partial<BluetoothSettings>) => {
      setBluetooth((prev) => ({ ...prev, ...patch }));
      markChanged();
    },
    [markChanged],
  );

  const updateAi = useCallback(
    (patch: Partial<AiSettings>) => {
      setAi((prev) => ({ ...prev, ...patch }));
      markChanged();
    },
    [markChanged],
  );

  const updateNotifications = useCallback(
    (patch: Partial<NotificationSettings>) => {
      setNotifications((prev) => ({ ...prev, ...patch }));
      markChanged();
    },
    [markChanged],
  );

  const updateSecurity = useCallback(
    (patch: Partial<SecuritySettings>) => {
      setSecurity((prev) => ({ ...prev, ...patch }));
      markChanged();
    },
    [markChanged],
  );

  const revokeDevice = useCallback(
    (id: string) => {
      setDevices((prev) => prev.filter((d) => d.id !== id));
      markChanged();
      toast.success("Device removed from trusted list");
    },
    [markChanged],
  );

  const toggleDeviceTrust = useCallback(
    (id: string) => {
      setDevices((prev) =>
        prev.map((d) => (d.id === id ? { ...d, trusted: !d.trusted } : d)),
      );
      markChanged();
    },
    [markChanged],
  );

  const saveSettings = useCallback(async () => {
    setIsSaving(true);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          SETTINGS_STORAGE_KEY,
          JSON.stringify({ bluetooth, ai, notifications, security, devices }),
        );
      }
      setHasChanges(false);
      toast.success("Preferences saved");
    } finally {
      setIsSaving(false);
    }
  }, [ai, bluetooth, devices, notifications, security]);

  const resetSection = useCallback(
    (section: SettingsSectionId) => {
      switch (section) {
        case "institution":
          setInstitution(EMPTY_SETTINGS.institution);
          break;
        case "teacher":
          setTeacher(EMPTY_SETTINGS.teacher);
          break;
        case "bluetooth":
          setBluetooth(EMPTY_SETTINGS.bluetooth);
          break;
        case "ai":
          setAi(EMPTY_SETTINGS.ai);
          break;
        case "notifications":
          setNotifications(EMPTY_SETTINGS.notifications);
          break;
        case "security":
          setSecurity(EMPTY_SETTINGS.security);
          break;
        case "devices":
          setDevices(EMPTY_SETTINGS.devices);
          break;
        default:
          break;
      }
      markChanged();
      toast.message("Section reset to defaults");
    },
    [markChanged],
  );

  return {
    activeSection,
    setActiveSection,
    isLoading,
    isSaving,
    hasChanges,
    institution,
    teacher,
    bluetooth,
    ai,
    notifications,
    security,
    devices,
    updateInstitution,
    updateTeacher,
    updateBluetooth,
    updateAi,
    updateNotifications,
    updateSecurity,
    revokeDevice,
    toggleDeviceTrust,
    saveSettings,
    resetSection,
  };
}

export type UseSettingsReturn = ReturnType<typeof useSettings>;
