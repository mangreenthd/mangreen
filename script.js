/* ==========================================================
   MANGREEN - script.js (dùng chung cho mọi trang)
   ========================================================== */

/* ---- 1. Danh sách trang: thêm/sửa menu chỉ cần sửa ở đây ---- */
const TRANG = [
  ["index.html", "Trang chủ"],
  ["san-pham.html", "Sản phẩm"],
  ["gioi-thieu.html", "Giới thiệu"],
  ["tin-tuc.html", "Tin tức"],
  ["lien-he.html", "Liên hệ"],
  ["admin.html", "Admin"],
];

/* ---- 2. Kho dữ liệu: mỗi loại lưu một khóa trong localStorage ---- */
const KHOA_LUU = "mangreen_products";   // sản phẩm
const KHOA_TIN = "mangreen_news";       // tin tức
const KHOA_LIEN_HE = "mangreen_contact"; // thông tin liên hệ
const KHOA_TIN_NHAN = "mangreen_messages"; // tin nhắn khách gửi

/* Dữ liệu mẫu: dùng khi chưa có gì được lưu */
const SAN_PHAM_MAU = [
  { ten: "Ống hút tre", gia: 35000, mota: "Bộ 10 ống hút tre, kèm cọ rửa.", icon: "🎋" },
  { ten: "Túi vải canvas", gia: 59000, mota: "Túi vải dày, đựng được 10 kg.", icon: "👜" },
  { ten: "Bình giữ nhiệt", gia: 189000, mota: "Giữ nóng 12 giờ, lạnh 24 giờ.", icon: "🧴" },
  { ten: "Hộp cơm lúa mạch", gia: 99000, mota: "Chịu nhiệt, dùng được lò vi sóng.", icon: "🍱" },
  { ten: "Bàn chải tre", gia: 29000, mota: "Cán tre, lông mềm, phân hủy được.", icon: "🪥" },
];
const TIN_TUC_MAU = [];
const LIEN_HE_MAU = {
  sdt: "0900 000 000", email: "lienhe@mangreen.vn",
  zalo: "#", facebook: "#", diachi: "", giolam: "",
};

/* Đọc / ghi chung cho mọi loại dữ liệu */
function docKho(khoa, macDinh) {
  try {
    const v = JSON.parse(localStorage.getItem(khoa));
    if (v === null) return macDinh;
    // Nếu mặc định là mảng thì dữ liệu đọc ra cũng phải là mảng
    return Array.isArray(macDinh) && !Array.isArray(v) ? macDinh : v;
  } catch { return macDinh; }
}
function ghiKho(khoa, giaTri) { localStorage.setItem(khoa, JSON.stringify(giaTri)); }

const layDanhSach = () => docKho(KHOA_LUU, SAN_PHAM_MAU);
const luuDanhSach = ds => ghiKho(KHOA_LUU, ds);
const layTinTuc = () => docKho(KHOA_TIN, TIN_TUC_MAU);
const luuTinTuc = ds => ghiKho(KHOA_TIN, ds);
const layLienHe = () => ({ ...LIEN_HE_MAU, ...docKho(KHOA_LIEN_HE, {}) });
const luuLienHe = o => ghiKho(KHOA_LIEN_HE, o);
const layTinNhan = () => docKho(KHOA_TIN_NHAN, []);
const luuTinNhan = ds => ghiKho(KHOA_TIN_NHAN, ds);

/* Chống chèn mã HTML từ dữ liệu nhập */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const dinhDangGia = n => Number(n).toLocaleString("vi-VN") + "đ";
const dinhDangNgay = s => s ? s.split("-").reverse().join("/") : ""; // 2026-12-05 -> 05/12/2026

/* ---- 3. Vẽ thanh liên hệ + menu + footer vào mọi trang ---- */
function veKhungTrang() {
  const hienTai = location.pathname.split("/").pop() || "index.html";
  const lh = layLienHe();

  const header = document.getElementById("site-header");
  if (header) {
    header.innerHTML = `
      <div class="topbar"><div class="khung">
        <span>📞 ${esc(lh.sdt)} &nbsp; ✉️ ${esc(lh.email)}</span>
        <span><a href="${esc(lh.zalo)}">Zalo</a> · <a href="${esc(lh.facebook)}">Facebook</a></span>
      </div></div>
      <header class="header"><div class="khung">
        <a class="logo" href="index.html">Mangreen</a>
        <nav class="menu">
          ${TRANG.map(([link, ten]) =>
            `<a href="${link}" class="${link === hienTai ? "dang-chon" : ""}">${ten}</a>`).join("")}
        </nav>
      </div></header>`;
  }

  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.innerHTML = `<footer class="footer"><div class="khung">
      © ${new Date().getFullYear()} Mangreen. Sản phẩm bền hơn, bớt rác hơn mỗi ngày.
    </div></footer>`;
  }
}

/* ---- 4. Hiển thị sản phẩm: thẻ có id="danh-sach-san-pham" ---- */
/* data-gioi-han="3" => chỉ hiện 3 sản phẩm đầu (dùng ở trang chủ) */
function veSanPham() {
  const o = document.getElementById("danh-sach-san-pham");
  if (!o) return;
  const gioiHan = Number(o.dataset.gioiHan) || undefined;
  o.innerHTML = layDanhSach().slice(0, gioiHan).map(sp => `
    <article class="the">
      <div class="anh">${esc(sp.icon || "🌿")}</div>
      <div class="noi-dung">
        <h3>${esc(sp.ten)}</h3>
        <p>${esc(sp.mota)}</p>
        <span class="gia">${dinhDangGia(sp.gia)}</span>
        <a class="nut nut-xanh" href="lien-he.html">Đặt mua</a>
      </div>
    </article>`).join("") || "<p>Chưa có sản phẩm.</p>";
}

/* ---- 5. Hiển thị tin tức: thẻ có id="danh-sach-tin-tuc" ---- */
/* data-gioi-han="3" => chỉ hiện 3 bài mới nhất. Bài mới nhất nằm trên cùng */
function veTinTuc() {
  const o = document.getElementById("danh-sach-tin-tuc");
  if (!o) return;
  const gioiHan = Number(o.dataset.gioiHan) || undefined;
  const ds = layTinTuc().slice().sort((a, b) => String(b.ngay).localeCompare(String(a.ngay)));
  o.innerHTML = ds.slice(0, gioiHan).map(t => `
    <article class="the">
      <div class="noi-dung">
        <h3>${esc(t.tieude)}</h3>
        <small>${esc(dinhDangNgay(t.ngay))}</small>
        <p>${esc(t.tomtat)}</p>
        ${t.noidung ? `<details><summary>Đọc tiếp</summary><p style="white-space:pre-line">${esc(t.noidung)}</p></details>` : ""}
      </div>
    </article>`).join("") || "<p>Chưa có bài viết.</p>";
}

/* ---- 6. Điền thông tin liên hệ vào trang Liên hệ ---- */
/* Trong lien-he.html, gắn data-lien-he vào thẻ cần điền, ví dụ:
   <span data-lien-he="sdt"></span>  <a data-lien-he="email"></a>
   Các khóa: sdt, email, zalo, facebook, diachi, giolam */
function dienLienHe() {
  const lh = layLienHe();
  document.querySelectorAll("[data-lien-he]").forEach(el => {
    const k = el.dataset.lienHe;
    const v = lh[k] || "";
    el.textContent = v;
    if (el.tagName === "A") {
      el.href = k === "sdt" ? "tel:" + v.replace(/\s/g, "")
              : k === "email" ? "mailto:" + v : v;
    }
  });
}

/* ---- 7. Banner chạy tự động (trang chủ) ---- */
function chayBanner() {
  const slides = document.querySelectorAll(".slide");
  const cham = document.getElementById("cham");
  if (!slides.length || !cham) return;
  let vt = 0, hen;

  cham.innerHTML = [...slides].map((_, i) => `<button aria-label="Slide ${i + 1}"></button>`).join("");
  const nut = cham.querySelectorAll("button");

  function chon(i) {
    vt = i;
    slides.forEach((s, k) => s.classList.toggle("hien", k === i));
    nut.forEach((n, k) => n.classList.toggle("hien", k === i));
  }
  function batDau() { clearInterval(hen); hen = setInterval(() => chon((vt + 1) % slides.length), 5000); }

  nut.forEach((n, i) => n.addEventListener("click", () => { chon(i); batDau(); }));
  chon(0); batDau();
}

/* ---- 8. Form liên hệ: lưu tin nhắn để Admin đọc ---- */
/* Lưu mọi ô trong form (theo thuộc tính name), nên đặt tên ô là: ten, email, sdt, noidung... */
function formLienHe() {
  const f = document.getElementById("form-lien-he");
  if (!f) return;
  f.addEventListener("submit", e => {
    e.preventDefault();
    const tin = Object.fromEntries(new FormData(f));
    tin.thoigian = new Date().toISOString();
    const ds = layTinNhan();
    ds.push(tin);
    luuTinNhan(ds);

    const tb = document.getElementById("tb-lien-he");
    tb.textContent = "Đã nhận thông tin. Mangreen sẽ phản hồi trong 24 giờ.";
    tb.classList.add("hien");
    f.reset();
  });
}

/* ==========================================================
   9. TRANG ADMIN
   ========================================================== */

/* Chuyển tab */
function adminTab() {
  const thanh = document.getElementById("tab-thanh");
  if (!thanh) return;
  thanh.addEventListener("click", e => {
    const nut = e.target.closest("[data-tab]");
    if (!nut) return;
    thanh.querySelectorAll(".tab").forEach(t => t.classList.toggle("dang-chon", t === nut));
    document.querySelectorAll(".tab-noi-dung").forEach(p =>
      p.classList.toggle("hien", p.id === nut.dataset.tab));
  });
}

/* Bộ quản lý danh sách dùng chung (thêm / sửa / xóa) cho Sản phẩm và Tin tức
   - form: id form nhập liệu   - ds: id khung hiển thị danh sách
   - lay/luu: hàm đọc/ghi      - chuan: biến dữ liệu form thành đối tượng lưu
   - dong: vẽ nội dung một dòng trong danh sách */
function quanLyDanhSach({ form, ds, lay, luu, chuan, dong }) {
  const f = document.getElementById(form);
  const khung = document.getElementById(ds);
  if (!f || !khung) return;
  const nutLuu = f.querySelector('[type="submit"]');
  const nutHuy = f.querySelector("[data-huy]");
  const nhanThem = nutLuu.textContent;

  // Thoát chế độ sửa, trả form về trạng thái thêm mới
  function thoatSua() {
    delete f.dataset.sua;
    f.reset();
    nutLuu.textContent = nhanThem;
    nutHuy.hidden = true;
  }

  function ve() {
    khung.innerHTML = lay().map((x, i) => `
      <div class="dong-admin">
        <span>${dong(x)}</span>
        <span class="hang-nut">
          <button class="nut nut-xam" data-sua="${i}">Sửa</button>
          <button class="nut nut-do" data-xoa="${i}">Xóa</button>
        </span>
      </div>`).join("") || "<p>Chưa có mục nào.</p>";
  }

  f.addEventListener("submit", e => {
    e.preventDefault();
    const moi = chuan(Object.fromEntries(new FormData(f)));
    const danhSach = lay();
    if (f.dataset.sua !== undefined) danhSach[Number(f.dataset.sua)] = moi; // đang sửa: ghi đè
    else danhSach.push(moi);                                                // thêm mới
    luu(danhSach);
    thoatSua(); ve();
  });

  khung.addEventListener("click", e => {
    const nut = e.target.closest("button");
    if (!nut) return;
    const danhSach = lay();

    if (nut.dataset.xoa !== undefined) {
      if (!confirm("Xóa mục này?")) return;
      danhSach.splice(Number(nut.dataset.xoa), 1);
      luu(danhSach); thoatSua(); ve();
    }
    if (nut.dataset.sua !== undefined) {
      const i = Number(nut.dataset.sua);
      // Đổ dữ liệu cũ vào form để sửa
      Object.entries(danhSach[i]).forEach(([k, v]) => { if (f.elements[k]) f.elements[k].value = v; });
      f.dataset.sua = i;
      nutLuu.textContent = "Lưu thay đổi";
      nutHuy.hidden = false;
      f.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  nutHuy.addEventListener("click", thoatSua);
  ve();
}

/* Tab Thông tin liên hệ */
function adminLienHe() {
  const f = document.getElementById("form-thong-tin");
  if (!f) return;
  const lh = layLienHe();
  Object.keys(lh).forEach(k => { if (f.elements[k]) f.elements[k].value = lh[k]; });

  f.addEventListener("submit", e => {
    e.preventDefault();
    luuLienHe(Object.fromEntries(new FormData(f)));
    const tb = document.getElementById("tb-thong-tin");
    tb.classList.add("hien");
    setTimeout(() => tb.classList.remove("hien"), 2500);
  });
}

/* Tab Tin nhắn khách gửi (mới nhất ở trên) */
function adminTinNhan() {
  const khung = document.getElementById("admin-tin-nhan");
  if (!khung) return;
  const dem = document.getElementById("dem-tin-nhan");

  function ve() {
    const ds = layTinNhan();
    dem.textContent = ds.length || "";
    khung.innerHTML = ds.map((m, i) => {
      const gio = m.thoigian ? new Date(m.thoigian).toLocaleString("vi-VN") : "";
      const chiTiet = Object.entries(m).filter(([k]) => k !== "thoigian")
        .map(([k, v]) => `<div><strong>${esc(k)}:</strong> ${esc(v)}</div>`).join("");
      return `<div class="dong-admin">
        <span><small>${esc(gio)}</small>${chiTiet}</span>
        <button class="nut nut-do" data-xoa="${i}">Xóa</button>
      </div>`;
    }).reverse().join("") || "<p>Chưa có tin nhắn.</p>";
  }

  khung.addEventListener("click", e => {
    const nut = e.target.closest("[data-xoa]");
    if (!nut || !confirm("Xóa tin nhắn này?")) return;
    const ds = layTinNhan();
    ds.splice(Number(nut.dataset.xoa), 1);
    luuTinNhan(ds); ve();
  });
  ve();
}

function trangAdmin() {
  if (!document.getElementById("tab-thanh")) return;
  adminTab();

  quanLyDanhSach({
    form: "form-san-pham", ds: "admin-ds", lay: layDanhSach, luu: luuDanhSach,
    chuan: d => ({ ten: d.ten, gia: Number(d.gia), mota: d.mota, icon: d.icon || "🌿" }),
    dong: sp => `${esc(sp.icon || "🌿")} <strong>${esc(sp.ten)}</strong> - ${dinhDangGia(sp.gia)}`,
  });

  quanLyDanhSach({
    form: "form-tin-tuc", ds: "admin-tin-ds", lay: layTinTuc, luu: luuTinTuc,
    chuan: d => ({ tieude: d.tieude, ngay: d.ngay, tomtat: d.tomtat, noidung: d.noidung }),
    dong: t => `<strong>${esc(t.tieude)}</strong> <small>(${esc(dinhDangNgay(t.ngay))})</small>`,
  });

  adminLienHe();
  adminTinNhan();
}

/* ---- 10. Chạy khi trang tải xong ---- */
document.addEventListener("DOMContentLoaded", () => {
  veKhungTrang(); veSanPham(); veTinTuc(); dienLienHe();
  chayBanner(); formLienHe(); trangAdmin();
});
