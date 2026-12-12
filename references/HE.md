# Motion Clips - מדריך בעברית

## התקנה ב-Windows
נדרש: [Node.js](https://nodejs.org) 18 ומעלה, FFmpeg, ו-Git. רשות: Python ו-Blender.

```bat
git clone https://github.com/sg3r3seg/motion-clips "%USERPROFILE%\.claude\skills\motion-clips"
cd "%USERPROFILE%\.claude\skills\motion-clips"
install.bat
```

`install.bat` בודק את הכלים, מתקין תלויות ומוסיף את הפקודה `motion-clips`. הוא שואל לפני שהוא מתקין FFmpeg או דורס קבצים.

| קובץ | מה עושה |
|---|---|
| `install.bat` | התקנה |
| `update.bat` | משיכת הגרסה החדשה |
| `test.bat` | בדיקות רינדור (`test.bat --full` ברזולוציה מלאה) |
| `uninstall.bat` | הסרה (הסרטונים נשמרים בתיקייה נפרדת) |

## שימוש
ב-Claude Code: `/motion-clips פתיח גיימינג אנכי`.
בטרמינל: `motion-clips make neon --text "לייב" --size vertical`.

כל המשפטים המוכנים: [איך לערוך עם קלוד](../%D7%90%D7%99%D7%9A%20%D7%9C%D7%A2%D7%A8%D7%95%D7%9A%20%D7%A2%D7%9D%20%D7%A7%D7%9C%D7%95%D7%93%20%D7%90%D7%A4%D7%A7%D7%98%D7%99%D7%9D%20%D7%A2%D7%9D%20%D7%A1%D7%A7%D7%99%D7%9C%20%D7%94%D7%97%D7%93%D7%A9.md). האפקטים: [EFFECTS_HE.md](EFFECTS_HE.md).

## עברית ו-RTL
כיוון הטקסט נקבע לפי האות הראשונה, ושילוב עברית, אנגלית ומספרים נתמך. הפונטים Heebo, Rubik ו-Secular One חינמיים (OFL) ומותקנים עם הסקיל. האפקטים משתמשים ב-Heebo; אפקט חדש יכול לבחור אחד מהאחרים.

## ייצוא
- MP4, GIF, WebM, PNG Sequence: כל האפקטים.
- SVG מונפש: `text-animation`, `neon`, `logo-reveal`, `lower-third`.
- שקיפות: `--transparent` ב-WebM, PNG או GIF (ב-MP4 אין שקיפות). ב-GIF הקצוות פחות חלקים.
- GIF מוקטן כברירת מחדל כדי לשמור על קובץ קטן; `--gif-width 1080` משנה זאת.
- 24, 30 או 60 FPS. בגודל 1920x1080, 1080x1920, 1080x1080 או `WxH`.

## מנועים נוספים (רשות)
- **Blender:** `blender -b -P scripts/blender_title.py -- --text "שלום" --out output/t.mp4` (או `pip install bpy`). איטי יותר; `--scale 50` לתצוגה מהירה.
- **Remotion:** דוגמה ב-`examples/remotion` (`npm install` ואז `npm run render`). חינמי ליחידים ולחברות של עד 3 אנשים; מעבר לזה צריך רישיון.
- **Motion Canvas:** לא משולב, כי הייצוא שלו נעשה מהממשק בדפדפן.

## תקלות
- `FFmpeg not found`: פתחו טרמינל חדש אחרי ההתקנה.
- `No browser found`: `npx playwright install chromium`.
