/* =====================================================
   admin-news.js - Tab "Tin tức" trong trang Admin (lưu vào Supabase)
   Cách dùng trong admin.html:
     <div id="tab-news"></div>
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
     <script src="supabase.js"></script>
     <script src="admin-news.js"></script>
     <script> initAdminNews(document.getElementById('tab-news')); </script>
   (dùng chung giao diện với admin-about.css)

   Chức năng: đăng bài, sửa bài, xóa bài, chọn ảnh bìa.
   ===================================================== */

function initAdminNews(root) {
  let items = [];        // danh sách bài đã đăng
  let editingId = null;  // id bài đang sửa (null = đang đăng bài mới)
  let imageUrl = '';     // ảnh bìa đang chọn

  // ---------- Khung giao diện ----------
  root.classList.add('aa');
  root.innerHTML = `
    <div class="aa-card">
      <div class="aa-card-head"><strong id="an-form-title">Đăng bài mới</strong></div>
      <input class="aa-title" id="an-title" type="text" placeholder="Tiêu đề bài viết">
      <input class="aa-title" id="an-summary" type="text" placeholder="Mô tả ngắn (hiện ở danh sách tin)">
      <textarea class="aa-content" id="an-content" rows="8" placeholder="Nội dung đầy đủ (dòng trống để tách đoạn)"></textarea>
      <div class="aa-thumbs" id="an-thumb"></div>
      <button type="button" id="an-upload">+ Chọn ảnh bìa</button>
      <input type="file" id="an-file" accept="image/*" hidden>
      <div class="aa-foot">
        <button type="button" class="aa-primary" id="an-save">Đăng bài</button>
        <button type="button" id="an-cancel" hidden>Hủy sửa</button>
      </div>
    </div>
    <p class="aa-status" id="an-status" role="status"></p>
    <div id="an-list"></div>
  `;

  const $ = id => root.querySelector('#' + id);

  function setStatus(msg, isError = false) {
    $('an-status').textContent = msg;
    $('an-status').className = 'aa-status' + (isError ? ' error' : '');
  }

  // Hiện ảnh bìa đang chọn
  function renderThumb() {
    $('an-thumb').innerHTML = imageUrl
      ? `<div class="aa-thumb">
           <img src="${escapeHtml(imageUrl)}" alt="">
           <button type="button" id="an-rmimg" title="Bỏ ảnh">✕</button>
         </div>`
      : '';
  }

  // Xóa trắng form, quay về chế độ đăng bài mới
  function resetForm() {
    editingId = null;
    imageUrl = '';
    $('an-title').value = '';
    $('an-summary').value = '';
    $('an-content').value = '';
    $('an-form-title').textContent = 'Đăng bài mới';
    $('an-save').textContent = 'Đăng bài';
    $('an-cancel').hidden = true;
    renderThumb();
  }

  // Danh sách bài đã đăng
  function renderList() {
    $('an-list').innerHTML = items.length
      ? items.map(n => `
          <div class="aa-card" data-id="${n.id}">
            <div class="aa-card-head">
              <strong>${escapeHtml(n.title)}</strong>
              <small>${new Date(n.created_at).toLocaleDateString('vi-VN')}</small>
            </div>
            <div class="aa-foot">
              <button type="button" data-act="edit">Sửa</button>
              <button type="button" class="aa-danger" data-act="delete">Xóa</button>
            </div>
          </div>`).join('')
      : '<p class="aa-empty">Chưa có bài viết nào.</p>';
  }

  async function load() {
    try {
      const { data, error } = await sb
        .from('news')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      items = data;
      renderList();
    } catch (err) {
      console.error(err);
      setStatus('Không tải được tin tức: ' + err.message, true);
    }
  }

  // ---------- Chọn ảnh bìa ----------
  $('an-upload').addEventListener('click', () => $('an-file').click());

  $('an-file').addEventListener('change', async () => {
    const file = $('an-file').files[0];
    $('an-file').value = '';
    if (!file) return;
    try {
      setStatus('Đang tải ảnh...');
      imageUrl = await uploadImage(file);
      renderThumb();
      setStatus('Đã tải ảnh. Bấm "Đăng bài" để lưu.');
    } catch (err) {
      console.error(err);
      setStatus('Tải ảnh thất bại: ' + err.message, true);
    }
  });

  // Bỏ ảnh bìa (nút ✕ trên ảnh)
  $('an-thumb').addEventListener('click', e => {
    if (e.target.id === 'an-rmimg') {
      imageUrl = '';
      renderThumb();
    }
  });

  // ---------- Đăng bài / lưu chỉnh sửa ----------
  $('an-save').addEventListener('click', async () => {
    const title = $('an-title').value.trim();
    if (!title) {
      setStatus('Vui lòng nhập tiêu đề bài viết.', true);
      return;
    }

    const fields = {
      title,
      summary: $('an-summary').value.trim(),
      content: $('an-content').value.trim(),
      image_url: imageUrl || null
    };

    try {
      setStatus('Đang lưu...');
      const { error } = editingId
        ? await sb.from('news').update(fields).eq('id', editingId)
        : await sb.from('news').insert(fields);
      if (error) throw error;

      setStatus(editingId ? 'Đã lưu chỉnh sửa.' : 'Đã đăng bài.');
      resetForm();
      await load();
    } catch (err) {
      console.error(err);
      setStatus('Lưu thất bại: ' + err.message, true);
    }
  });

  $('an-cancel').addEventListener('click', () => {
    resetForm();
    setStatus('');
  });

  // ---------- Sửa / xóa bài trong danh sách ----------
  $('an-list').addEventListener('click', async e => {
    const btn = e.target.closest('button');
    const card = e.target.closest('.aa-card');
    if (!btn || !card) return;
    const item = items.find(n => n.id === card.dataset.id);
    if (!item) return;

    if (btn.dataset.act === 'edit') {
      // Đưa nội dung bài lên form để sửa
      editingId = item.id;
      imageUrl = item.image_url || '';
      $('an-title').value = item.title || '';
      $('an-summary').value = item.summary || '';
      $('an-content').value = item.content || '';
      $('an-form-title').textContent = 'Sửa bài viết';
      $('an-save').textContent = 'Lưu chỉnh sửa';
      $('an-cancel').hidden = false;
      renderThumb();
      root.scrollIntoView({ behavior: 'smooth' });
    }

    if (btn.dataset.act === 'delete') {
      if (!confirm('Xóa bài "' + item.title + '"? Không thể khôi phục.')) return;
      try {
        const { error } = await sb.from('news').delete().eq('id', item.id);
        if (error) throw error;
        if (editingId === item.id) resetForm();
        setStatus('Đã xóa bài.');
        await load();
      } catch (err) {
        console.error(err);
        setStatus('Xóa thất bại: ' + err.message, true);
      }
    }
  });

  load();
}