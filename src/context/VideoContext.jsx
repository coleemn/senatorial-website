import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { sortVideos } from '../utils/videoHelpers';

const VideoContext = createContext(null);

/**
 * Video & Admin Session Context.
 * - Public visitors read videos safely from GET /api/videos without logging in.
 * - NO localStorage admin fallback exists: all administrative mutations require
 *   a verified server-side HttpOnly session cookie with appropriate RBAC role.
 */
export function VideoProvider({ children }) {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverOnline, setServerOnline] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminUser, setAdminUser] = useState(null);

  const checkHealthAndLoad = useCallback(async () => {
    setLoading(true);
    try {
      const healthRes = await fetch('/api/health', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const contentType = (healthRes.headers.get('content-type') || '').toLowerCase();
      if (!healthRes.ok || !contentType.includes('application/json')) {
        throw new Error('API server unavailable');
      }

      const health = await healthRes.json();
      setServerOnline(true);
      setAuthConfigured(Boolean(health.authConfigured));

      const [videosRes, meRes] = await Promise.all([
        fetch('/api/videos', { cache: 'no-store', credentials: 'same-origin' }),
        fetch('/api/admin/me', { cache: 'no-store', credentials: 'same-origin' }),
      ]);

      if (videosRes.ok) {
        const data = await videosRes.json();
        setVideos(sortVideos(Array.isArray(data.videos) ? data.videos : []));
      }

      if (meRes.ok) {
        const me = await meRes.json();
        setAdminUser(me.authenticated && me.user ? me.user : null);
      } else {
        setAdminUser(null);
      }
    } catch {
      // Server offline: public site stays accessible read-only with no admin access.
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

  const loginAdmin = useCallback(async (email, password) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Sign-in failed.');
    }
    setAdminUser(data.user || null);
    setAuthConfigured(true);
    setServerOnline(true);
    setAuthChecked(true);
    return data.user;
  }, []);

  const logoutAdmin = useCallback(async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } finally {
      setAdminUser(null);
    }
  }, []);

  const handleUnauthorized = useCallback((res) => {
    if (res.status === 401) {
      setAdminUser(null);
    }
  }, []);

  const addVideo = useCallback(
    async (payload) => {
      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      handleUnauthorized(res);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not add video.');
      }
      setVideos((prev) => sortVideos([...prev, data.video]));
      return data.video;
    },
    [handleUnauthorized]
  );

  const updateVideo = useCallback(
    async (id, payload) => {
      const res = await fetch(`/api/videos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      handleUnauthorized(res);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not update video.');
      }
      setVideos((prev) => sortVideos(prev.map((v) => (v.id === id ? data.video : v))));
      return data.video;
    },
    [handleUnauthorized]
  );

  const deleteVideo = useCallback(
    async (id) => {
      const res = await fetch(`/api/videos/${id}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      handleUnauthorized(res);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not delete video.');
      }
      setVideos((prev) => prev.filter((v) => v.id !== id));
      return true;
    },
    [handleUnauthorized]
  );

  const uploadMediaFile = useCallback(
    async (file, kind = 'video') => {
      const endpoint = kind === 'thumbnail' ? '/api/videos/upload-thumbnail' : '/api/videos/upload';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': file.type || (kind === 'thumbnail' ? 'image/jpeg' : 'video/mp4'),
          'X-File-Name': encodeURIComponent(file.name),
        },
        credentials: 'same-origin',
        body: file,
      });
      handleUnauthorized(res);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed.');
      }
      return data.url;
    },
    [handleUnauthorized]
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
