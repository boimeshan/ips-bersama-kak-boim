// Quiz satu soal per layar. Kunci jawaban TIDAK dikirim ke browser.
(async()=>{
 const panel=document.getElementById('examPanel');
 const area=document.getElementById('examArea');
 if(typeof db==='undefined'||!db){ panel.insertAdjacentHTML('beforeend','<p class="warn">Database belum terhubung. Periksa config.js dan common.js.</p>'); return; }
 const {data:{session}}=await db.auth.getSession();
 if(!session){ panel.innerHTML='<div class="quiz-empty"><h2>Masuk dulu untuk mengikuti ujian</h2><p>Gunakan ID siswa dan password yang sudah didaftarkan.</p><a class="btn primary" href="login.html">Masuk</a> <a class="btn outline" href="daftar.html">Daftar siswa</a></div>'; return; }
 const profile=await getProfile();
 if(!profile){panel.textContent='Profil siswa tidak ditemukan.';return;}
 if(profile.role==='teacher'){panel.innerHTML='<h2>Mode guru</h2><p>Gunakan dashboard guru untuk melihat hasil ujian.</p><a class="btn primary" href="guru.html">Dashboard guru</a>';return;}
 const title='Ujian Analisis IPS Bersama Kak Boim — 50 Soal';
 const {data:exams,error:e1}=await db.from('exams').select('id,title,description,duration_minutes').eq('title',title).eq('is_published',true).limit(1);
 if(e1){panel.innerHTML='<p class="warn">Gagal memuat ujian: '+esc(e1.message)+'</p>';return;}
 if(!exams?.length){panel.innerHTML='<div class="quiz-empty"><h2>Ujian belum tersedia</h2><p>Guru perlu menjalankan bank_soal_50.sql di Supabase SQL Editor terlebih dahulu.</p></div>';return;}
 const exam=exams[0];
 const {data:done}=await db.rpc('get_my_attempted_exams');
 if((done||[]).some(x=>x.exam_id===exam.id)){panel.innerHTML='<div class="quiz-empty"><div class="quiz-symbol">✓</div><h2>Ujian sudah dikirim</h2><p>Jawabanmu sudah tercatat. Nilai hanya dapat dilihat guru.</p></div>';return;}
 const {data:questions,error:e2}=await db.rpc('get_exam_questions',{p_exam_id:exam.id});
 if(e2||!questions?.length){panel.innerHTML='<p class="warn">Soal belum dapat dimuat. '+esc(e2?.message||'Periksa apakah bank soal sudah dimasukkan.')+'</p>';return;}
 let index=0,locked=false,saving=false,timeoutPending=false,submitting=false,left=(exam.duration_minutes||75)*60;
 panel.classList.add('hidden'); area.classList.remove('hidden'); area.innerHTML='<section class="quiz-shell"><div class="quiz-top"><div><span class="quiz-kicker">IPS BERSAMA KAK BOIM</span><div class="quiz-name">Ujian Analisis IPS</div></div><div class="quiz-timer">SISA WAKTU <b id="quizTimer">--:--</b></div></div><div class="quiz-progress"><div class="quiz-progress-fill" id="quizProgress"></div></div><div class="quiz-meta"><span id="quizCount">SOAL 1 DARI 50</span><span id="quizTopic"></span></div><article class="quiz-question-card"><div class="quiz-number" id="quizNumber">01</div><h1 id="quizQuestion"></h1><div class="quiz-options" id="quizOptions"></div><div id="quizFeedback" class="quiz-feedback" aria-live="polite"></div></article><div class="quiz-footer"><span class="quiz-no-back">← Tidak dapat kembali ke soal sebelumnya</span><button id="quizNext" class="btn primary" disabled>Jawab dulu</button></div></section>';
 const $=id=>document.getElementById(id);
 const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 function render(){
   const q=questions[index]; locked=false;
   $('quizCount').textContent=`SOAL ${index+1} DARI ${questions.length}`;
   $('quizTopic').textContent=q.question_text.startsWith('[')?(q.question_text.match(/^\[([^\]]+)\]/)?.[1]||'Materi IPS'):'Materi IPS';
   $('quizNumber').textContent=String(index+1).padStart(2,'0');
   $('quizQuestion').textContent=q.question_text.replace(/^\[[^\]]+\]\s*/,'');
   $('quizProgress').style.width=((index)/questions.length*100)+'%';
   $('quizFeedback').textContent=''; $('quizFeedback').className='quiz-feedback';
   $('quizNext').disabled=true; $('quizNext').textContent='Pilih jawaban';
   $('quizOptions').innerHTML=(q.options||[]).map((o,i)=>`<button type="button" class="quiz-option" data-choice="${i}"><span class="option-letter">${'ABCD'[i]}</span><span>${esc(o)}</span><span class="option-mark"></span></button>`).join('');
   $('quizOptions').querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>choose(Number(b.dataset.choice))));
 }
 async function choose(choice){
   if(locked)return;
   const buttons=[...$('quizOptions').querySelectorAll('[data-choice]')];
   buttons.forEach(b=>b.disabled=true);
   saving=true;
   $('quizFeedback').textContent='Menyimpan pilihan...'; $('quizFeedback').className='quiz-feedback';
   const {error}=await db.rpc('record_exam_answer',{p_exam_id:exam.id,p_question_id:questions[index].id,p_selected_option:choice});
   saving=false;
   if(error){
     buttons.forEach(b=>b.disabled=false);
     $('quizFeedback').textContent='Pilihan belum tersimpan. Periksa koneksi lalu coba kembali.';
     $('quizFeedback').className='quiz-feedback wrong';
     if(timeoutPending) submit();
     return;
   }
   locked=true;
   buttons.forEach(b=>{if(Number(b.dataset.choice)===choice)b.classList.add('selected');});
   $('quizFeedback').textContent='Jawaban tersimpan dan terkunci. Lanjutkan ke soal berikutnya.';
   $('quizFeedback').className='quiz-feedback answered';
   $('quizNext').disabled=false;
   $('quizNext').textContent=index===questions.length-1?'Kirim jawaban':'Soal berikutnya →';
   if(timeoutPending) submit();
 }
 async function submit(){
   if(submitting) return;
   if(saving){timeoutPending=true;return;}
   submitting=true;
   $('quizNext').disabled=true; $('quizNext').textContent='Mengirim...';
   const {error}=await db.rpc('submit_exam',{p_exam_id:exam.id,p_answers:[]});
   if(error){submitting=false;$('quizFeedback').textContent='Pengiriman gagal: '+error.message;$('quizFeedback').className='quiz-feedback wrong';$('quizNext').disabled=false;$('quizNext').textContent='Coba kirim lagi';return;}
   area.innerHTML='<section class="quiz-finish"><div class="quiz-finish-icon">✓</div><span class="quiz-kicker">PENGUMPULAN BERHASIL</span><h1>Terima kasih!</h1><p>Jawaban ujianmu sudah berhasil dikirim.</p><p class="quiz-private">Hasil penilaian hanya dapat dilihat oleh guru.</p><a class="btn primary" href="index.html">Kembali ke beranda</a></section>';
 }
 $('quizNext').addEventListener('click',()=>{if(!locked)return;if(index<questions.length-1){index++;render();}else submit();});
 render(); $('quizTimer').textContent=fmt(left);
 const timer=setInterval(()=>{left--;const el=$('quizTimer');if(el)el.textContent=fmt(Math.max(0,left));if(left<=0){clearInterval(timer);submit();}},1000);
})();
