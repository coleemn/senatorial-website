import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  convexApi,
  getConvexClient,
  isAuthErrorMessage,
  isConvexConfigured,
  readStoredSessionToken,
  writeStoredSessionToken,
} from '../lib/convexClient';
import { sortVideos } from '../utils/videoHelpers';

const VideoContext = createContext(null);

/**
 * Video & Admin Session Context backed by Convex DB.
 * - Public visitors read videos safely via Convex query `videos:list` without logging in.
 * - All administrative mutations verify a server-side SHA-256-hashed session token
 *   stored in Convex's `sessions` table with strict RBAC (`super_admin` / `editor`).
 * - SSR-safe: skips network calls during Vite `renderToString` prerendering.
 */
export function VideoProvider({ children }) {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverOnline, setServerOnline] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminUser, setAdminUser] = useState(null);

  const checkHealthAndLoad = useCallback(async () => {
    const client = getConvexClient();
    if (!client || !isConvexConfigured) {
      setServerOnline(false);
      setAuthConfigured(false);
      setAdminUser(null);
      setVideos([]);
      setAuthChecked(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const sessionToken = readStoredSessionToken() || undefined;
      const [videosRes, meRes] = await Promise.all([
        client.query(convexApi.videos.list, {}),
        client.query(convexApi.auth.me, { sessionToken }),
      ]);

      setServerOnline(true);
      setVideos(sortVideos(Array.isArray(videosRes?.videos) ? videosRes.videos : []));
      setAuthConfigured(Boolean(meRes?.authConfigured));

      if (meRes?.authenticated && meRes?.user) {
        setAdminUser(meRes.user);
      } else {
        if (sessionToken) writeStoredSessionToken(null);
        setAdminUser(null);
      }
    } catch {
      setServerOnline(false);
      setAuthConfigured(false);
      setAdminUser(null);
      setVideos([]);
    } finally {
      setAuthChecked(true);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealthAndLoad();
  }, [checkHealthAndLoad]);

  const handleAuthFailure = useCallback((err) => {
    if (isAuthErrorMessage(err?.message)) {
      writeStoredSessionToken(null);
      setAdminUser(null);
    }
  }, []);

  const loginAdmin = useCallback(async (email, password) => {
    const client = getConvexClient();
    if (!client) {
      throw new Error('Convex backend URL (VITE_CONVEX_URL) is not configured.');
    }
    const res = await client.action(convexApi.authActions.login, { email, password });
    if (!res?.sessionToken || !res?.user) {
      throw new Error('Sign-in failed.');
    }
    writeStoredSessionToken(res.sessionToken);
    setAdminUser(res.user);
    setAuthConfigured(true);
    setServerOnline(true);
    setAuthChecked(true);
    return res.user;
  }, []);

  const logoutAdmin = useCallback(async () => {
    const client = getConvexClient();
    const sessionToken = readStoredSessionToken() || undefined;
    try {
      if (client && sessionToken) {
        await client.mutation(convexApi.auth.logout, { sessionToken });
      }
    } catch {
      // Clear local session regardless of network hiccup
    } finally {
      writeStoredSessionToken(null);
      setAdminUser(null);
    }
  }, []);

  const addVideo = useCallback(
    async (payload) => {
      const client = getConvexClient();
      if (!client) throw new Error('Convex backend is not configured.');
      const sessionToken = readStoredSessionToken() || undefined;
      try {
        const res = await client.mutation(convexApi.videos.create, {
          sessionToken,
          title: payload.title,
          description: payload.description || '',
          section: payload.section,
          sourceType: payload.sourceType,
          videoUrl: payload.videoStorageId ? undefined : payload.videoUrl || undefined,
          thumbnailUrl: payload.thumbnailStorageId
            ? undefined
            : payload.thumbnailUrl || undefined,
          videoStorageId: payload.videoStorageId || undefined,
          thumbnailStorageId: payload.thumbnailStorageId || undefined,
          featured: Boolean(payload.featured),
          sortOrder: Number(payload.sortOrder) || 0,
        });
        setVideos((prev) => sortVideos([...prev, res.video]));
        return res.video;
      } catch (err) {
        handleAuthFailure(err);
        throw new Error(err?.message || 'Could not add video.');
      }
    },
    [handleAuthFailure]
  );

  const updateVideo = useCallback(
    async (id, payload) => {
      const client = getConvexClient();
      if (!client) throw new Error('Convex backend is not configured.');
      const sessionToken = readStoredSessionToken() || undefined;
      try {
        const res = await client.mutation(convexApi.videos.update, {
          sessionToken,
          id,
          title: payload.title,
          description: payload.description || '',
          section: payload.section,
          sourceType: payload.sourceType,
          videoUrl: payload.videoStorageId ? undefined : payload.videoUrl || undefined,
          thumbnailUrl: payload.thumbnailStorageId
            ? undefined
            : payload.thumbnailUrl || undefined,
          videoStorageId: payload.videoStorageId || undefined,
          thumbnailStorageId: payload.thumbnailStorageId || undefined,
          featured: Boolean(payload.featured),
          sortOrder: Number(payload.sortOrder) || 0,
        });
        setVideos((prev) => sortVideos(prev.map((v) => (v.id === id ? res.video : v))));
        return res.video;
      } catch (err) {
        handleAuthFailure(err);
        throw new Error(err?.message || 'Could not update video.');
      }
    },
    [handleAuthFailure]
  );

  const deleteVideo = useCallback(
    async (id) => {
      const client = getConvexClient();
      if (!client) throw new Error('Convex backend is not configured.');
      const sessionToken = readStoredSessionToken() || undefined;
      try {
        await client.mutation(convexApi.videos.remove, { sessionToken, id });
        setVideos((prev) => prev.filter((v) => v.id !== id));
        return true;
      } catch (err) {
        handleAuthFailure(err);
        throw new Error(err?.message || 'Could not delete video.');
      }
    },
    [handleAuthFailure]
  );

  const uploadMediaFile = useCallback(
    async (file, kind = 'video') => {
      const client = getConvexClient();
      if (!client) throw new Error('Convex backend is not configured.');
      const sessionToken = readStoredSessionToken() || undefined;
      const maxBytes = kind === 'thumbnail' ? 5 * 1024 * 1024 : 50 * 1024 * 1024;
      if (file.size > maxBytes) {
        throw new Error(
          `File exceeds maximum allowed size (${Math.round(maxBytes / 1024 / 1024)} MB).`
        );
      }

      try {
        const { uploadUrl } = await client.mutation(convexApi.videos.generateUploadUrl, {
          sessionToken,
        });
        const uploadRes = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            'Content-Type': file.type || (kind === 'thumbnail' ? 'image/jpeg' : 'video/mp4'),
          },
          body: file,
        });
        if (!uploadRes.ok) {
          throw new Error('File upload failed.');
        }
        const { storageId } = await uploadRes.json();
        return {
          storageId,
          previewUrl: URL.createObjectURL(file),
        };
      } catch (err) {
        handleAuthFailure(err);
        throw new Error(err?.message || 'Upload failed.');
      }
    },
    [handleAuthFailure]
  );

  const getVideosBySection = useCallback(
    (sectionId) => videos.filter((v) => v.section === sectionId),
    [videos]
  );

  const value = useMemo(
    () => ({
      videos,
      loading,
      serverOnline,
      convexConfigured: isConvexConfigured,
      authConfigured,
      authChecked,
      adminUser,
      adminAuthenticated: Boolean(adminUser),
      isSuperAdmin: adminUser?.role === 'super_admin',
      refreshVideos: checkHealthAndLoad,
      loginAdmin,
      logoutAdmin,
      addVideo,
      updateVideo,
      deleteVideo,
      uploadMediaFile,
      getVideosBySection,
    }),
    [
      videos,
      loading,
      serverOnline,
      authConfigured,
      authChecked,
      adminUser,
      checkHealthAndLoad,
      loginAdmin,
      logoutAdmin,
      addVideo,
      updateVideo,
      deleteVideo,
      uploadMediaFile,
      getVideosBySection,
    ]
  );

  return <VideoContext.Provider value={value}>{children}</VideoContext.Provider>;
}

export function useVideos() {
  const ctx = useContext(VideoContext);
  if (!ctx) {
    throw new Error('useVideos must be used within a VideoProvider');
  }
  return ctx;
}
