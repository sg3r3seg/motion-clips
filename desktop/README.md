# CLIPS MOTION Desktop

אפליקציית Desktop עצמאית (Electron) למנוע Motion Clips הקיים.

## דרישות פיתוח
- Node.js 20 ומעלה
- FFmpeg (בגרסת Desktop, חבילת ffmpeg-static מותקנת עם מנוע הפרויקט)
- התקנת תלויות בשורש המאגר: `npm install`
- התקנת Chromium של Playwright: `npx playwright install chromium`

## הרצה מקומית
מתיקיית המאגר:
```bash
cd desktop
npm install
npm start
```

## בניית מתקינים
מתיקיית המאגר:
```bash
cd desktop
npm install
npm run dist
```
הבנייה יוצרת מתקין Windows (NSIS) וקובץ DMG ל-Mac. מומלץ לבנות כל מערכת הפעלה במערכת המתאימה לה. בניית Mac מוגדרת ל-x64 ול-Apple Silicon (arm64).

## מה כלול כרגע
- ממשק Desktop בעברית.
- קטלוג 19 האפקטים שקיימים במנוע.
- בחירת פורמט, טקסט, צבע ולוגו.
- רינדור MP4 באמצעות מנוע Motion Clips הקיים.
- שמירת פלט בתיקיית Videos/CLIPS MOTION של המשתמש.
- ניסיון לייבא ולהוסיף את הווידאו לטיימליין הפעיל ב-DaVinci Resolve דרך סקריפט Python.

## מגבלות שחשוב להכיר
- תצוגת ה-Preview בממשק היא כרגע המחשה של הטקסט והצבע, לא ניגון חי של האפקט המרונדר.
- חיבור Resolve דורש DaVinci Resolve פתוח, Python זמין, ואת מודול הסקריפטים של Blackmagic מותקן ונגיש. לא נבדק מול התקנת Resolve אמיתית.
- תהליך הבנייה מוריד Chromium של Playwright ומוסיף אותו למשאבי המתקין. יש לוודא שהרצת GitHub Actions מסתיימת בהצלחה.
- הממשק מציג את כל 19 האפקטים, אבל פרמטרים ייחודיים לכל אפקט, ציר זמן פנימי ועריכת keyframes עדיין אינם ממומשים.
- עדיין לא נוצרו קובצי EXE או DMG. יש להריץ את תהליך הבנייה ולבדוק את המתקינים על Windows ו-Mac.

## אבטחה
האפליקציה משתמשת ב-context isolation וב-preload bridge. אין להפעיל Node integration בחלון התצוגה.
