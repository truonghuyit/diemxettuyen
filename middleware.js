// Vercel Routing Middleware: chỉ còn /api/track (gửi thông báo Telegram, cần TG_BOT_TOKEN, TG_CHAT_ID).
// Các trang là file HTML tĩnh, Vercel phục vụ trực tiếp.
export const config = { matcher: ['/api/track'] };

const EVENTS = {
  visit: 'Lượt truy cập mới',
  image: 'Có người tạo ảnh kết quả',
  nv: 'Có người lưu nguyện vọng',
  contact: 'Tin nhắn liên hệ mới',
  cutoff: 'Có người gửi điểm chuẩn 2027'
};
const FORMS = new Set(['contact', 'cutoff']);
const last = new Map();

export default async function middleware(request) {
  return track(request);
}

async function track(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const token = process.env.TG_BOT_TOKEN, chat = process.env.TG_CHAT_ID;
  let body = {};
  try { body = JSON.parse((await request.text()).slice(0, 4000)) || {}; } catch {}
  if (!token || !chat) return new Response(null, { status: 204 });
  const ev = Object.prototype.hasOwnProperty.call(EVENTS, body.e) ? body.e : null;
  if (!ev) return new Response(null, { status: 400 });

  const h = request.headers;
  const ip = String(h.get('x-forwarded-for') || '').split(',')[0].trim();
  const key = ip + ev, now = Date.now();
  const gap = FORMS.has(ev) ? 60000 : 15000;
  if (now - (last.get(key) || 0) < gap) return new Response(null, { status: FORMS.has(ev) ? 429 : 204 });
  last.set(key, now);
  if (last.size > 5000) last.clear();

  const dec = v => { try { return decodeURIComponent(v || ''); } catch { return ''; } };
  const city = dec(h.get('x-vercel-ip-city'));
  const country = h.get('x-vercel-ip-country') || '';
  const device = /iPhone|iPad|Android|Mobile/i.test(h.get('user-agent') || '') ? 'Điện thoại' : 'Máy tính';
  let from = 'Vào thẳng';
  try { if (body.r) from = new URL(String(body.r)).hostname.slice(0, 60); } catch {}
  if (body.r === 'qr') from = 'Mã QR trên ảnh kết quả';
  const score = typeof body.s === 'number' && body.s >= 0 && body.s <= 31 ? body.s.toFixed(2).replace('.', ',') : '';
  const time = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  const lines = [EVENTS[ev], 'Lúc: ' + time, 'Nơi: ' + ([city, country].filter(Boolean).join(', ') || 'không rõ'), 'Thiết bị: ' + device, 'Đến từ: ' + from];
  if (score && ev !== 'visit') lines.push('Mức điểm: ' + score);
  if (ev === 'contact') {
    const txt = v => String(v || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim();
    const msg = txt(body.t).slice(0, 1500);
    if (msg.length < 5) { last.delete(key); return new Response(null, { status: 400 }); }
    lines.splice(1, 0, 'Tên: ' + (txt(body.n).slice(0, 80) || 'không ghi'), 'Liên hệ lại: ' + (txt(body.m).slice(0, 120) || 'không ghi'), 'Nội dung:', msg, '');
  }  if (ev === 'cutoff') {
    const txt = v => String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim();
    const sch = txt(body.t).slice(0, 120), link = txt(body.l).slice(0, 300);
    if (sch.length < 2 || !/^https?:\/\//i.test(link)) { last.delete(key); return new Response(null, { status: 400 }); }
    lines.splice(1, 0, 'Trường: ' + sch, 'Ngành: ' + (txt(body.n).slice(0, 120) || 'cả trường'), 'Điểm chuẩn: ' + (txt(body.v).slice(0, 20) || 'không ghi'), 'Nguồn: ' + link, 'Người gửi: ' + (txt(body.a).slice(0, 80) || 'không ghi'), '');
  }


  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: lines.join('\n'), disable_web_page_preview: true })
    });
  } catch {}
  return new Response(null, { status: FORMS.has(ev) ? 200 : 204 });
}
