const reg = document.getElementById("registerForm");
const log = document.getElementById("loginForm");

// =====================================
// PENDAFTARAN SISWA
// =====================================

if (reg) {
  reg.addEventListener("submit", async (e) => {
    e.preventDefault();

    const m = document.getElementById("message");

    if (!db) {
      showMessage(m, "Database belum terhubung. Periksa config.js.");
      return;
    }

    const full_name = document.getElementById("name").value.trim();
    const class_name = document.getElementById("class").value.trim();
    const semester = document.getElementById("semester").value;
    const student_code = document
      .getElementById("studentId")
      .value.trim()
      .toLowerCase();

    const password = document.getElementById("password").value;
    const confirm = document.getElementById("confirm").value;

    if (!full_name || !class_name || !student_code) {
      showMessage(m, "Semua data wajib diisi.");
      return;
    }

    if (!/^[a-z0-9_-]{4,24}$/.test(student_code)) {
      showMessage(m, "ID harus 4–24 karakter, huruf kecil, angka, _ atau -.");
      return;
    }

    if (password.length < 8) {
      showMessage(m, "Password minimal 8 karakter.");
      return;
    }

    if (password !== confirm) {
      showMessage(m, "Password dan ulangi password tidak sama.");
      return;
    }

    showMessage(m, "Sedang membuat akun...");

    const submitButton = reg.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
      const { data, error } = await db.auth.signUp({
        email: studentEmail(student_code),
        password,
        options: {
          data: {
            full_name,
            class_name,
            semester,
            student_code,
          },
        },
      });

      if (error) {
        console.error("Pendaftaran gagal:", error);

        const msg = error.message || "Kesalahan tidak diketahui.";

        if (/already registered|already exists|duplicate|unique/i.test(msg)) {
          showMessage(m, "ID tersebut sudah digunakan. Pilih ID lain.");
        } else {
          // Sementara tampilkan error asli untuk proses pemeriksaan.
          showMessage(m, "Pendaftaran gagal: " + msg);
        }

        return;
      }

      if (data.session) {
        showMessage(
          m,
          "Pendaftaran berhasil! Mengarahkan ke halaman ujian...",
          true,
        );

        setTimeout(() => {
          location.href = "ujian.html";
        }, 1000);
      } else {
        showMessage(
          m,
          "Akun dibuat, tetapi belum login. Periksa pengaturan Confirm email di Supabase.",
          true,
        );
      }
    } catch (err) {
      console.error("Kesalahan pendaftaran:", err);
      showMessage(m, "Terjadi kesalahan koneksi: " + (err.message || err));
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

// =====================================
// LOGIN SISWA / GURU
// =====================================

if (log) {
  log.addEventListener("submit", async (e) => {
    e.preventDefault();

    const m = document.getElementById("message");

    if (!db) {
      showMessage(m, "Database belum terhubung. Periksa config.js.");
      return;
    }

    const id = document.getElementById("studentId").value.trim().toLowerCase();

    const password = document.getElementById("password").value;

    if (!/^[a-z0-9_-]{4,24}$/.test(id)) {
      showMessage(m, "Format ID tidak valid.");
      return;
    }

    if (!password) {
      showMessage(m, "Masukkan password.");
      return;
    }

    showMessage(m, "Sedang masuk...");

    const submitButton = log.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: studentEmail(id),
        password,
      });

      if (error) {
        showMessage(m, "Login gagal: " + error.message);
        return;
      }

      const profile = await getProfile();

      if (!profile) {
        await db.auth.signOut();

        showMessage(m, "Profil belum ditemukan. Hubungi guru.");
        return;
      }

      showMessage(m, "Login berhasil. Mengarahkan...", true);

      setTimeout(() => {
        if (profile.role === "teacher") {
          location.href = "guru.html";
        } else {
          location.href = "ujian.html";
        }
      }, 500);
    } catch (err) {
      console.error("Kesalahan login:", err);
      showMessage(m, "Terjadi kesalahan koneksi: " + (err.message || err));
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}
