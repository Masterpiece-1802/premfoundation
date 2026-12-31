/* Prem Foundation — Recent Activities & Updates (Cloudflare D1 /api/updates)
   Cloudflare D1 backed (zero third-party SDK dependency). Admin CRUD gated by HttpOnly /api/admin/auth cookie. */
(function () {
  'use strict';

  const activitiesContainer = document.getElementById('activities-container');
  const adminFloatingBtn = document.getElementById('admin-floating-btn');
  const adminPanel = document.getElementById('admin-panel');
  const closeAdminBtn = document.querySelector('.close-admin');
  const activityForm = document.getElementById('activity-form');
  const passkeyModal = document.getElementById('passkey-modal');
  const passkeyInput = document.getElementById('passkey-input');
  const submitPasskey = document.getElementById('submit-passkey');
  const cancelPasskey = document.getElementById('cancel-passkey');
  const imagePreview = document.getElementById('image-preview');
  const activityImages = document.getElementById('activity-images');
  const adminActivitiesList = document.getElementById('admin-activities-list');
  const cancelEditBtn = document.getElementById('cancel-edit');
  const saveActivityBtn = document.getElementById('save-activity');
  const galleryModal = document.getElementById('gallery-modal');
  const galleryImage = document.getElementById('gallery-image');
  const galleryCounter = document.getElementById('gallery-counter');
  const closeGallery = document.getElementById('close-gallery');
  const prevImage = document.getElementById('prev-image');
  const nextImage = document.getElementById('next-image');
  const notification = document.getElementById('notification');
  const sortNewestBtn = document.getElementById('sort-newest');
  const sortOldestBtn = document.getElementById('sort-oldest');
  const searchInput = document.getElementById('search-input');
  const shareModal = document.getElementById('share-modal');
  const closeShareBtn = document.getElementById('close-share');
  const shareOptions = document.querySelectorAll('.share-option');
  const galleryGridView = document.getElementById('gallery-grid-view');
  const galleryGridContainer = document.getElementById('gallery-grid-container');
  const closeGridView = document.getElementById('close-grid-view');
  const gridViewBtn = document.getElementById('grid-view-btn');
  const singleViewBtn = document.getElementById('single-view-btn');

  let isAdmin = false;
  let selectedFiles = [];
  let existingImages = [];
  let currentlyEditing = null;
  let currentGalleryImages = [];
  let currentGalleryIndex = 0;
  let currentSortOrder = 'newest';
  let currentActivityForSharing = null;
  let currentViewMode = 'single';
  const imageCycles = {};
  window.currentActivities = [];

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function safeImgSrc(url) {
    const s = String(url || '').trim();
    if (s.startsWith('/') || s.startsWith('https://') || s.startsWith('data:image/')) return s;
    return '';
  }

  function debounce(fn, wait) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  function formatDate(dateString) {
    if (!dateString) return '';
    const d = new Date(dateString + (dateString.length === 10 ? 'T00:00:00' : ''));
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  }

  function showNotification(message, type = 'success') {
    if (!notification) return;
    const icon =
      type === 'success' ? 'check-circle' :
      type === 'error' ? 'exclamation-circle' :
      type === 'warning' ? 'exclamation-triangle' : 'info-circle';
    notification.className = `notification ${type}`;
    notification.innerHTML = `<i class="fas fa-${icon}"></i> ${esc(message)}`;
    notification.classList.add('show');
    setTimeout(() => notification.classList.remove('show'), 3000);
  }

  function clearImageCycles() {
    Object.keys(imageCycles).forEach((k) => {
      clearInterval(imageCycles[k]);
      delete imageCycles[k];
    });
  }

  async function fetchActivities() {
    if (!activitiesContainer) return;
    activitiesContainer.innerHTML = '<div class="loader"><div class="loader-circle"></div></div>';
    try {
      const res = await fetch('/api/updates', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const items = (data && data.ok && Array.isArray(data.items)) ? data.items : [];
      window.currentActivities = items.map((it) => ({
        id: it.id,
        title: it.title || '',
        description: it.description || '',
        date: it.date || '',
        location: it.location || '',
        category: it.category || 'general',
        images: Array.isArray(it.images) && it.images.length
          ? it.images
          : (it.imageUrl ? [it.imageUrl] : [])
      }));
      loadActivitiesForPublic();
      if (isAdmin) loadActivitiesForAdmin();
    } catch (err) {
      console.error('Error loading updates from D1:', err);
      activitiesContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-newspaper"></i>
          <h2>Live updates feed unavailable</h2>
          <p>Browse our verified 2025–2026 event highlights directly above.</p>
        </div>
      `;
    }
  }

  function loadActivitiesForPublic() {
    if (!activitiesContainer) return;
    clearImageCycles();

    let activities = (window.currentActivities || []).slice();
    const searchTerm = (searchInput ? searchInput.value : '').toLowerCase().trim();
    if (searchTerm) {
      activities = activities.filter((a) =>
        (a.title || '').toLowerCase().includes(searchTerm) ||
        (a.description || '').toLowerCase().includes(searchTerm) ||
        (a.location || '').toLowerCase().includes(searchTerm) ||
        (a.date || '').toLowerCase().includes(searchTerm)
      );
    }

    activities.sort((a, b) => {
      const da = new Date(a.date || 0).getTime();
      const db = new Date(b.date || 0).getTime();
      return currentSortOrder === 'newest' ? db - da : da - db;
    });

    activitiesContainer.innerHTML = '';

    if (activities.length === 0) {
      activitiesContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-inbox"></i>
          <h2>No activities found</h2>
          <p>${searchTerm ? 'Try a different search term.' : 'Check back later for updates on our activities.'}</p>
        </div>
      `;
      return;
    }

    activities.forEach((activity, index) => {
      const card = createActivityCard(activity, index);
      activitiesContainer.appendChild(card);
      if (activity.images && activity.images.length > 1) {
        startImageCycle(activity.id, activity.images);
      }
    });
  }

  function createActivityCard(activity, index) {
    const card = document.createElement('div');
    card.className = 'activity-card';
    card.style.animationDelay = `${Math.min(index, 8) * 0.08}s`;

    const imgs = (activity.images || []).map(safeImgSrc).filter(Boolean);
    const imagesHTML = imgs.length
      ? `<div class="activity-images">
          <img src="${esc(imgs[0])}" alt="${esc(activity.title || 'Community activity photo')}" class="activity-main-image" data-id="${esc(activity.id)}" loading="lazy" decoding="async">
          ${imgs.length > 1 ? `<div class="image-counter">+${imgs.length - 1} more</div>` : ''}
        </div>`
      : '';

    const headingHTML = activity.title
      ? `<h3 class="h6 fw-bold mb-2" style="color:var(--pf-text)">${esc(activity.title)}</h3>`
      : '';

    card.innerHTML = `
      ${imagesHTML}
      <div class="activity-content">
        <div class="activity-date"><i class="fas fa-calendar-alt"></i> ${esc(formatDate(activity.date))}</div>
        ${activity.location ? `<div class="activity-location"><i class="fas fa-map-marker-alt"></i> ${esc(activity.location)}</div>` : ''}
        ${headingHTML}
        <p class="activity-description">${esc(activity.description)}</p>
        <div class="activity-actions">
          ${imgs.length ? '<div class="view-gallery-btn"><i class="fas fa-images"></i> View Gallery</div>' : '<div></div>'}
          <div class="share-btn" data-id="${esc(activity.id)}"><i class="fas fa-share-alt"></i> Share</div>
        </div>
      </div>
    `;

    if (imgs.length) {
      card.querySelector('.view-gallery-btn').addEventListener('click', () => showImageGallery(imgs));
      card.querySelector('.activity-main-image').addEventListener('click', () => showImageGallery(imgs));
    }

    card.querySelector('.share-btn').addEventListener('click', () => {
      currentActivityForSharing = activity;
      if (shareModal) shareModal.style.display = 'flex';
    });

    return card;
  }

  function startImageCycle(activityId, images) {
    const imgs = images.map(safeImgSrc).filter(Boolean);
    if (imgs.length < 2) return;
    let idx = 0;
    let loadingNext = false;
    const el = document.querySelector(`.activity-main-image[data-id="${CSS.escape ? CSS.escape(activityId) : activityId}"]`);
    if (!el) return;
    imageCycles[activityId] = setInterval(() => {
      if (!document.body.contains(el)) {
        clearInterval(imageCycles[activityId]);
        delete imageCycles[activityId];
        return;
      }
      if (loadingNext || !el.complete || !el.naturalWidth) return;
      const nextIdx = (idx + 1) % imgs.length;
      loadingNext = true;
      const pre = new Image();
      pre.onload = () => {
        loadingNext = false;
        if (document.body.contains(el)) {
          idx = nextIdx;
          el.src = imgs[nextIdx];
        }
      };
      pre.onerror = () => { loadingNext = false; };
      pre.src = imgs[nextIdx];
    }, 5500);
  }

  function loadActivitiesForAdmin() {
    if (!isAdmin || !adminActivitiesList) return;
    const activities = (window.currentActivities || []).slice()
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    adminActivitiesList.innerHTML = '';
    if (!activities.length) {
      adminActivitiesList.innerHTML = '<p>No activities found.</p>';
      return;
    }

    activities.forEach((a) => {
      const item = document.createElement('div');
      item.className = 'admin-activity-item';
      const label = a.title || a.description || '';
      item.innerHTML = `
        <div>
          <strong>${esc(formatDate(a.date))}</strong>
          <p>${esc(label.substring(0, 64))}${label.length > 64 ? '…' : ''}</p>
        </div>
        <div>
          <button type="button" class="btn btn-warning edit-btn" data-id="${esc(a.id)}"><i class="fas fa-edit"></i> Edit</button>
          <button type="button" class="btn btn-danger delete-btn" data-id="${esc(a.id)}"><i class="fas fa-trash"></i> Delete</button>
        </div>
      `;
      adminActivitiesList.appendChild(item);
    });

    adminActivitiesList.querySelectorAll('.edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => editActivity(btn.dataset.id));
    });
    adminActivitiesList.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => deleteActivity(btn.dataset.id));
    });
  }

  function renderPreviewThumbs() {
    if (!imagePreview) return;
    imagePreview.innerHTML = '';

    existingImages.forEach((url, idx) => {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:relative;display:inline-block';
      const img = document.createElement('img');
      img.src = safeImgSrc(url);
      img.className = 'preview-image';
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'remove-image';
      rm.innerHTML = '&times;';
      rm.addEventListener('click', () => {
        existingImages.splice(idx, 1);
        renderPreviewThumbs();
      });
      wrap.append(img, rm);
      imagePreview.appendChild(wrap);
    });

    selectedFiles.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'position:relative;display:inline-block';
        const img = document.createElement('img');
        img.src = ev.target.result;
        img.className = 'preview-image';
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'remove-image';
        rm.innerHTML = '&times;';
        rm.addEventListener('click', () => {
          selectedFiles.splice(idx, 1);
          renderPreviewThumbs();
        });
        wrap.append(img, rm);
        imagePreview.appendChild(wrap);
      };
      reader.readAsDataURL(file);
    });
  }

  function compressImage(file, quality, maxWidth) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function deriveTitle(description, location, date) {
    const clean = String(description || '').replace(/\s+/g, ' ').trim();
    if (!clean) return `Community Activity (${date})`;
    if (clean.length <= 80) return clean;
    return clean.slice(0, 77).replace(/\s+\S*$/, '') + '…';
  }

  function editActivity(id) {
    const activity = (window.currentActivities || []).find((a) => a.id === id);
    if (!activity) return;
    currentlyEditing = activity;
    document.getElementById('edit-id').value = id;
    document.getElementById('activity-date').value = activity.date || '';
    document.getElementById('activity-location').value = activity.location || '';
    document.getElementById('activity-description').value = activity.description || '';
    existingImages = Array.isArray(activity.images) ? activity.images.slice() : [];
    selectedFiles = [];
    renderPreviewThumbs();
    if (cancelEditBtn) cancelEditBtn.style.display = 'inline-block';
    const formBox = document.querySelector('.admin-form');
    if (formBox) formBox.scrollIntoView({ behavior: 'smooth' });
  }

  async function deleteActivity(id) {
    if (!confirm('Are you sure you want to delete this activity? This action cannot be undone.')) return;
    try {
      const res = await fetch(`/api/updates?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      showNotification('Activity deleted successfully.', 'success');
      await fetchActivities();
    } catch (err) {
      console.error('Delete failed:', err);
      showNotification(err.message || 'Error deleting activity', 'error');
    }
  }

  function resetForm() {
    if (activityForm) activityForm.reset();
    document.getElementById('edit-id').value = '';
    document.getElementById('activity-location').value = '';
    selectedFiles = [];
    existingImages = [];
    currentlyEditing = null;
    if (imagePreview) imagePreview.innerHTML = '';
    if (cancelEditBtn) cancelEditBtn.style.display = 'none';
  }

  function showImageGallery(images) {
    currentGalleryImages = images;
    currentGalleryIndex = 0;
    currentViewMode = 'single';
    galleryImage.src = currentGalleryImages[0];
    galleryImage.alt = `Activity photo 1 of ${currentGalleryImages.length}`;
    galleryCounter.textContent = `1/${currentGalleryImages.length}`;
    galleryModal.style.display = 'flex';
    galleryGridView.style.display = 'none';
    gridViewBtn.classList.remove('active');
    singleViewBtn.classList.add('active');
  }

  function switchToGridView() {
    currentViewMode = 'grid';
    galleryModal.style.display = 'none';
    galleryGridView.style.display = 'block';
    galleryGridContainer.innerHTML = '';
    currentGalleryImages.forEach((src, i) => {
      const img = document.createElement('img');
      img.src = src;
      img.className = 'grid-view-image';
      img.alt = `Activity image ${i + 1}`;
      img.addEventListener('click', () => {
        currentGalleryIndex = i;
        switchToSingleView();
      });
      galleryGridContainer.appendChild(img);
    });
    gridViewBtn.classList.add('active');
    singleViewBtn.classList.remove('active');
  }

  function switchToSingleView() {
    currentViewMode = 'single';
    galleryGridView.style.display = 'none';
    galleryModal.style.display = 'flex';
    galleryImage.src = currentGalleryImages[currentGalleryIndex];
    galleryImage.alt = `Activity photo ${currentGalleryIndex + 1} of ${currentGalleryImages.length}`;
    galleryCounter.textContent = `${currentGalleryIndex + 1}/${currentGalleryImages.length}`;
    gridViewBtn.classList.remove('active');
    singleViewBtn.classList.add('active');
  }

  function shareActivity(activity, platform) {
    const label = activity ? (activity.title || activity.description || '').substring(0, 110) : '';
    const text = `Prem Foundation Nashik update: ${label}`;
    const url = window.location.href;
    let shareUrl = '';
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
        break;
      case 'link':
        navigator.clipboard.writeText(url).then(() => {
          showNotification('Link copied to clipboard!', 'success');
          if (shareModal) shareModal.style.display = 'none';
        }).catch(() => showNotification('Failed to copy link', 'error'));
        return;
      default:
        return;
    }
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    if (shareModal) shareModal.style.display = 'none';
    showNotification('Sharing dialog opened', 'info');
  }

  function ensureAdminDashboardLink() {
    if (!adminPanel || adminPanel.querySelector('[data-admin-dash-link]')) return;
    const hdr = adminPanel.querySelector('.admin-header');
    if (!hdr || !closeAdminBtn) return;
    const a = document.createElement('a');
    a.setAttribute('data-admin-dash-link', '1');
    a.href = '/admin';
    a.rel = 'nofollow noopener noreferrer';
    a.className = 'btn btn-sm btn-outline-light me-2';
    a.style.cssText = 'font-size:0.78rem;padding:4px 10px;border-radius:999px;text-decoration:none;border:1px solid rgba(255,255,255,0.4);color:#fff';
    a.innerHTML = '<i class="fas fa-chart-line me-1"></i>Inquiries Dashboard';
    hdr.insertBefore(a, closeAdminBtn);
  }

  // Event wiring
  window.addEventListener('DOMContentLoaded', () => {
    fetch('/api/admin/auth', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.authenticated) {
          isAdmin = true;
          if (adminFloatingBtn) adminFloatingBtn.innerHTML = '<i class="fas fa-unlock"></i>';
          ensureAdminDashboardLink();
        }
      })
      .catch(() => {});

    fetchActivities();

    if (sortNewestBtn) sortNewestBtn.addEventListener('click', () => {
      sortNewestBtn.classList.add('active');
      sortOldestBtn.classList.remove('active');
      currentSortOrder = 'newest';
      loadActivitiesForPublic();
    });
    if (sortOldestBtn) sortOldestBtn.addEventListener('click', () => {
      sortOldestBtn.classList.add('active');
      sortNewestBtn.classList.remove('active');
      currentSortOrder = 'oldest';
      loadActivitiesForPublic();
    });
    if (searchInput) searchInput.addEventListener('input', debounce(loadActivitiesForPublic, 250));
    if (closeShareBtn) closeShareBtn.addEventListener('click', () => { shareModal.style.display = 'none'; });
    shareOptions.forEach((opt) => {
      opt.addEventListener('click', (e) => shareActivity(currentActivityForSharing, e.currentTarget.dataset.platform));
    });
    if (gridViewBtn) gridViewBtn.addEventListener('click', () => { if (currentViewMode !== 'grid') switchToGridView(); });
    if (singleViewBtn) singleViewBtn.addEventListener('click', () => { if (currentViewMode !== 'single') switchToSingleView(); });
    if (closeGridView) closeGridView.addEventListener('click', () => { galleryGridView.style.display = 'none'; });
  });

  if (adminFloatingBtn) adminFloatingBtn.addEventListener('click', () => {
    if (isAdmin) {
      adminPanel.classList.add('active');
      loadActivitiesForAdmin();
    } else {
      passkeyModal.style.display = 'flex';
    }
  });
  if (closeAdminBtn) closeAdminBtn.addEventListener('click', () => adminPanel.classList.remove('active'));

  if (submitPasskey) submitPasskey.addEventListener('click', async () => {
    const pinVal = (passkeyInput.value || '').trim();
    if (!pinVal) return;
    submitPasskey.disabled = true;
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ pin: pinVal })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.authenticated) {
        isAdmin = true;
        passkeyModal.style.display = 'none';
        adminFloatingBtn.innerHTML = '<i class="fas fa-unlock"></i>';
        passkeyInput.value = '';
        adminPanel.classList.add('active');
        ensureAdminDashboardLink();
        loadActivitiesForAdmin();
        showNotification('Admin access granted', 'success');
      } else {
        showNotification(data.error || 'Incorrect passkey. Please try again.', 'error');
        passkeyInput.value = '';
        passkeyInput.focus();
      }
    } catch {
      showNotification('Auth unavailable in local preview.', 'error');
    } finally {
      submitPasskey.disabled = false;
    }
  });
  if (cancelPasskey) cancelPasskey.addEventListener('click', () => {
    passkeyModal.style.display = 'none';
    passkeyInput.value = '';
  });

  if (activityImages) activityImages.addEventListener('change', (e) => {
    const incoming = Array.from(e.target.files || []);
    selectedFiles = incoming.slice(0, 6);
    if (incoming.length > 6) {
      showNotification('Up to 6 new images can be uploaded per update.', 'warning');
    }
    renderPreviewThumbs();
  });

  if (activityForm) activityForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = document.getElementById('activity-date').value;
    const location = document.getElementById('activity-location').value.trim();
    const description = document.getElementById('activity-description').value.trim();
    const editId = document.getElementById('edit-id').value.trim();
    if (!date || !description) {
      showNotification('Please fill in all required fields.', 'error');
      return;
    }

    saveActivityBtn.disabled = true;
    saveActivityBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

    try {
      const compressed = await Promise.all(
        selectedFiles.slice(0, 6).map((f) => compressImage(f, 0.62, 720))
      );
      const allImages = existingImages.concat(compressed).slice(0, 10);
      const title = (editId && currentlyEditing && currentlyEditing.title)
        ? currentlyEditing.title
        : deriveTitle(description, location, date);

      const payload = {
        ...(editId ? { id: editId } : {}),
        title,
        date,
        location,
        description,
        imageUrl: allImages[0] || '',
        images: allImages,
        category: (currentlyEditing && currentlyEditing.category) || 'general'
      };

      const res = await fetch('/api/updates', {
        method: editId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);

      showNotification(editId ? 'Activity updated successfully!' : 'Activity added successfully!', 'success');
      resetForm();
      await fetchActivities();
    } catch (err) {
      console.error('Error saving activity:', err);
      showNotification(err.message || 'Error saving activity. Please try again.', 'error');
    } finally {
      saveActivityBtn.disabled = false;
      saveActivityBtn.innerHTML = '<i class="fas fa-save"></i> Save Activity';
    }
  });

  if (cancelEditBtn) cancelEditBtn.addEventListener('click', resetForm);
  if (closeGallery) closeGallery.addEventListener('click', () => { galleryModal.style.display = 'none'; });
  if (galleryModal) galleryModal.addEventListener('click', (e) => {
    if (e.target === galleryModal) galleryModal.style.display = 'none';
  });
  if (prevImage) prevImage.addEventListener('click', () => {
    if (currentGalleryIndex > 0) {
      currentGalleryIndex--;
      galleryImage.src = currentGalleryImages[currentGalleryIndex];
      galleryImage.alt = `Activity photo ${currentGalleryIndex + 1} of ${currentGalleryImages.length}`;
      galleryCounter.textContent = `${currentGalleryIndex + 1}/${currentGalleryImages.length}`;
    }
  });
  if (nextImage) nextImage.addEventListener('click', () => {
    if (currentGalleryIndex < currentGalleryImages.length - 1) {
      currentGalleryIndex++;
      galleryImage.src = currentGalleryImages[currentGalleryIndex];
      galleryImage.alt = `Activity photo ${currentGalleryIndex + 1} of ${currentGalleryImages.length}`;
      galleryCounter.textContent = `${currentGalleryIndex + 1}/${currentGalleryImages.length}`;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (galleryModal && galleryModal.style.display === 'flex') galleryModal.style.display = 'none';
      if (galleryGridView && galleryGridView.style.display === 'block') galleryGridView.style.display = 'none';
      if (shareModal && shareModal.style.display === 'flex') shareModal.style.display = 'none';
      if (passkeyModal && passkeyModal.style.display === 'flex') {
        passkeyModal.style.display = 'none';
        passkeyInput.value = '';
      }
    }
    if (galleryModal && galleryModal.style.display === 'flex') {
      if (e.key === 'ArrowLeft' && prevImage) prevImage.click();
      else if (e.key === 'ArrowRight' && nextImage) nextImage.click();
    }
  });

  // Static verified event highlights gallery modal
  (function () {
    const EV_DATA = {
      afarmdrought: {
        title: 'AFARM Pune Consultation — Drought Relief Planning (17 Dec 2026)',
        imgs: Array.from({ length: 4 }, (_, i) => `/images/events/afarm-drought-2026-${i + 1}.jpg`)
      },
      amravati: {
        title: 'Amravati Division Regional Meeting (11 Dec 2026)',
        imgs: Array.from({ length: 4 }, (_, i) => `/images/events/amravati-meeting-2026-${i + 1}.jpg`)
      },
      nagpur: {
        title: 'Nagpur Division Drought Relief Campaign Meeting (9 Dec 2026)',
        imgs: Array.from({ length: 10 }, (_, i) => `/images/events/nagpur-drought-2026-${i + 1}.jpg`)
      },
      yessummit: {
        title: 'YES Summit Nashik 2026 — Judge & Mentor (20–21 Nov 2026)',
        imgs: Array.from({ length: 4 }, (_, i) => `/images/events/yes-summit-2026-${i + 1}.jpg`)
      }
    };
    let curImgs = [];
    let curIdx = 0;
    const modalEl = document.getElementById('pfEventGalleryModal');
    const mainImg = document.getElementById('pfEvMainImg');
    const titleEl = document.getElementById('pfEvTitle');
    const counterEl = document.getElementById('pfEvCounter');
    const thumbsEl = document.getElementById('pfEvThumbs');
    if (!modalEl || !mainImg) return;
    function render() {
      mainImg.src = curImgs[curIdx];
      mainImg.alt = `${titleEl.textContent} — Photo ${curIdx + 1}`;
      counterEl.textContent = `${curIdx + 1} / ${curImgs.length}`;
      thumbsEl.querySelectorAll('img').forEach((im, idx) => {
        im.style.outline = idx === curIdx ? '3px solid var(--pf-gold)' : 'none';
        im.style.opacity = idx === curIdx ? '1' : '0.68';
      });
    }
    document.querySelectorAll('[data-ev-gallery]').forEach((el) => {
      el.addEventListener('click', () => {
        const ev = EV_DATA[el.getAttribute('data-ev-gallery')];
        if (!ev || typeof bootstrap === 'undefined') return;
        curImgs = ev.imgs;
        curIdx = 0;
        titleEl.textContent = ev.title;
        thumbsEl.innerHTML = curImgs
          .map((src, i) => `<img src="${src}" alt="Thumb ${i + 1}" loading="lazy" decoding="async" style="width:76px;height:52px;object-fit:cover;border-radius:8px;cursor:pointer" data-ev-idx="${i}" />`)
          .join('');
        thumbsEl.querySelectorAll('img').forEach((im) => {
          im.addEventListener('click', () => { curIdx = Number(im.getAttribute('data-ev-idx')); render(); });
        });
        render();
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
      });
    });
    const evPrev = document.getElementById('pfEvPrev');
    const evNext = document.getElementById('pfEvNext');
    if (evPrev) evPrev.addEventListener('click', () => { if (!curImgs.length) return; curIdx = (curIdx - 1 + curImgs.length) % curImgs.length; render(); });
    if (evNext) evNext.addEventListener('click', () => { if (!curImgs.length) return; curIdx = (curIdx + 1) % curImgs.length; render(); });
  })();
})();
