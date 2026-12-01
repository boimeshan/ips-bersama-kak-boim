const configured =
  window.SUPABASE_URL?.startsWith("https://") &&
  !window.SUPABASE_URL.includes("PASTE_") &&
  window.SUPABASE_ANON_KEY &&
  !window.SUPABASE_ANON_KEY.includes("PASTE_");

const db = configured
  ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY)
  : null;

// ID siswa diubah menjadi email internal untuk Supabase Auth.
// Alias email internal; siswa tetap login memakai ID. Confirm email harus OFF.
function studentEmail(id) {
  return id.trim().toLowerCase() + "@akun.ipsbersamakakboim.id";
}

function showMessage(el, msg, ok = false) {
  if (!el) return;
  el.textContent = msg;
  el.className = "message " + (ok ? "ok" : "");
}

function esc(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
}

async function getProfile() {
  if (!db) return null;

  const {
    data: { session },
    error: sessionError,
  } = await db.auth.getSession();

  if (sessionError || !session) return null;

  const { data, error } = await db
    .from("profiles")
    .select("id,full_name,class_name,semester,student_code,role")
    .eq("id", session.user.id)
    .single();

  if (error) {
    console.error("Gagal mengambil profil:", error.message);
    return null;
  }

  return data;
}
