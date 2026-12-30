import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Edit3,
  Eye,
  Film,
  Info,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Star,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  Youtube,
} from 'lucide-react';
import { useVideos } from '../context/VideoContext';
import {
  convexApi,
  getConvexClient,
  readStoredSessionToken,
} from '../lib/convexClient';
import {
  extractYouTubeId,
  getSectionLabel,
  getYouTubeThumbnail,
  VIDEO_SECTIONS,
} from '../utils/videoHelpers';
import { candidate } from '../data/campaignData';
import { VOLUNTEER_STATUSES } from '../data/volunteerOptions';

const EMPTY_FORM = {
  title: '',
  description: '',
  section: 'videos',
  sourceType: 'youtube',
  videoUrl: '',
  thumbnailUrl: '',
  videoStorageId: null,
  thumbnailStorageId: null,
  featured: false,
  sortOrder: 0,
};

function formatRoleLabel(role) {
  return role === 'super_admin' ? 'Super Admin' : 'Editor';
}

export default function AdminDashboard({ onClose, onLoggedOut }) {
  const {
    videos,
    adminUser,
    isSuperAdmin,
    refreshVideos,
    logoutAdmin,
    addVideo,
    updateVideo,
    deleteVideo,
    uploadMediaFile,
  } = useVideos();

  const [activeTab, setActiveTab] = useState('videos');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [filterSection, setFilterSection] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [contribData, setContribData] = useState({
    loading: false,
    mpesa: null,
    transactions: [],
    error: '',
  });

  const [usersData, setUsersData] = useState({
    loading: false,
    users: [],
    error: '',
  });

  const [volunteersData, setVolunteersData] = useState({
    loading: false,
    volunteers: [],
    error: '',
    statusFilter: 'all',
    selected: null,
    updatingId: null,
  });

  const loadContributions = useCallback(async () => {
    if (!isSuperAdmin) return;
    const client = getConvexClient();
    if (!client) return;
    setContribData((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const sessionToken = readStoredSessionToken() || undefined;
      const [mpesa, txRes] = await Promise.all([
        client.action(convexApi.mpesaActions.getConfig, {}),
        client.query(convexApi.mpesa.listTransactions, { sessionToken }),
      ]);
      setContribData({
        loading: false,
        mpesa,
        transactions: Array.isArray(txRes?.transactions) ? txRes.transactions : [],
        error: '',
      });
    } catch (err) {
      setContribData({
        loading: false,
        mpesa: null,
        transactions: [],
        error: err.message || 'Could not load contributions.',
      });
    }
  }, [isSuperAdmin]);

  const loadUsers = useCallback(async () => {
    if (!isSuperAdmin) return;
    const client = getConvexClient();
    if (!client) return;
    setUsersData((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const sessionToken = readStoredSessionToken() || undefined;
      const data = await client.query(convexApi.auth.listAdmins, { sessionToken });
      setUsersData({
        loading: false,
        users: Array.isArray(data?.users) ? data.users : [],
        error: '',
      });
    } catch (err) {
      setUsersData({
        loading: false,
        users: [],
        error: err.message || 'Could not load administrators.',
      });
    }
  }, [isSuperAdmin]);

  const loadVolunteers = useCallback(async () => {
    if (!isSuperAdmin) return;
    const client = getConvexClient();
    if (!client) return;
    setVolunteersData((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const sessionToken = readStoredSessionToken() || undefined;
      const data = await client.query(convexApi.volunteers.list, { sessionToken });
      const list = Array.isArray(data?.volunteers) ? data.volunteers : [];
      setVolunteersData((prev) => ({
        ...prev,
        loading: false,
        volunteers: list,
        error: '',
        selected: prev.selected
          ? list.find((item) => item.id === prev.selected.id) || null
          : null,
      }));
    } catch (err) {
      setVolunteersData((prev) => ({
        ...prev,
        loading: false,
        volunteers: [],
        error: err.message || 'Could not load volunteer applications.',
      }));
    }
  }, [isSuperAdmin]);

  const handleVolunteerStatusChange = async (volunteerId, nextStatus) => {
    const client = getConvexClient();
    if (!client) return;
    setVolunteersData((prev) => ({ ...prev, updatingId: volunteerId, error: '' }));
    try {
      const sessionToken = readStoredSessionToken() || undefined;
      const res = await client.mutation(convexApi.volunteers.updateStatus, {
        sessionToken,
        id: volunteerId,
        status: nextStatus,
      });
      setVolunteersData((prev) => {
        const updatedList = prev.volunteers.map((item) =>
          item.id === volunteerId
            ? { ...item, status: res.status, updatedAt: res.updatedAt }
            : item
        );
        return {
          ...prev,
          volunteers: updatedList,
          updatingId: null,
          selected:
            prev.selected && prev.selected.id === volunteerId
              ? { ...prev.selected, status: res.status, updatedAt: res.updatedAt }
              : prev.selected,
        };
      });
    } catch (err) {
      setVolunteersData((prev) => ({
        ...prev,
        updatingId: null,
        error: err.message || 'Could not update application status.',
      }));
    }
  };

  useEffect(() => {
    if (activeTab === 'contributions' && isSuperAdmin) loadContributions();
    if (activeTab === 'admins' && isSuperAdmin) loadUsers();
    if (activeTab === 'volunteers' && isSuperAdmin) loadVolunteers();
  }, [activeTab, isSuperAdmin, loadContributions, loadUsers, loadVolunteers]);

  const handleToggleUserStatus = async (targetUser) => {
    const client = getConvexClient();
    if (!client) return;
    setUsersData((prev) => ({ ...prev, error: '' }));
    try {
      const sessionToken = readStoredSessionToken() || undefined;
      await client.mutation(convexApi.auth.setAdminActive, {
        sessionToken,
        targetId: targetUser.id,
        active: !targetUser.active,
      });
      loadUsers();
    } catch (err) {
      setUsersData((prev) => ({ ...prev, error: err.message }));
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    if (onLoggedOut) onLoggedOut();
  };

  const previewYouTubeId = useMemo(
    () => (form.sourceType === 'youtube' ? extractYouTubeId(form.videoUrl) : null),
    [form.sourceType, form.videoUrl]
  );

  const previewThumb =
    form.thumbnailUrl.trim() || (previewYouTubeId ? getYouTubeThumbnail(previewYouTubeId) : '');

  const filteredVideos = useMemo(() => {
    if (filterSection === 'all') return videos;
    return videos.filter((v) => v.section === filterSection);
  }, [videos, filterSection]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEditStart = (video) => {
    setEditingId(video.id);
    setForm({
      title: video.title || '',
      description: video.description || '',
      section: video.section || 'videos',
      sourceType: video.sourceType || 'youtube',
      videoUrl: video.videoUrl || '',
      thumbnailUrl: video.thumbnailUrl || '',
      videoStorageId: video.videoStorageId || null,
      thumbnailStorageId: video.thumbnailStorageId || null,
      featured: Boolean(video.featured),
      sortOrder: Number(video.sortOrder) || 0,
    });
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVideoFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingVideo(true);
    try {
      const { storageId, previewUrl } = await uploadMediaFile(file, 'video');
      setForm((prev) => ({
        ...prev,
        sourceType: 'upload',
        videoStorageId: storageId,
        videoUrl: previewUrl,
      }));
      setFeedback({ type: 'success', message: `Video uploaded: ${file.name}` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Video upload failed.' });
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingThumb(true);
    try {
      const { storageId, previewUrl } = await uploadMediaFile(file, 'thumbnail');
      setForm((prev) => ({
        ...prev,
        thumbnailStorageId: storageId,
        thumbnailUrl: previewUrl,
      }));
      setFeedback({ type: 'success', message: `Thumbnail uploaded: ${file.name}` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Thumbnail upload failed.' });
    } finally {
      setUploadingThumb(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!form.title.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a video title.' });
      return;
    }

    if (form.sourceType === 'youtube' && !extractYouTubeId(form.videoUrl)) {
      setFeedback({
        type: 'error',
        message:
          'Please enter a valid YouTube link (e.g., https://www.youtube.com/watch?v=... or https://youtu.be/...).',
      });
      return;
    }

    if (form.sourceType === 'upload' && !form.videoStorageId && !form.videoUrl.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please upload a video file first or switch to YouTube Link.',
      });
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateVideo(editingId, form);
        setFeedback({
          type: 'success',
          message: `Updated "${form.title.trim()}" — changes are live in ${getSectionLabel(form.section, true)}.`,
        });
      } else {
        await addVideo(form);
        setFeedback({
          type: 'success',
          message: `Added "${form.title.trim()}" — it now appears automatically in ${getSectionLabel(form.section, true)}.`,
        });
      }
      resetForm();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not save video.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (video) => {
    setFeedback(null);
    try {
      await deleteVideo(video.id);
      if (editingId === video.id) resetForm();
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: `Removed "${video.title}".` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not delete video.' });
    }
  };

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="container admin-topbar__inner">
          <div className="admin-topbar__brand">
            <span className="personal-brand__monogram" aria-hidden="true">
              <img
                src={candidate.iconPath}
                alt=""
                width={42}
                height={42}
                className="personal-brand__avatar"
              />
            </span>
            <div>
              <h1 className="admin-topbar__title">Campaign Content Admin</h1>
              <p className="admin-topbar__sub">
                {adminUser?.email} &bull; {formatRoleLabel(adminUser?.role)}
              </p>
            </div>
          </div>

          <div className="admin-topbar__actions">
            <span className="storage-pill storage-pill--server">
              <Database size={14} aria-hidden="true" />
              <span>Authenticated</span>
            </span>

            <button
              type="button"
              className="link-btn"
              onClick={refreshVideos}
              title="Refresh data"
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span className="sr-only">Refresh</span>
            </button>

            <button type="button" className="link-btn" onClick={handleLogout}>
              <LogOut size={15} aria-hidden="true" />
              <span>Sign out</span>
            </button>

            <button type="button" className="btn btn--forest admin-back-btn" onClick={onClose}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>View Website</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        <div className="admin-tabs" role="tablist" aria-label="Admin sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'videos'}
            className={`admin-tab ${activeTab === 'videos' ? 'admin-tab--active' : ''}`}
            onClick={() => setActiveTab('videos')}
          >
            <Film size={16} aria-hidden="true" />
            <span>Videos ({videos.length})</span>
          </button>

          {isSuperAdmin && (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'volunteers'}
                className={`admin-tab ${activeTab === 'volunteers' ? 'admin-tab--active' : ''}`}
                onClick={() => setActiveTab('volunteers')}
              >
                <UserCheck size={16} aria-hidden="true" />
                <span>Volunteers</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'contributions'}
                className={`admin-tab ${activeTab === 'contributions' ? 'admin-tab--active' : ''}`}
                onClick={() => setActiveTab('contributions')}
              >
                <Smartphone size={16} aria-hidden="true" />
                <span>M-Pesa Contributions</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'admins'}
                className={`admin-tab ${activeTab === 'admins' ? 'admin-tab--active' : ''}`}
                onClick={() => setActiveTab('admins')}
              >
                <Users size={16} aria-hidden="true" />
                <span>Administrators</span>
              </button>
            </>
          )}
        </div>

        {activeTab === 'videos' && (
          <div className="admin-grid">
            {/* Add / Edit Video Form */}
            <section className="admin-card" aria-labelledby="admin-form-heading">
              <div className="admin-card__head">
                <h2 id="admin-form-heading">{editingId ? 'Edit Video' : 'Add New Video'}</h2>
                {editingId && (
                  <button type="button" className="link-btn" onClick={resetForm}>
                    Cancel Edit
                  </button>
                )}
              </div>

              {feedback && (
                <div
                  className={`tx-banner ${
                    feedback.type === 'success' ? 'tx-banner--success' : 'tx-banner--error'
                  }`}
                  role={feedback.type === 'success' ? 'status' : 'alert'}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 size={18} aria-hidden="true" />
                  ) : (
                    <AlertCircle size={18} aria-hidden="true" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="admin-form">
                <div className="form-group">
                  <label htmlFor="video-title" className="form-label">
                    Video Title <span className="req">*</span>
                  </label>
                  <input
                    id="video-title"
                    type="text"
                    maxLength={160}
                    className="form-input"
                    placeholder="e.g. Pillar I Explainer: Protecting Farmer Earnings"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="video-section" className="form-label">
                    Display Section <span className="req">*</span>
                  </label>
                  <select
                    id="video-section"
                    className="form-input"
                    value={form.section}
                    onChange={(e) => setForm((p) => ({ ...p, section: e.target.value }))}
                  >
                    {VIDEO_SECTIONS.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Video Source</label>
                  <div className="source-toggle" role="group" aria-label="Video source type">
                    <button
                      type="button"
                      className={`source-toggle__btn ${
                        form.sourceType === 'youtube' ? 'source-toggle__btn--active' : ''
                      }`}
                      onClick={() =>
                        setForm((p) => ({ ...p, sourceType: 'youtube', videoUrl: '' }))
                      }
                    >
                      <Youtube size={16} aria-hidden="true" />
                      <span>YouTube Link</span>
                    </button>
                    <button
                      type="button"
                      className={`source-toggle__btn ${
                        form.sourceType === 'upload' ? 'source-toggle__btn--active' : ''
                      }`}
                      onClick={() =>
                        setForm((p) => ({ ...p, sourceType: 'upload', videoUrl: '' }))
                      }
                    >
                      <Upload size={16} aria-hidden="true" />
                      <span>Upload File</span>
                    </button>
                  </div>
                </div>

                {form.sourceType === 'youtube' ? (
                  <div className="form-group">
                    <label htmlFor="video-url" className="form-label">
                      YouTube URL or Video ID <span className="req">*</span>
                    </label>
                    <input
                      id="video-url"
                      type="text"
                      className="form-input"
                      placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                      value={form.videoUrl}
                      onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))}
                      required
                    />
                    {form.videoUrl && !previewYouTubeId && (
                      <span className="field-hint field-hint--error">
                        Enter a valid YouTube link (watch, share, shorts, or embed URL).
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="form-group">
                    <label htmlFor="video-file" className="form-label">
                      Upload Video File (MP4, WebM, OGG, MOV — max 50 MB)
                    </label>
                    <input
                      id="video-file"
                      type="file"
                      accept="video/mp4,video/webm,video/ogg,video/quicktime"
                      className="form-input form-input--file"
                      onChange={handleVideoFileUpload}
                      disabled={uploadingVideo}
                    />
                    {uploadingVideo && (
                      <span className="field-hint">Uploading video to server…</span>
                    )}
                    {form.videoUrl && (
                      <span className="field-hint field-hint--success">
                        Uploaded: <code>{form.videoUrl}</code>
                      </span>
                    )}
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="video-description" className="form-label">
                    Description
                  </label>
                  <textarea
                    id="video-description"
                    rows={3}
                    maxLength={1000}
                    className="form-input"
                    placeholder="Brief summary of what visitors will learn in this video…"
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="video-thumb" className="form-label">
                    Custom Thumbnail URL{' '}
                    <span className="optional">(optional — auto for YouTube)</span>
                  </label>
                  <input
                    id="video-thumb"
                    type="text"
                    className="form-input"
                    placeholder="https://... or upload below"
                    value={form.thumbnailUrl}
                    onChange={(e) => setForm((p) => ({ ...p, thumbnailUrl: e.target.value }))}
                  />
                  <label className="upload-inline-btn">
                    <Upload size={14} aria-hidden="true" />
                    <span>{uploadingThumb ? 'Uploading image…' : 'Upload Thumbnail Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleThumbnailUpload}
                      disabled={uploadingThumb}
                      hidden
                    />
                  </label>
                </div>

                {previewThumb && (
                  <div className="admin-thumb-preview">
                    <img src={previewThumb} alt="Video thumbnail preview" />
                    <span>Thumbnail Preview</span>
                  </div>
                )}

                <div className="form-row-two form-row-two--align">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                    />
                    <span>Mark as Featured</span>
                  </label>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="video-order" className="form-label">
                      Display Order
                    </label>
                    <input
                      id="video-order"
                      type="number"
                      min={0}
                      max={9999}
                      className="form-input"
                      value={form.sortOrder}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, sortOrder: Number(e.target.value) || 0 }))
                      }
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn--forest admin-submit-btn"
                  disabled={saving || uploadingVideo || uploadingThumb}
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="spin" aria-hidden="true" />
                      <span>Saving…</span>
                    </>
                  ) : editingId ? (
                    <>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>Update Video</span>
                    </>
                  ) : (
                    <>
                      <Plus size={16} aria-hidden="true" />
                      <span>Add Video to Website</span>
                    </>
                  )}
                </button>
              </form>
            </section>

            {/* Existing Videos List */}
            <section className="admin-card" aria-labelledby="admin-list-heading">
              <div className="admin-card__head">
                <h2 id="admin-list-heading">Published Videos ({filteredVideos.length})</h2>
                <select
                  aria-label="Filter published videos by section"
                  className="form-input admin-filter-select"
                  value={filterSection}
                  onChange={(e) => setFilterSection(e.target.value)}
                >
                  <option value="all">All sections</option>
                  {VIDEO_SECTIONS.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              {filteredVideos.length === 0 ? (
                <div className="admin-empty">
                  <Film size={32} aria-hidden="true" />
                  <p>No videos in this view yet. Add your first video using the form.</p>
                </div>
              ) : (
                <div className="admin-video-list">
                  {filteredVideos.map((video) => {
                    const thumb =
                      video.thumbnailUrl ||
                      (video.youtubeId ? getYouTubeThumbnail(video.youtubeId) : '');
                    const isConfirming = confirmDeleteId === video.id;

                    return (
                      <article key={video.id} className="admin-video-item">
                        <div className="admin-video-item__thumb">
                          {thumb ? (
                            <img src={thumb} alt="" />
                          ) : (
                            <Film size={22} aria-hidden="true" />
                          )}
                        </div>

                        <div className="admin-video-item__body">
                          <div className="admin-video-item__tags">
                            <span className="video-card__section-badge">
                              {getSectionLabel(video.section, true)}
                            </span>
                            <span className="admin-source-tag">
                              {video.sourceType === 'upload' ? 'Uploaded' : 'YouTube'}
                            </span>
                            {video.featured && (
                              <span className="video-card__featured-badge">
                                <Star size={11} aria-hidden="true" /> Featured
                              </span>
                            )}
                          </div>
                          <h3 className="admin-video-item__title">{video.title}</h3>
                          {video.description && (
                            <p className="admin-video-item__desc">{video.description}</p>
                          )}

                          <div className="admin-video-item__actions">
                            <button
                              type="button"
                              className="link-btn admin-action-btn"
                              onClick={() => handleEditStart(video)}
                            >
                              <Edit3 size={14} aria-hidden="true" />
                              <span>Edit</span>
                            </button>

                            {isConfirming ? (
                              <>
                                <button
                                  type="button"
                                  className="link-btn admin-action-btn admin-action-btn--danger"
                                  onClick={() => handleDelete(video)}
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  className="link-btn admin-action-btn"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="link-btn admin-action-btn admin-action-btn--danger-outline"
                                onClick={() => setConfirmDeleteId(video.id)}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'contributions' && isSuperAdmin && (
          <section className="admin-card" aria-labelledby="admin-mpesa-heading">
            <div className="admin-card__head">
              <h2 id="admin-mpesa-heading">Safaricom Daraja M-Pesa Status</h2>
              <button type="button" className="link-btn" onClick={loadContributions}>
                <RefreshCw size={14} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>

            {contribData.loading ? (
              <p>Checking payment configuration and transaction records…</p>
            ) : contribData.error ? (
              <div className="tx-banner tx-banner--error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{contribData.error}</span>
              </div>
            ) : (
              <>
                <div
                  className={`status-banner ${
                    contribData.mpesa?.configured ? 'status-banner--success' : 'status-banner--info'
                  }`}
                >
                  {contribData.mpesa?.configured ? (
                    <CheckCircle2 size={18} aria-hidden="true" />
                  ) : (
                    <Info size={18} aria-hidden="true" />
                  )}
                  <div>
                    <strong>
                      {contribData.mpesa?.configured
                        ? `Daraja API Configured (${contribData.mpesa.environment})`
                        : 'Daraja API Credentials Not Configured'}
                    </strong>
                    {!contribData.mpesa?.configured && (
                      <p>
                        Missing environment variables:{' '}
                        {(contribData.mpesa?.missingKeys || []).join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                {contribData.transactions.length === 0 ? (
                  <div className="admin-empty" style={{ marginTop: '18px' }}>
                    <Smartphone size={30} aria-hidden="true" />
                    <p>No M-Pesa contribution transactions recorded yet.</p>
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Phone</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Receipt</th>
                          <th>Verified</th>
                        </tr>
                      </thead>
                      <tbody>
                        {contribData.transactions.map((tx) => (
                          <tr key={tx.id}>
                            <td>{new Date(tx.createdAt).toLocaleString()}</td>
                            <td>{tx.maskedPhone}</td>
                            <td>KES {Number(tx.amount).toLocaleString()}</td>
                            <td>
                              <span
                                className={`tx-status-pill tx-status-pill--${tx.status.toLowerCase()}`}
                              >
                                {tx.status}
                              </span>
                            </td>
                            <td>{tx.mpesaReceiptNumber || '—'}</td>
                            <td>{tx.verifiedByCallback ? 'Safaricom Callback' : 'Pending'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {activeTab === 'volunteers' && isSuperAdmin && (
          <section className="admin-card" aria-labelledby="admin-volunteers-heading">
            <div className="admin-card__head">
              <div>
                <h2 id="admin-volunteers-heading">Volunteer Applications</h2>
                <p className="field-hint" style={{ marginTop: '4px' }}>
                  Review registered volunteers and update follow-up statuses. Accessible only to
                  Super Admins.
                </p>
              </div>
              <div className="admin-vol-toolbar">
                <select
                  aria-label="Filter volunteers by status"
                  className="form-input admin-vol-filter"
                  value={volunteersData.statusFilter}
                  onChange={(e) =>
                    setVolunteersData((prev) => ({ ...prev, statusFilter: e.target.value }))
                  }
                >
                  <option value="all">All Statuses</option>
                  {VOLUNTEER_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <button type="button" className="link-btn" onClick={loadVolunteers}>
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {volunteersData.error && (
              <div className="tx-banner tx-banner--error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{volunteersData.error}</span>
              </div>
            )}

            {volunteersData.loading ? (
              <p>Loading volunteer applications…</p>
            ) : (
              (() => {
                const visibleVolunteers =
                  volunteersData.statusFilter === 'all'
                    ? volunteersData.volunteers
                    : volunteersData.volunteers.filter(
                        (v) => v.status === volunteersData.statusFilter
                      );

                if (visibleVolunteers.length === 0) {
                  return (
                    <div className="admin-empty">
                      <UserCheck size={30} aria-hidden="true" />
                      <p>
                        {volunteersData.volunteers.length === 0
                          ? 'No volunteer applications have been submitted yet.'
                          : 'No applications match the selected status filter.'}
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Full Name</th>
                          <th>WhatsApp Number</th>
                          <th>County</th>
                          <th>Constituency</th>
                          <th>Sub-County</th>
                          <th>Ward</th>
                          <th>Status</th>
                          <th>Submitted</th>
                          <th>Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleVolunteers.map((vol) => (
                          <tr key={vol.id}>
                            <td>
                              <strong>{vol.fullName}</strong>
                            </td>
                            <td>
                              <a
                                href={`https://wa.me/${vol.whatsappNumber.replace(/[^\d]/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="admin-wa-link"
                              >
                                {vol.whatsappNumber}
                              </a>
                            </td>
                            <td>{vol.county}</td>
                            <td>{vol.constituency}</td>
                            <td>{vol.subCounty}</td>
                            <td>{vol.ward}</td>
                            <td>
                              <select
                                aria-label={`Status for ${vol.fullName}`}
                                className={`form-input admin-status-select vol-status--${vol.status}`}
                                value={vol.status}
                                disabled={volunteersData.updatingId === vol.id}
                                onChange={(e) =>
                                  handleVolunteerStatusChange(vol.id, e.target.value)
                                }
                              >
                                {VOLUNTEER_STATUSES.map((s) => (
                                  <option key={s.value} value={s.value}>
                                    {s.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>{new Date(vol.submittedAt).toLocaleDateString()}</td>
                            <td>
                              <button
                                type="button"
                                className="link-btn admin-action-btn"
                                onClick={() =>
                                  setVolunteersData((prev) => ({ ...prev, selected: vol }))
                                }
                              >
                                <Eye size={14} aria-hidden="true" />
                                <span>View</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()
            )}

            {volunteersData.selected && (
              <div
                className="admin-modal-backdrop"
                role="dialog"
                aria-modal="true"
                aria-labelledby="volunteer-detail-title"
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setVolunteersData((prev) => ({ ...prev, selected: null }));
                  }
                }}
              >
                <div className="admin-modal">
                  <div className="admin-modal__head">
                    <div>
                      <h3 id="volunteer-detail-title">{volunteersData.selected.fullName}</h3>
                      <p className="field-hint">
                        Submitted {new Date(volunteersData.selected.submittedAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="link-btn"
                      aria-label="Close details"
                      onClick={() => setVolunteersData((prev) => ({ ...prev, selected: null }))}
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="admin-modal__body">
                    <dl className="admin-detail-grid">
                      <div>
                        <dt>WhatsApp Number</dt>
                        <dd>
                          <a
                            href={`https://wa.me/${volunteersData.selected.whatsappNumber.replace(
                              /[^\d]/g,
                              ''
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-wa-link"
                          >
                            {volunteersData.selected.whatsappNumber}
                          </a>
                        </dd>
                      </div>
                      <div>
                        <dt>Email Address</dt>
                        <dd>{volunteersData.selected.email || 'Not provided'}</dd>
                      </div>
                      <div>
                        <dt>County</dt>
                        <dd>{volunteersData.selected.county}</dd>
                      </div>
                      <div>
                        <dt>Constituency</dt>
                        <dd>{volunteersData.selected.constituency}</dd>
                      </div>
                      <div>
                        <dt>Sub-County</dt>
                        <dd>{volunteersData.selected.subCounty}</dd>
                      </div>
                      <div>
                        <dt>Ward</dt>
                        <dd>{volunteersData.selected.ward}</dd>
                      </div>
                      <div className="admin-detail-full">
                        <dt>Areas of Interest</dt>
                        <dd className="admin-tag-row">
                          {volunteersData.selected.areasOfInterest.map((item) => (
                            <span key={item} className="admin-source-tag">
                              {item}
                            </span>
                          ))}
                        </dd>
                      </div>
                      {volunteersData.selected.otherInterest && (
                        <div className="admin-detail-full">
                          <dt>Other Interest Details</dt>
                          <dd>{volunteersData.selected.otherInterest}</dd>
                        </div>
                      )}
                      <div className="admin-detail-full">
                        <dt>Availability</dt>
                        <dd className="admin-tag-row">
                          {volunteersData.selected.availability.map((item) => (
                            <span key={item} className="admin-source-tag">
                              {item}
                            </span>
                          ))}
                        </dd>
                      </div>
                      <div className="admin-detail-full">
                        <dt>Skills / Previous Volunteering Experience</dt>
                        <dd>{volunteersData.selected.skills || 'Not provided'}</dd>
                      </div>
                      <div className="admin-detail-full">
                        <dt>Additional Comments</dt>
                        <dd>{volunteersData.selected.comments || 'Not provided'}</dd>
                      </div>
                      <div>
                        <dt>Consent Given</dt>
                        <dd>{volunteersData.selected.consent ? 'Yes — agreed to be contacted' : 'No'}</dd>
                      </div>
                      <div>
                        <dt>Application Status</dt>
                        <dd>
                          <select
                            aria-label="Update application status"
                            className={`form-input admin-status-select vol-status--${volunteersData.selected.status}`}
                            value={volunteersData.selected.status}
                            disabled={volunteersData.updatingId === volunteersData.selected.id}
                            onChange={(e) =>
                              handleVolunteerStatusChange(
                                volunteersData.selected.id,
                                e.target.value
                              )
                            }
                          >
                            {VOLUNTEER_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'admins' && isSuperAdmin && (
          <section className="admin-card" aria-labelledby="admin-users-heading">
            <div className="admin-card__head">
              <h2 id="admin-users-heading">Authorized Administrators</h2>
              <button type="button" className="link-btn" onClick={loadUsers}>
                <RefreshCw size={14} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>

            <div className="status-banner status-banner--info">
              <ShieldCheck size={18} aria-hidden="true" />
              <div>
                <strong>Manual Account Creation Only</strong>
                <p>
                  Public registration is disabled. To add a new administrator account, run{' '}
                  <code>npx convex run authActions:createAdmin</code> from your terminal.
                </p>
              </div>
            </div>

            {usersData.error && (
              <div className="tx-banner tx-banner--error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{usersData.error}</span>
              </div>
            )}

            {usersData.loading ? (
              <p>Loading administrator accounts…</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Last Login</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersData.users.map((u) => {
                      const isSelf = u.id === adminUser?.id;
                      return (
                        <tr key={u.id}>
                          <td>{u.name}</td>
                          <td>{u.email}</td>
                          <td>
                            <span className="admin-source-tag">{formatRoleLabel(u.role)}</span>
                          </td>
                          <td>
                            <span
                              className={`tx-status-pill ${
                                u.active ? 'tx-status-pill--completed' : 'tx-status-pill--failed'
                              }`}
                            >
                              {u.active ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td>{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}</td>
                          <td>
                            {isSelf ? (
                              <span className="optional">Current session</span>
                            ) : (
                              <button
                                type="button"
                                className="link-btn admin-action-btn"
                                onClick={() => handleToggleUserStatus(u)}
                              >
                                {u.active ? 'Disable' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
