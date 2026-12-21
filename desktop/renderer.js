const $ = id => document.getElementById(id);
let lastVideo = null;
const effects = await window.clipsMotion.effects();

function loadEffects() {
  $('effect').innerHTML = effects.map(([id, name]) => '<option value="' + id + '">' + name + '</option>').join('');
  $('effectGrid').innerHTML = effects.map(([id, name]) => '<button class="effect-card" data-effect="' + id + '"><span>✦</span><b>' + name + '</b><small>' + id + '</small></button>').join('');
  document.querySelectorAll('.effect-card').forEach(button => button.addEventListener('click', () => {
    $('effect').value = button.dataset.effect;
    document.querySelectorAll('.effect-card').forEach(item => item.classList.remove('selected'));
    button.classList.add('selected');
  }));
}

function updatePreview() {
  $('previewText').textContent = $('text').value || 'CLIPS MOTION';
  $('previewSub').textContent = $('sub').value;
  $('previewText').style.color = $('color').value;
}
['text', 'sub', 'color'].forEach(id => $(id).addEventListener('input', updatePreview));

$('pickLogo').addEventListener('click', async () => {
  $('logo').value = await window.clipsMotion.pickAsset('image') || '';
});

$('render').addEventListener('click', async () => {
  $('render').disabled = true;
  $('openOutput').disabled = true;
  $('sendResolve').disabled = true;
  $('status').textContent = 'יוצר את האפקט... תהליך הרינדור עשוי לקחת זמן.';
  $('renderedVideo').hidden = true;
  $('renderedVideo').removeAttribute('src');
  $('previewStage').hidden = false;
  try {
    const result = await window.clipsMotion.renderEffect({
      effect: $('effect').value,
      text: $('text').value,
      sub: $('sub').value,
      size: $('size').value,
      color: $('color').value,
      logo: $('logo').value
    });
    $('status').textContent = result.log || '';
    lastVideo = result.video || null;
    if (lastVideo && result.videoUrl) {
      $('renderedVideo').src = result.videoUrl;
      $('renderedVideo').hidden = false;
      $('previewStage').hidden = true;
      $('openOutput').disabled = false;
      $('sendResolve').disabled = false;
      $('status').textContent += '\nהסרטון נוצר בהצלחה ונשמר בתיקיית CLIPS MOTION.';
    } else if (result.ok) {
      $('status').textContent += '\nהרינדור הסתיים, אבל לא נמצא קובץ MP4 בפלט.';
    }
  } catch (error) {
    $('status').textContent = 'אירעה שגיאה בזמן יצירת האפקט: ' + error.message;
  } finally {
    $('render').disabled = false;
  }
});

$('openOutput').addEventListener('click', () => window.clipsMotion.openVideo(lastVideo));
$('sendResolve').addEventListener('click', async () => {
  $('sendResolve').disabled = true;
  $('status').textContent = 'מנסה להעביר ל־DaVinci Resolve...';
  try {
    const result = await window.clipsMotion.importResolve(lastVideo);
    $('status').textContent = result.log || '';
  } catch (error) {
    $('status').textContent = 'לא הצלחנו להתחבר ל־DaVinci Resolve: ' + error.message;
  } finally {
    $('sendResolve').disabled = false;
  }
});
$('showEffects').addEventListener('click', () => $('library').scrollIntoView({ behavior: 'smooth' }));
$('showHelp').addEventListener('click', () => alert('ליצירת סרטונים יש להתקין את רכיבי מנוע Motion Clips ואת FFmpeg/Chromium. להעברה ל־DaVinci Resolve יש לפתוח פרויקט, לאפשר גישת Scripting ולהתקין את מודול הסקריפטים של Blackmagic.'));
loadEffects();
updatePreview();
