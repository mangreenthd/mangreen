/* =====================================================
   tin-chi-tiet.js - Hiển thị đầy đủ 1 bài tin (lấy id từ địa chỉ trang)
   Ví dụ: tin-chi-tiet.html?id=abc123
   Cần nạp supabase.js trước file này.
   ===================================================== */

// Tách chữ thành các đoạn (dòng trống = đoạn mới)
function detailParagraphs(text) {
  return (text || '')
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

// Lấy danh sách khối của bài; bài cũ chưa có khối thì dùng "content"
function detailBlocks(n) {
  if (Array.isArray(n.blocks) && n.blocks.length) return n.blocks;
  return n.content ? [{ type: 'text', text: n.content }] : [];
}

// Vẽ 1 khối ảnh (lưới tự chia theo số ảnh, CSS nằm trong news-blocks.css)
function detailImages(urls, title) {
  if (!urls || !urls.length) return '';
  const imgs = urls
    .map(u => `<img src="${escapeHtml(u)}" alt="${escapeHtml(title)}" loading="lazy">`)
    .join('');
  return `<div class="nb-grid" data-n="${Math.min(urls.length, 6)}">${imgs}</div>`;
}

// Vẽ toàn bộ nội dung bài theo thứ tự các khối
function detailBody(n) {
  return detailBlocks(n)
    .map(b => b.type === 'images' ? detailImages(b.urls, n.title) : detailParagraphs(b.text))
    .join('');
}

// Khung "Bài viết nổi bật" (bỏ bài đang xem ra khỏi danh sách)
function sideHtml(items, currentId) {
  return items
    .filter(n => n.id !== currentId)
    .slice(0, 5)
    .map(n => `
      <a class="tin-ben-muc" href="tin-chi-tiet.html?id=${encodeURIComponent(n.id)}">
        ${n.image_url ? `<img src="${escapeHtml(n.image_url)}" alt="" loading="lazy">` : ''}
        <span>${escapeHtml(n.title)}</span>
      </a>`).join('');
}

async function loadDetail() {
  const box = document.getElementById('news-detail');

  // Lấy id bài từ địa chỉ trang (?id=...)
  const id = new URLSearchParams(location.search).get('id');
  if (!id) {
    box.innerHTML = '<p>Không tìm thấy bài viết. <a href="tin-tuc.html">← Quay lại tin tức</a></p>';
    return;
  }

  try {
    // Lấy đúng 1 bài theo id
    const { data: n, error } = await sb.from('news').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!n) {
      box.innerHTML = '<p>Bài viết không tồn tại hoặc đã bị xóa. <a href="tin-tuc.html">← Quay lại tin tức</a></p>';
      return;
    }

    // Đổi tiêu đề tab trình duyệt thành tên bài
    document.title = n.title + ' - Mangreen';

    const date = new Date(n.created_at).toLocaleDateString('vi-VN');
    box.innerHTML = `
      <a class="tin-quay-lai" href="tin-tuc.html">← Quay lại tin tức</a>
      <article class="tin-bai">
        <h1>${escapeHtml(n.title)}</h1>
        <small>${date}</small>
        <div class="tin-bai-noi-dung">${detailBody(n)}</div>
      </article>`;

    // Tải các bài khác cho khung bên phải
    const { data: all } = await sb
      .from('news')
      .select('id,title,image_url,created_at')
      .order('created_at', { ascending: false })
      .limit(6);
    document.getElementById('news-featured').innerHTML = sideHtml(all || [], n.id);
  } catch (err) {
    console.error(err);
    box.innerHTML = '<p>Không tải được bài viết. Vui lòng thử lại sau.</p>';
  }
}

loadDetail();