const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const CLI = path.join(ROOT, 'scripts', 'cli.js');
const BRIDGE = path.join(ROOT, 'davinci-resolve', 'scripts', 'import_to_resolve.py');
const EFFECTS = [
  ['3d-title','כותרת תלת־ממד'],['boss-entrance','כניסת בוס'],['cinematic-transition','מעבר קולנועי'],
  ['gaming-intro','פתיח גיימינג'],['glitch','גליץ׳'],['hud','ממשק HUD'],['intro-cinematic','פתיח קולנועי'],
  ['kinetic','טיפוגרפיה בתנועה'],['live-poll','סקר בשידור חי'],['logo-reveal','חשיפת לוגו'],
  ['lower-third','כותרת תחתונה'],['lucky-wheel','גלגל מזל'],['motion-bg','רקע בתנועה'],['neon','ניאון'],
  ['new-follower','התראה על עוקב חדש'],['particles','חלקיקים'],['subscribe','הרשמה לערוץ'],
  ['text-animation','אנימציית טקסט'],['tiktok-transition','מעבר טיקטוק']
];
let win;
function createWindow() {
  win = new BrowserWindow({ width: 1220, height: 820, minWidth: 960, minHeight: 650,
    backgroundColor: '#0b0c10', title: 'CLIPS MOTION', webPreferences: { preload: path.join(__dirname,'preload.cjs'), contextIsolation: true, nodeIntegration: false } });
  win.loadFile(path.join(__dirname,'index.html'));
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

function run(command, args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, windowsHide: true });
    let out = '', err = '';
    child.stdout.on('data', d => out += d.toString());
    child.stderr.on('data', d => err += d.toString());
    child.on('error', e => resolve({ok:false, log:e.message}));
    child.on('close', code => resolve({ok:code===0, log:(out+'\n'+err).trim(), code}));
  });
}
ipcMain.handle('effects', () => EFFECTS);
ipcMain.handle('pick-asset', async (_e, kind) => {
  const filters = kind === 'image' ? [{name:'Images',extensions:['png','jpg','jpeg','webp','svg']}] : [{name:'Video',extensions:['mp4','mov','mkv','webm']},{name:'Audio',extensions:['mp3','wav','m4a']}];
  const r = await dialog.showOpenDialog(win,{properties:['openFile'],filters});
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('render-effect', async (_e, data) => {
  if (!EFFECTS.some(x => x[0] === data.effect)) return {ok:false,log:'אפקט לא מוכר'};
  const outDir = path.join(ROOT,'output');
  fs.mkdirSync(outDir,{recursive:true});
  const out = path.join(outDir, 'clips-motion-' + Date.now());
  const args = [CLI,'make',data.effect,'--text',data.text || 'CLIPS MOTION','--sub',data.sub || '',
    '--size',data.size || 'horizontal','--format','mp4','--out',out,'--color',data.color || '#d4af37','--color2',data.color2 || '#ffffff'];
  if (data.logo) args.push('--logo',data.logo);
  const result = await run(process.execPath,args,ROOT);
  const video = out + '.mp4';
  return {...result,video:fs.existsSync(video)?video:null};
});
ipcMain.handle('import-resolve', async (_e, video) => {
  if (!video || !fs.existsSync(video)) return {ok:false,log:'לא נמצא קובץ הווידאו'};
  const python = process.platform === 'win32' ? 'python' : 'python3';
  return await run(python,[BRIDGE,video,'--append'],ROOT);
});
ipcMain.handle('open-video', async (_e, file) => {
  if (!file || !fs.existsSync(file)) return false;
  const { shell } = require('electron');
  await shell.showItemInFolder(file);
  return true;
});
