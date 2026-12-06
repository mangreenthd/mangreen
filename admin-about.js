/* =====================================================
   admin-about.js - Tab "Giới thiệu" trong trang Admin
   Cách dùng trong admin.html:
     <div id="tab-about"></div>
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
     <script src="supabase.js"></script>
     <script src="admin-about.js"></script>
     <script> initAdminAbout(document.getElementById('tab-about')); </script>

   Chức năng:
   - 2 phần: Về công ty / Về sản phẩm (sửa riêng từng phần)
   - Thêm khối chữ, khối ảnh; sửa; xóa
   - Nút ▲ ▼ đổi thứ tự khối (trang chính hiển thị đúng thứ tự này)
   - Tải ảnh lên Supabase Storage
   ===================================================== */

function initAdminAbout(root) {
  let section = 'company';   // phần đang sửa
  let blocks = [];           // danh sách khối đang hiển thị (lưu tạm trong trang)
  let uploadTargetId = null; // khối đang được tải ảnh vào

  // ---------- Khung giao diện ----------
  root.classList.add('aa');
  root.innerHTML = `
    <div class="aa-tabs">
      <button type="button" class="aa-tab active" data-section="company">Về công ty</button>
      <button type="button" class="aa-tab" data-section="product">Về sản phẩm</button>
    </div>
    <div class="aa-actions">
      <button type="button" data-add="text">+ Thêm khối chữ</button>
      <button type="button" data-add="image">+ Thêm khối ảnh</button>
    </div>
    <p class="aa-status" id="aa-status" role="status"></p>
    <div class="aa-list" id="aa-list"></div>
    <input type="file" id="aa-file" accept="image/*" multiple hidden>
  `;

  const list = root.querySelector('#aa-list');
  const statusEl = root.querySelector('#aa-status');
  const fileInput = root.querySelector('#aa-file');

  // ---------- Tiện ích ----------
  function setStatus(msg, isError = false) {
    statusEl.textContent = msg;
    statusEl.className = 'aa-status' + (isError ? ' error' : '');
  }

  // [SỬA] Tìm khối theo id (ép về chuỗi để khớp cả id dạng số lẫn dạng uuid)
  function findBlock(id) {
    return blocks.find(b => String(b.id) === String(id));
  }

  // Ghi thứ tự hiện tại (vị trí trong mảng) lên Supabase
  async function persistOrder() {
    await Promise.all(blocks.map((b, i) => {
      b.sort_order = i;
      return updateBlock(b.id, { sort_order: i });
    }));
  }

  // ---------- Vẽ danh sách khối ----------
  function cardHtml(b, i) {
    const isText = b.type === 'text';
    const images = Array.isArray(b.images) ? b.images : [];

    const body = isText
      ? `<textarea class="aa-content" rows="7" placeholder="Nội dung (dòng trống để tách đoạn)">${escapeHtml(b.content || '')}</textarea>`
      : `<div class="aa-thumbs">
           ${images.map((url, k) => `
             <div class="aa-thumb">
               <img src="${escapeHtml(url)}" alt="">
               <button type="button" data-act="rmimg" data-idx="${k}" title="Bỏ ảnh này">✕</button>
             </div>`).join('')}
         </div>
         <button type="button" data-act="upload">+ Tải ảnh lên</button>`;

    return `
      <div class="aa-card" data-id="${b.id}">
        <div class="aa-card-head">
          <strong>${isText ? 'Khối chữ' : 'Khối ảnh'}</strong>
          <span class="aa-move">
            <button type="button" data-act="up" ${i === 0 ? 'disabled' : ''} title="Đưa lên">▲</button>
            <button type="button" data-act="down" ${i === blocks.length - 1 ? 'disabled' : ''} title="Đưa xuống">▼</button>
          </span>
        </div>
        <input class="aa-title" type="text" placeholder="Tiêu đề (có thể bỏ trống)" value="${escapeHtml(b.title || '')}">
        ${body}
        <div class="aa-foot">
          <button type="button" class="aa-primary" data-act="save">Lưu khối</button>
          <button type="button" class="aa-danger" data-act="delete">Xóa khối</button>
        </div>
      </div>`;
  }

  function render() {
    list.innerHTML = blocks.length
      ? blocks.map(cardHtml).join('')
      : '<p class="aa-empty">Chưa có khối nào. Bấm "Thêm khối chữ" hoặc "Thêm khối ảnh" để bắt đầu.</p>';
  }

  // ---------- Tải dữ liệu của 1 phần ----------
  async function load() {
    setStatus('Đang tải...');
    try {
      blocks = await getBlocks(section);
      render();
      setStatus('');
    } catch (err) {
      console.error(err);
      setStatus('Không tải được dữ liệu: ' + err.message, true);
    }
  }

  // ---------- Xử lý bấm nút ----------
  root.addEventListener('click', async e => {
    const btn = e.target.closest('button');
    if (!btn) return;

    try {
      // Đổi sang phần khác (công ty / sản phẩm)
      if (btn.dataset.section) {
        section = btn.dataset.section;
        root.querySelectorAll('.aa-tab').forEach(t => t.classList.toggle('active', t === btn));
        await load();
        return;
      }

      // Thêm khối mới ở cuối
      if (btn.dataset.add) {
        const next = blocks.length ? Math.max(...blocks.map(b => b.sort_order || 0)) + 1 : 0;
        const created = await addBlock(section, btn.dataset.add, next);
        blocks.push(created);
        render();
        setStatus('Đã thêm khối mới ở cuối. Nhập nội dung rồi bấm "Lưu khối".');
        return;
      }

      // Các nút nằm trong 1 khối
      const card = btn.closest('.aa-card');
      if (!card) return;
      const block = findBlock(card.dataset.id);
      if (!block) return;
      const index = blocks.indexOf(block);

      switch (btn.dataset.act) {
        case 'up':
        case 'down': {
          const target = btn.dataset.act === 'up' ? index - 1 : index + 1;
          if (target < 0 || target >= blocks.length) return;
          [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
          render();
          await persistOrder();
          setStatus('Đã đổi thứ tự.');
          break;
        }

        case 'save': {
          // block.title / block.content đã được cập nhật khi gõ
          const fields = { title: block.title || '' };
          if (block.type === 'text') fields.content = block.content || '';
          await updateBlock(block.id, fields);
          setStatus('Đã lưu khối.');
          break;
        }

        case 'delete': {
          if (!confirm('Xóa khối này? Không thể khôi phục.')) return;
          await deleteBlock(block.id);
          blocks = blocks.filter(b => b.id !== block.id);
          render();
          await persistOrder();
          setStatus('Đã xóa khối.');
          break;
        }

        case 'upload':
          uploadTargetId = block.id;
          fileInput.click();
          break;

        case 'rmimg': {
          block.images.splice(Number(btn.dataset.idx), 1);
          await updateBlock(block.id, { images: block.images });
          render();
          setStatus('Đã bỏ ảnh.');
          break;
        }
      }
    } catch (err) {
      console.error(err);
      setStatus('Có lỗi: ' + err.message, true);
    }
  });

  // Gõ chữ -> cập nhật vào bộ nhớ tạm (chưa lưu lên Supabase đến khi bấm "Lưu khối")
  list.addEventListener('input', e => {
    const card = e.target.closest('.aa-card');
    if (!card) return;
    const block = findBlock(card.dataset.id);
    if (!block) return;
    if (e.target.classList.contains('aa-title')) block.title = e.target.value;
    if (e.target.classList.contains('aa-content')) block.content = e.target.value;
  });

  // Chọn ảnh xong -> tải lên Storage rồi lưu đường dẫn vào khối
  fileInput.addEventListener('change', async () => {
    const block = findBlock(uploadTargetId);
    const files = Array.from(fileInput.files);
    fileInput.value = '';
    if (!block || files.length === 0) return;

    try {
      block.images = Array.isArray(block.images) ? block.images : [];
      for (let i = 0; i < files.length; i++) {
        setStatus(`Đang tải ảnh ${i + 1}/${files.length}...`);
        block.images.push(await uploadImage(files[i]));
      }
      await updateBlock(block.id, { images: block.images });
      render();
      setStatus('Đã tải ảnh lên.');
    } catch (err) {
      console.error(err);
      setStatus('Tải ảnh thất bại: ' + err.message, true);
    }
  });

  load();
}