(async () => {
  const el = document.getElementById("teacherPanel");
  if (!db) {
    el.textContent = "Database belum dihubungkan.";
    return;
  }
  const p = await getProfile();
  if (!p || p.role !== "teacher") {
    el.innerHTML = "Akses ditolak. Halaman ini khusus guru.";
    return;
  }
  const { data, error } = await db
    .from("teacher_results")
    .select("*")
    .order("submitted_at", { ascending: false });
  if (error) {
    el.textContent = error.message;
    return;
  }
  el.innerHTML = `<h2>Halo, ${esc(p.full_name)}</h2><p>${data.length} pengumpulan ujian tercatat.</p><div class="tablewrap"><table><thead><tr><th>Nama siswa</th><th>Kelas</th><th>Semester</th><th>Ujian</th><th>Nilai</th><th>Waktu</th></tr></thead><tbody>${data.map((x) => `<tr><td>${esc(x.full_name)}</td><td>${esc(x.class_name)}</td><td>${esc(x.semester)}</td><td>${esc(x.exam_title)}</td><td><b>${x.score}</b></td><td>${new Date(x.submitted_at).toLocaleString("id-ID")}</td></tr>`).join("") || '<tr><td colspan="6">Belum ada hasil ujian.</td></tr>'}</tbody></table></div>`;
})();
