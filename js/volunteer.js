/* ==========================================================================
   VOLUNTEER PAGE CONTROLLER
   Clean drag-and-drop uploader with file preview & removal (no passive bug!).
   Form submission itself is handled by /js/forms.js (data-pf-form).
   ========================================================================== */
(function () {
  'use strict';

  function getFileIcon(fileType) {
    if (!fileType) return 'file';
    if (fileType.includes('image')) return 'image';
    if (fileType.includes('pdf')) return 'pdf';
    if (fileType.includes('word') || fileType.includes('document')) return 'word';
    if (fileType.includes('excel') || fileType.includes('sheet')) return 'excel';
    return 'alt';
  }

  function initUploader() {
    const input = document.getElementById('file-upload');
    const drop = document.getElementById('fileDropZone');
    const preview = document.getElementById('file-preview');
    const labelText = document.getElementById('fileDropText');
    if (!input || !preview) return;

    function renderFiles() {
      const files = Array.from(input.files || []);
      preview.innerHTML = '';
      if (!files.length) {
        if (labelText) labelText.textContent = 'Click to upload or drag & drop files here';
        return;
      }
      if (labelText) labelText.textContent = `${files.length} file(s) selected — click to change`;

      files.forEach((file, idx) => {
        const sizeMB = (file.size / 1024 / 1024).toFixed(2);
        const over = file.size > 5 * 1024 * 1024;
        const item = document.createElement('div');
        item.className = 'file-upload-preview-item';
        item.innerHTML = `
          <div class="d-flex align-items-center gap-2 text-start">
            <i class="fas fa-file-${getFileIcon(file.type)}" style="color:${over ? '#dc2626' : 'var(--pf-gold)'};font-size:1.2rem"></i>
            <div>
              <div class="small fw-semibold">${file.name}</div>
              <div class="small" style="color:${over ? '#dc2626' : 'var(--pf-text-muted)'}">${sizeMB} MB ${over ? '— exceeds 5 MB limit!' : ''}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-circle" style="width:30px;height:30px;padding:0" aria-label="Remove ${file.name}" data-remove-idx="${idx}">
            <i class="fas fa-times"></i>
          </button>
        `;
        item.querySelector('[data-remove-idx]').addEventListener('click', () => {
          const dt = new DataTransfer();
          Array.from(input.files).forEach((f, i) => {
            if (i !== idx) dt.items.add(f);
          });
          input.files = dt.files;
          renderFiles();
        });
        preview.appendChild(item);
      });
    }

    input.addEventListener('change', renderFiles);

    if (drop) {
      ['dragenter', 'dragover'].forEach((ev) => {
        drop.addEventListener(ev, (e) => {
          e.preventDefault();
          drop.classList.add('dragover');
        });
      });
      ['dragleave', 'drop'].forEach((ev) => {
        drop.addEventListener(ev, (e) => {
          e.preventDefault();
          drop.classList.remove('dragover');
        });
      });
      drop.addEventListener('drop', (e) => {
        if (e.dataTransfer?.files?.length) {
          input.files = e.dataTransfer.files;
          renderFiles();
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initUploader);
})();
