/* =====================================================
   admin-news.js - Tab "Tin tức" trong trang Admin (lưu vào Supabase)
   Cách dùng trong admin.html:
     <div id="tab-news"></div>
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
     <script src="supabase.js"></script>
     <script src="admin-news.js"></script>
     <script> initAdminNews(document.getElementById('tab-news')); </script>
   (dùng chung giao diện với admin-about.css + news-blocks.css)

   Chức năng: đăng bài, sửa bài, xóa bài, chọn ảnh bìa,
   nội dung bài gồm nhiều KHỐI (chữ / ảnh) có thể đổi thứ tự.
   ===================================================== */

function initAdminNews(root) {
  let items = [];         // danh sách bài đã đăng
  let editingId = null;   // id bài đang sửa (null = đang đăng bài mới)
  let imageUrl = '';      // ảnh bìa đang chọn
  let blocks = [];        // các khối nội dung: {type:'text', text} hoặc {type:'images', urls:[]}
  let pendingBlock = null; // khối ảnh đang chờ nhận ảnh vừa chọn

  // ---------- Khung giao diện ----------
  root.classList.add('aa');
  root.innerHTML = `
    <div class="aa-card">
      <div class="aa-card-head"><strong id="an-form-title">Đăng bài mới</strong></div>
      <input class="aa-title" id="an-title" type="text" placeholder="Tiêu đề bài viết">
      <input class="aa-title" id="an-summary" type="text" placeholder="Mô tả ngắn (hiện ở danh sách tin)">

      <!-- Ảnh bìa -->
      <div class="aa-thumbs" id="an-thumb"></div>
      <button type="button" id="an-upload">+ Chọn ảnh bìa</button>
      <input type="file" id="an-file" accept="image/*" hidden>

      <!-- Các khối nội dung -->
      <h4 class="nb-title">Nội dung bài viết</h4>
      <div id="an-blocks"></div>
      <div class="nb-add">
        <button type="button" id="an-add-text">+ Thêm khối chữ</button>
        <button type="button" id="an-add-img">+ Thêm khối ảnh</button>
      </div>
      <input type="file" id="an-block-file" accept="image/*" multiple hidden>

      <div class="aa-foot">
        <button type="button" class="aa-primary" id="an-save">Đăng bài</button>
        <button type="button" id="an-cancel" hidden>Hủy sửa</button>
      </div>
    </div>
    <p class="aa-status" id="an-status" role="status"></p>
    <div id="an-list"></div>
  `;

  const $ = id => root.querySelector('#' + id);

  // Hiện thông báo trạng thái (lỗi thì tô màu đỏ)
  function setStatus(msg, isError = false) {
    $('an-status').textContent = msg;
    $('an-status').className = 'aa-status' + (isError ? ' error' : '');
  }

  // ---------- Xử lý dữ liệu khối ----------

  // Lấy danh sách khối từ 1 bài; bài cũ chỉ có "content" thì đổi thành 1 khối chữ
  function blocksFromItem(n) {
    if (Array.isArray(n.blocks) && n.blocks.length) {
      return JSON.parse(JSON.stringify(n.blocks)); // sao chép để sửa không ảnh hưởng dữ liệu gốc
    }
    return [{ type: 'text', text: n.content || '' }];
  }

  // Khối có nội dung thật chưa (dùng để hỏi trước khi xóa)
  function hasContent(b) {
    return b.type === 'text' ? b.text.trim() !== '' : b.urls.length > 0;
  }

  // Làm sạch khối trước khi lưu: bỏ khối chữ trống và khối ảnh không có ảnh
  function cleanBlocks() {
    return blocks
      .map(b => b.type === 'text'
        ? { type: 'text', text: b.text.trim() }
        : { type: 'images', urls: b.urls.slice() })
      .filter(b => b.type === 'text' ? b.text : b.urls.length);
  }

  // ---------- Vẽ phần soạn khối ----------

  // HTML của 1 khối (i = vị trí của khối)
  function blockHtml(b, i) {
    const last = blocks.length - 1;
    const isText = b.type === 'text';
    let body;

    if (isText) {
      // Khối chữ: ô nhập văn bản (dòng trống để tách đoạn)
      body = `<textarea class="aa-content nb-text" rows="5"
                placeholder="Nhập nội dung (dòng trống để tách đoạn)">${escapeHtml(b.text)}</textarea>`;
    } else {
      // Khối ảnh: lưới ảnh tự bố cục theo số ảnh + nút thêm ảnh
      const n = b.urls.length;
      const cells = b.urls.map((u, j) => `
        <div class="nb-cell">
          <img src="${escapeHtml(u)}" alt="">
          <div class="nb-cell-tools">
            <button type="button" data-act="img-left" data-j="${j}" ${j === 0 ? 'disabled' : ''} title="Dời trước">◀</button>
            <button type="button" data-act="img-right" data-j="${j}" ${j === n - 1 ? 'disabled' : ''} title="Dời sau">▶</button>
            <button type="button" data-act="img-del" data-j="${j}" title="Bỏ ảnh">✕</button>
          </div>
        </div>`).join('');
      body = `<div class="nb-grid" data-n="${Math.min(n, 6)}">${cells}</div>
              <button type="button" data-act="img-add">+ Thêm ảnh</button>`;
    }

    return `
      <div class="nb-block" data-i="${i}">
        <div class="nb-head">
          <span class="nb-label">Khối ${i + 1} · ${isText ? 'Chữ' : 'Ảnh (' + b.urls.length + ')'}</span>
          <span class="nb-tools">
            <button type="button" data-act="up" ${i === 0 ? 'disabled' : ''} title="Lên">▲</button>
            <button type="button" data-act="down" ${i === last ? 'disabled' : ''} title="Xuống">▼</button>
            <button type="button" class="aa-danger" data-act="del" title="Xóa khối">✕</button>
          </span>
        </div>
        ${body}
      </div>`;
  }

  // Vẽ lại toàn bộ danh sách khối
  function renderBlocks() {
    $('an-blocks').innerHTML = blocks.length
      ? blocks.map(blockHtml).join('')
      : '<p class="aa-empty">Chưa có khối nào. Bấm nút bên dưới để thêm.</p>';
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
    blocks = [{ type: 'text', text: '' }]; // bài mới bắt đầu với 1 khối chữ trống
    $('an-title').value = '';
    $('an-summary').value = '';
    $('an-form-title').textContent = 'Đăng bài mới';
    $('an-save').textContent = 'Đăng bài';
    $('an-cancel').hidden = true;
    renderThumb();
    renderBlocks();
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

  // Tải danh sách bài từ Supabase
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

  // ---------- Thêm khối mới ----------
  $('an-add-text').addEventListener('click', () => {
    blocks.push({ type: 'text', text: '' });
    renderBlocks();
  });

  $('an-add-img').addEventListener('click', () => {
    const b = { type: 'images', urls: [] };
    blocks.push(b);
    renderBlocks();
    pendingBlock = b;                 // mở luôn hộp chọn ảnh cho khối vừa thêm
    $('an-block-file').click();
  });

  // ---------- Gõ chữ trong khối chữ: cập nhật dữ liệu ngay ----------
  $('an-blocks').addEventListener('input', e => {
    if (!e.target.classList.contains('nb-text')) return;
    const i = Number(e.target.closest('.nb-block').dataset.i);
    blocks[i].text = e.target.value;
  });

  // ---------- Bấm nút trong khối: lên / xuống / xóa / thao tác ảnh ----------
  $('an-blocks').addEventListener('click', e => {
    const btn = e.target.closest('button');
    const box = e.target.closest('.nb-block');
    if (!btn || !box || btn.disabled) return;

    const i = Number(box.dataset.i);   // vị trí khối
    const j = Number(btn.dataset.j);   // vị trí ảnh (nếu có)
    const b = blocks[i];

    switch (btn.dataset.act) {
      case 'up':     // đưa khối lên trên
        [blocks[i - 1], blocks[i]] = [blocks[i], blocks[i - 1]];
        break;
      case 'down':   // đưa khối xuống dưới
        [blocks[i + 1], blocks[i]] = [blocks[i], blocks[i + 1]];
        break;
      case 'del':    // xóa khối (có nội dung thì hỏi lại)
        if (hasContent(b) && !confirm('Xóa khối này?')) return;
        blocks.splice(i, 1);
        break;
      case 'img-left':   // dời ảnh lên trước trong khối
        [b.urls[j - 1], b.urls[j]] = [b.urls[j], b.urls[j - 1]];
        break;
      case 'img-right':  // dời ảnh ra sau trong khối
        [b.urls[j + 1], b.urls[j]] = [b.urls[j], b.urls[j + 1]];
        break;
      case 'img-del':    // bỏ 1 ảnh khỏi khối
        b.urls.splice(j, 1);
        break;
      case 'img-add':    // mở hộp chọn thêm ảnh cho khối này
        pendingBlock = b;
        $('an-block-file').click();
        return;
    }
    renderBlocks();
  });

  // ---------- Tải ảnh (chọn nhiều ảnh một lúc) vào khối ảnh ----------
  $('an-block-file').addEventListener('change', async () => {
    const files = Array.from($('an-block-file').files);
    $('an-block-file').value = '';
    const target = pendingBlock;
    if (!files.length || !target) return;
    try {
      for (let k = 0; k < files.length; k++) {
        setStatus(`Đang tải ảnh ${k + 1}/${files.length}...`);
        target.urls.push(await uploadImage(files[k]));
        if (blocks.includes(target)) renderBlocks(); // hiện ảnh ngay khi tải xong
      }
      setStatus('Đã tải ảnh. Bấm "Đăng bài" để lưu.');
    } catch (err) {
      console.error(err);
      setStatus('Tải ảnh thất bại: ' + err.message, true);
    }
  });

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

    const clean = cleanBlocks();
    const fields = {
      title,
      summary: $('an-summary').value.trim(),
      blocks: clean,                       // dữ liệu khối (dùng để hiển thị)
      content: clean                       // bản chữ thuần, giữ để tương thích bài cũ
        .filter(b => b.type === 'text')
        .map(b => b.text)
        .join('\n\n'),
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
      blocks = blocksFromItem(item);
      $('an-title').value = item.title || '';
      $('an-summary').value = item.summary || '';
      $('an-form-title').textContent = 'Sửa bài viết';
      $('an-save').textContent = 'Lưu chỉnh sửa';
      $('an-cancel').hidden = false;
      renderThumb();
      renderBlocks();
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

  resetForm(); // khởi tạo form trống
  load();      // tải danh sách bài
}