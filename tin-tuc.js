/* =====================================================
   tin-tuc.js - Danh sách tin tức (kiểu: ảnh + tóm tắt + nút Đọc tiếp)
   Bấm vào bài sẽ mở trang tin-chi-tiet.html?id=...
   Cần nạp supabase.js trước file này.
   ===================================================== */

// Link sang trang chi tiết của 1 bài
function newsLink(n) {
  return 'tin-chi-tiet.html?id=' + encodeURIComponent(n.id);
}

// Lấy đoạn tóm tắt: ưu tiên "summary", không có thì cắt từ nội dung chữ
function newsExcerpt(n) {
  if (n.summary) return n.summary;
  const text = (n.content || '').replace(/\s+/g, ' ').trim(); // gộp xuống 1 dòng
  return text.length > 180 ? text.slice(0, 180).trim() + '…' : text;
}

// Vẽ 1 bài trong danh sách bên trái
function newsItemHtml(n) {
  const date = new Date(n.created_at).toLocaleDateString('vi-VN');

  // Ảnh bìa (bấm vào ảnh cũng mở bài); không có ảnh thì bỏ qua
  const image = n.image_url
    ? `<a class="tin-anh-khung" href="${newsLink(n)}">
         <img src="${escapeHtml(n.image_url)}" alt="${escapeHtml(n.title)}" loading="lazy">
       </a>`
    : '';

  return `
    <article class="tin-the">
      <!-- Tiêu đề bài ở trên cùng -->
      <h2 class="tin-the-tieu-de"><a href="${newsLink(n)}">${escapeHtml(n.title)}</a></h2>
      <!-- Hàng dưới: ảnh bên trái, chữ bên phải -->
      <div class="tin-the-hang ${image ? '' : 'khong-anh'}">
        ${image}
        <div class="tin-the-chu">
          <small>${date}</small>
          <p>${escapeHtml(newsExcerpt(n))}</p>
          <a class="nut-doc-tiep" href="${newsLink(n)}">Đọc tiếp →</a>
        </div>
      </div>
    </article>`;
}

// Vẽ khung "Bài viết nổi bật" bên phải (5 bài mới nhất)
function featuredHtml(items) {
  return items.slice(0, 5).map(n => `
    <a class="tin-ben-muc" href="${newsLink(n)}">
      ${n.image_url ? `<img src="${escapeHtml(n.image_url)}" alt="" loading="lazy">` : ''}
      <span>${escapeHtml(n.title)}</span>
    </a>`).join('');
}

// Tải bài từ Supabase và đổ vào trang
async function loadNews() {
  const box = document.getElementById('news-list');
  const side = document.getElementById('news-featured');
  try {
    const { data, error } = await sb
      .from('news')
      .select('*')
      .order('created_at', { ascending: false }); // bài mới nhất lên đầu
    if (error) throw error;

    box.innerHTML = data.length
      ? data.map(newsItemHtml).join('')
      : '<p>Chưa có bài viết nào.</p>';
    side.innerHTML = featuredHtml(data);
  } catch (err) {
    console.error(err);
    box.innerHTML = '<p>Không tải được tin tức. Vui lòng thử lại sau.</p>';
  }
}

loadNews();