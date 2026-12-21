const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const DEV_ROOT = path.resolve(__dirname, '..');
const ENGINE_ROOT = app.isPackaged
  ? path.join(process.resourcesPath, 'motion-clips-engine')
  : DEV_ROOT;
const CLI = path.join(ENGINE_ROOT, 'scripts', 'cli.js');
const BRIDGE = path.join(ENGINE_ROOT, 'davinci-resolve', 'scripts', 'import_to_resolve.py');
const OUTPUT_DIR = path.join(app.getPath('videos'), 'CLIPS MOTION');
const BROWSER_DIR = app.isPackaged ? path.join(process.resourcesPath, 'playwright-browsers') : path.join(DEV_ROOT, '.playwright-browsers');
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
    backgroundColor: '#0b0c10', title: 'CLIPS MOTION', webPreferences: {
      preload: path.join(__dirname,'preload.cjs'), contextIsolation: true, nodeIntegration: false
    }});
  win.loadFile(path.join(__dirname,'index.html'));
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

function run(command, args, cwd, extraEnv = {}) {
  return new Promise(resolve => {
    const child = spawn(command, args, {
      cwd, windowsHide: true,
      env: { ...process.env, ...extraEnv, ...(app.isPackaged ? { PLAYWRIGHT_BROWSERS_PATH: BROWSER_DIR } : {}) }
    });
    let out = '', err = '';
    child.stdout.on('data', d => out += d.toString());
    child.stderr.on('data', d => err += d.toString());
    child.on('error', e => resolve({ok:false, log:e.message}));
    child.on('close', code => resolve({ok:code===0, log:(out+'\n'+err).trim(), code}));
  });
}
ipcMain.handle('effects', () => EFFECTS);
ipcMain.handle('pick-asset', async (_e, kind) => {
  const filters = kind === 'image'
    ? [{name:'Images',extensions:['png','jpg','jpeg','webp','svg']}]
    : [{name:'Media',extensions:['mp4','mov','mkv','webm','mp3','wav','m4a']}];
  const r = await dialog.showOpenDialog(win,{properties:['openFile'],filters});
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('render-effect', async (_e, data) => {
  if (!EFFECTS.some(x => x[0] === data.effect)) return {ok:false,log:'אפקט לא מוכר'};
  if (!fs.existsSync(CLI)) return {ok:false,log:'קובצי מנוע Motion Clips לא נמצאו. יש להתקין מחדש את התוכנה.'};
  fs.mkdirSync(OUTPUT_DIR,{recursive:true});
  const out = path.join(OUTPUT_DIR, 'clips-motion-' + Date.now());
  const args = [CLI,'make',data.effect,'--text',data.text || 'CLIPS MOTION','--sub',data.sub || '',
    '--size',data.size || 'horizontal','--format','mp4','--out',out,'--color',data.color || '#d4af37','--color2','#ffffff'];
  if (data.logo) args.push('--logo',data.logo);
  const result = await run(process.execPath,args,ENGINE_ROOT,{ELECTRON_RUN_AS_NODE:'1'});
  const video = out + '.mp4';
  return {...result,video:fs.existsSync(video)?video:null,videoUrl:fs.existsSync(video)?pathToFileURL(video).href:null};
});
ipcMain.handle('import-resolve', async (_e, video) => {
  if (!video || !fs.existsSync(video)) return {ok:false,log:'לא נמצא קובץ הווידאו'};
  if (!fs.existsSync(BRIDGE)) return {ok:false,log:'קובץ החיבור ל־DaVinci Resolve חסר.'};
  const python = process.platform === 'win32' ? 'python' : 'python3';
  return await run(python,[BRIDGE,video,'--append'],ENGINE_ROOT);
});
ipcMain.handle('open-video', async (_e, file) => {
  if (!file || !fs.existsSync(file)) return false;
  await shell.showItemInFolder(file);
  return true;
});
