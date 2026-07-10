"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { notificationsApi } from "@/lib/api/notifications";
import { getNotificationsWsUrl } from "@/lib/api/config";
import { useAuthStore } from "@/stores/auth-store";
import type {
  NotificationItem,
  NotificationListResponse,
  SendNotificationValues,
} from "@/types/notifications";

export const NOTIFICATIONS_QUERY_KEY = ["notifications"] as const;

function setNotificationsCache(
  queryClient: ReturnType<typeof useQueryClient>,
  updater: (
    current: NotificationListResponse | undefined,
  ) => NotificationListResponse,
) {
  queryClient.setQueryData<NotificationListResponse>(
    NOTIFICATIONS_QUERY_KEY,
    (current) => updater(current),
  );
}

export function useNotifications() {
  return useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: notificationsApi.list,
    staleTime: 15_000,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      notificationIds,
      markAll = false,
    }: {
      notificationIds?: string[];
      markAll?: boolean;
    }) => notificationsApi.markRead(notificationIds ?? [], markAll),
    onSuccess: (response, variables) => {
      const ids = new Set(response.notificationIds);
      setNotificationsCache(queryClient, (current) => ({
        unreadCount: response.unreadCount,
        items: (current?.items ?? []).map((item) =>
          variables.markAll || ids.has(item.id)
            ? { ...item, isRead: true }
            : item,
        ),
      }));
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationsApi.remove(notificationId),
    onSuccess: (response) => {
      setNotificationsCache(queryClient, (current) => ({
        unreadCount: response.unreadCount,
        items: (current?.items ?? []).filter(
          (item) => item.id !== response.deletedId,
        ),
      }));
    },
  });
}

export function useSendNotification() {
  return useMutation({
    mutationFn: (values: SendNotificationValues) =>
      notificationsApi.send(values),
  });
}

export function useNotificationsRealtime() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isHydrated || !accessToken) return;

    let closedByCleanup = false;
    let socket: WebSocket | null = null;
    let retryTimer: number | null = null;

    const connect = () => {
      const wsUrl = getNotificationsWsUrl(accessToken);
      if (!wsUrl) return;
      socket = new WebSocket(wsUrl);

      socket.onmessage = (event) => {
        const payload = JSON.parse(event.data) as
          | {
              event: "notification.snapshot";
              unreadCount: number;
              items: NotificationItem[];
            }
          | {
              event: "notification.created";
              unreadCount: number;
              notification: NotificationItem;
            }
          | {
              event: "notification.read";
              unreadCount: number;
              notificationIds: string[];
            }
          | {
              event: "notification.deleted";
              unreadCount: number;
              deletedId: string;
            };

        if (payload.event === "notification.snapshot") {
          queryClient.setQueryData<NotificationListResponse>(
            NOTIFICATIONS_QUERY_KEY,
            {
              unreadCount: payload.unreadCount,
              items: payload.items,
            },
          );
          return;
        }

        if (payload.event === "notification.created") {
          setNotificationsCache(queryClient, (current) => {
            const items = current?.items ?? [];
            const filtered = items.filter(
              (item) => item.id !== payload.notification.id,
            );
            return {
              unreadCount: payload.unreadCount,
              items: [payload.notification, ...filtered],
            };
          });
          toast(payload.notification.title, {
            description: payload.notification.message,
          });
          return;
        }

        if (payload.event === "notification.read") {
          const readIds = new Set(payload.notificationIds);
          setNotificationsCache(queryClient, (current) => ({
            unreadCount: payload.unreadCount,
            items: (current?.items ?? []).map((item) =>
              readIds.has(item.id) ? { ...item, isRead: true } : item,
            ),
          }));
          return;
        }

        setNotificationsCache(queryClient, (current) => ({
          unreadCount: payload.unreadCount,
          items: (current?.items ?? []).filter(
            (item) => item.id !== payload.deletedId,
          ),
        }));
      };

      socket.onclose = () => {
        if (closedByCleanup) return;
        retryTimer = window.setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (retryTimer) {
        window.clearTimeout(retryTimer);
      }
      socket?.close();
    };
  }, [accessToken, isHydrated, queryClient]);
}
