/* =====================================================
   about.js - Hiển thị trang Giới thiệu từ Supabase
   - Đọc các khối của 2 phần: company (công ty), product (sản phẩm)
   - Khối chữ: tiêu đề + đoạn văn
   - Khối ảnh: 1 ảnh = ảnh lớn; nhiều ảnh = hàng ảnh nhỏ, bấm để xem từng ảnh
   - Hiệu ứng khi cuộn (công ty trượt từ trái, sản phẩm trượt từ phải)
   - [SỬA] Các hàm getBlocks, escapeHtml và tên bảng nay nằm trong supabase.js
     (phải nạp supabase.js trước file này, gioi-thieu.html đã làm đúng)
   ===================================================== */

/* ---------- Hiệu ứng khi cuộn ---------- */

// Bộ theo dõi: khi phần tử cuộn vào màn hình thì thêm class "da-hien" (chỉ 1 lần)
const hieuUngObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver(mucs => {
      mucs.forEach(m => {
        if (m.isIntersecting) {
          m.target.classList.add('da-hien');
          hieuUngObserver.unobserve(m.target);   // hiện rồi thì thôi theo dõi
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' })
  : null;   // trình duyệt quá cũ: không có hiệu ứng, hiện luôn

// Gắn hiệu ứng cho các khối trong 1 cột
// huong: 'tu-trai' (cột công ty) hoặc 'tu-phai' (cột sản phẩm)
function goiHieuUng(box, huong) {
  box.querySelectorAll('.block').forEach((el, i) => {
    el.classList.add('gt-an', huong);                              // trạng thái ẩn ban đầu
    el.style.setProperty('--tre', `${Math.min(i, 4) * 0.1}s`);     // các khối hiện lần lượt
  });
  theoDoiHieuUng();
}

// Bắt đầu theo dõi mọi phần tử có class gt-an (kể cả tiêu đề 2 cột trong HTML)
function theoDoiHieuUng() {
  document.querySelectorAll('.gt-an:not(.da-theo-doi)').forEach(el => {
    el.classList.add('da-theo-doi');                // đánh dấu để không theo dõi 2 lần
    if (hieuUngObserver) hieuUngObserver.observe(el);
    else el.classList.add('da-hien');
  });
}

/* ---------- Vẽ 1 khối ra HTML ---------- */

// Khối chữ: tách đoạn theo dòng trống, xuống dòng đơn thành <br>
function renderTextBlock(block) {
  const paragraphs = (block.content || '')
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');

  const title = block.title ? `<h3>${escapeHtml(block.title)}</h3>` : '';
  return `<article class="block block-text">${title}${paragraphs}</article>`;
}

// Khối ảnh: 1 ảnh -> lớn, nhiều ảnh -> hàng ảnh nhỏ
// data-gallery = id khối, data-index = vị trí ảnh (dùng cho phần xem phóng to)
function renderImageBlock(block) {
  const images = Array.isArray(block.images) ? block.images : [];
  if (images.length === 0) return '';

  const title = block.title ? `<h3>${escapeHtml(block.title)}</h3>` : '';
  const layout = images.length === 1 ? 'single' : 'multi';

  const imgs = images.map((url, i) => `
    <button type="button" class="gallery-item" data-gallery="${block.id}" data-index="${i}">
      <img src="${escapeHtml(url)}" alt="${escapeHtml(block.title || 'Hình ảnh')}" loading="lazy">
    </button>`).join('');

  return `<figure class="block block-image ${layout}">${title}<div class="gallery">${imgs}</div></figure>`;
}

/* ---------- Tải và hiển thị một phần ---------- */

// Lưu danh sách ảnh theo từng khối để mở khung xem phóng to
const galleries = {};

// huong: hướng trượt vào của cột này
async function loadSection(section, containerId, huong) {
  const box = document.getElementById(containerId);
  try {
    const blocks = await getBlocks(section);   // hàm nằm trong supabase.js

    if (blocks.length === 0) {
      box.innerHTML = '<p class="blocks-empty">Nội dung đang được cập nhật.</p>';
      return;
    }

    box.innerHTML = blocks.map(b => {
      if (b.type === 'image') {
        galleries[b.id] = Array.isArray(b.images) ? b.images : [];
        return renderImageBlock(b);
      }
      return renderTextBlock(b);
    }).join('');

    goiHieuUng(box, huong);   // gắn hiệu ứng sau khi vẽ xong
  } catch (err) {
    console.error(err);
    box.innerHTML = '<p class="blocks-empty">Không tải được nội dung. Vui lòng thử lại sau.</p>';
  }
}

/* ---------- Khung xem ảnh phóng to ---------- */

const lightbox = document.getElementById('lightbox');
const lbImg = document.getElementById('lb-img');
const lbCount = document.getElementById('lb-count');
let lbList = [];   // danh sách ảnh đang xem
let lbIndex = 0;   // vị trí ảnh đang xem

function openLightbox(list, index) {
  lbList = list;
  lbIndex = index;
  showLightboxImage();
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden'; // khóa cuộn trang phía sau
}

function closeLightbox() {
  lightbox.hidden = true;
  document.body.style.overflow = '';
}

function showLightboxImage() {
  lbImg.src = lbList[lbIndex];
  lbCount.textContent = lbList.length > 1 ? `${lbIndex + 1} / ${lbList.length}` : '';
  // Chỉ có 1 ảnh thì ẩn nút chuyển ảnh
  document.getElementById('lb-prev').hidden = lbList.length < 2;
  document.getElementById('lb-next').hidden = lbList.length < 2;
}

function stepLightbox(step) {
  lbIndex = (lbIndex + step + lbList.length) % lbList.length;
  showLightboxImage();
}

// Bấm vào ảnh trong trang -> mở khung xem
document.addEventListener('click', e => {
  const item = e.target.closest('.gallery-item');
  if (item) {
    openLightbox(galleries[item.dataset.gallery] || [], Number(item.dataset.index));
  }
});

document.getElementById('lb-close').addEventListener('click', closeLightbox);
document.getElementById('lb-prev').addEventListener('click', () => stepLightbox(-1));
document.getElementById('lb-next').addEventListener('click', () => stepLightbox(1));

// Bấm ra vùng tối bên ngoài ảnh cũng đóng
lightbox.addEventListener('click', e => {
  if (e.target === lightbox) closeLightbox();
});

// Phím tắt: Esc đóng, mũi tên trái/phải chuyển ảnh
document.addEventListener('keydown', e => {
  if (lightbox.hidden) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft' && lbList.length > 1) stepLightbox(-1);
  if (e.key === 'ArrowRight' && lbList.length > 1) stepLightbox(1);
});

/* ---------- Chạy khi mở trang ---------- */
theoDoiHieuUng();                                        // theo dõi tiêu đề 2 cột
loadSection('company', 'company-blocks', 'tu-trai');     // công ty: trượt từ trái
loadSection('product', 'product-blocks', 'tu-phai');     // sản phẩm: trượt từ phải