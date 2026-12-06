/* =====================================================
   supabase.js - Kết nối Supabase + các hàm dùng chung
   Nạp file này SAU thư viện supabase-js, TRƯỚC admin-news.js / tin-tuc.js
   ===================================================== */

// Địa chỉ dự án Supabase của bạn
const SUPABASE_URL = 'https://qeclonrncexgcznraplr.supabase.co';

// Khóa công khai (publishable key), an toàn khi đặt trong code trình duyệt
const SUPABASE_ANON_KEY = 'sb_publishable_iLpwS57xuhz_XNiixuwMmw_jn-c5ht_';

// Tạo client kết nối; các file khác gọi qua biến "sb"
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Chống chèn HTML: đổi ký tự đặc biệt thành mã an toàn
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')   // ký tự &
    .replace(/</g, '&lt;')    // ký tự <
    .replace(/>/g, '&gt;')    // ký tự >
    .replace(/"/g, '&quot;')  // dấu nháy kép
    .replace(/'/g, '&#39;');  // dấu nháy đơn
}

// Tải 1 ảnh lên kho "images", trả về link công khai của ảnh
async function uploadImage(file) {
  // Tên file duy nhất: thời gian + chuỗi ngẫu nhiên + đuôi file gốc
  const ext = file.name.split('.').pop();
  const path = `news/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  // Đẩy file lên Storage, lỗi thì ném ra để nơi gọi bắt
  const { error } = await sb.storage.from('images').upload(path, file);
  if (error) throw error;

  // Lấy link công khai để lưu vào cột image_url
  const { data } = sb.storage.from('images').getPublicUrl(path);
  return data.publicUrl;
}

/* =====================================================
   [MỚI] Các hàm thao tác bảng "blocks" (trang Giới thiệu)
   Dùng cho admin-about.js và about.js
   ===================================================== */

const BLOCKS_TABLE = 'blocks';   // tên bảng chứa các khối nội dung

// Lấy các khối của 1 phần ('company' hoặc 'product'), xếp theo thứ tự
async function getBlocks(section) {
  const { data, error } = await sb
    .from(BLOCKS_TABLE)
    .select('*')
    .eq('section', section)                       // chỉ lấy đúng phần cần
    .order('sort_order', { ascending: true });    // xếp theo thứ tự hiển thị
  if (error) throw error;                         // lỗi thì ném ra cho nơi gọi bắt
  return data || [];                              // không có dữ liệu thì trả mảng rỗng
}

// Thêm 1 khối mới ('text' hoặc 'image') vào cuối phần, trả về khối vừa tạo
async function addBlock(section, type, sortOrder) {
  const { data, error } = await sb
    .from(BLOCKS_TABLE)
    .insert({
      section,                                    // thuộc phần nào
      type,                                       // loại khối: text / image
      title: '',                                  // tiêu đề trống, admin nhập sau
      content: type === 'text' ? '' : null,       // khối chữ có nội dung
      images: type === 'image' ? [] : null,       // khối ảnh có danh sách ảnh
      sort_order: sortOrder                       // vị trí hiển thị
    })
    .select()                                     // lấy lại dòng vừa tạo (có id)
    .single();
  if (error) throw error;
  return data;
}

// Cập nhật 1 số trường của khối (ví dụ title, content, images, sort_order)
async function updateBlock(id, fields) {
  const { error } = await sb.from(BLOCKS_TABLE).update(fields).eq('id', id);
  if (error) throw error;
}

// Xóa 1 khối
async function deleteBlock(id) {
  const { error } = await sb.from(BLOCKS_TABLE).delete().eq('id', id);
  if (error) throw error;
}