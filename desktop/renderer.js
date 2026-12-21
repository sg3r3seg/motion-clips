const $ = id => document.getElementById(id);
let lastVideo = null;
const effects = await window.clipsMotion.effects();
function loadEffects(){
  $('effect').innerHTML = effects.map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('');
  $('effectGrid').innerHTML = effects.map(([id,name])=>'<button class="effect-card" data-effect="'+id+'"><span>✦</span><b>'+name+'</b><small>'+id+'</small></button>').join('');
  document.querySelectorAll('.effect-card').forEach(b=>b.addEventListener('click',()=>{$('effect').value=b.dataset.effect;document.querySelectorAll('.effect-card').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');}));
}
function updatePreview(){ $('previewText').innerHTML = ($('text').value||'CLIPS MOTION').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/\n/g,'<br>'); $('previewSub').textContent=$('sub').value; $('previewText').style.color=$('color').value; }
['text','sub','color'].forEach(id=>$(id).addEventListener('input',updatePreview));
$('pickLogo').addEventListener('click',async()=>{$('logo').value=await window.clipsMotion.pickAsset('image')||'';});
$('render').addEventListener('click',async()=>{
  $('render').disabled=true;$('status').textContent='יוצר את האפקט... תהליך הרינדור עשוי לקחת זמן.';
  const result=await window.clipsMotion.renderEffect({effect:$('effect').value,text:$('text').value,sub:$('sub').value,size:$('size').value,color:$('color').value,logo:$('logo').value});
  $('render').disabled=false;$('status').textContent=result.log||'';
  lastVideo=result.video||null;$('openOutput').disabled=!lastVideo;$('sendResolve').disabled=!lastVideo;
  if(lastVideo)$('status').textContent+='\nנוצר קובץ: '+lastVideo;
});
$('openOutput').addEventListener('click',()=>window.clipsMotion.openVideo(lastVideo));
$('sendResolve').addEventListener('click',async()=>{$('sendResolve').disabled=true;$('status').textContent='מנסה להעביר ל־DaVinci Resolve...';const r=await window.clipsMotion.importResolve(lastVideo);$('status').textContent=r.log||'';$('sendResolve').disabled=false;});
$('showEffects').addEventListener('click',()=>$('library').scrollIntoView({behavior:'smooth'}));
$('showHelp').addEventListener('click',()=>alert('יש להתקין Node.js, FFmpeg ותלויות Motion Clips. יש לפתוח את DaVinci Resolve ולאפשר גישת Scripting כדי להעביר קליפים ישירות לפרויקט.'));
loadEffects();updatePreview();