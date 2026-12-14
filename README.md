# Motion Clips

**סרטוני אנימציה מבקשה במילים, בעברית ובאנגלית.** סקיל ל-Claude Code שיוצר פתיחים, טקסט מונפש, מעברים ואפקטים בעזרת קוד, בלי After Effects.

[אתר הפרויקט](https://motion-clips.onrender.com) · [English](#english)

## התקנה

נדרשים: Claude Code, [Node.js](https://nodejs.org) 18 ומעלה ו-[FFmpeg](https://ffmpeg.org/download.html).

```
npx skills add sg3r3seg/motion-clips -g -a claude-code
```

בשימוש הראשון ייתכן שקלוד יתקין את התלויות (`npm install` ודפדפן Chromium).

התקנה מלאה כולל התלויות:

- **Windows:** [מורידים ZIP](https://github.com/sg3r3seg/motion-clips/archive/HEAD.zip), מחלצים ומפעילים את `install.bat`.
- **Mac:** `curl -fsSL https://raw.githubusercontent.com/sg3r3seg/motion-clips/HEAD/install-mac.sh | bash`

## שימוש

ב-Claude Code כותבים מה רוצים:

```
/motion-clips פתיח גיימינג אנכי עם הטקסט SHAYGAMER
```

## האפקטים

| אפקט | מזהה |
|---|---|
| פתיח גיימינג | `gaming-intro` |
| פתיח קולנועי | `intro-cinematic` |
| חשיפת לוגו | `logo-reveal` |
| אנימציית טקסט | `text-animation` |
| טיפוגרפיה קינטית | `kinetic` |
| תלת-ממד | `3d-title` |
| גליץ׳ | `glitch` |
| ניאון | `neon` |
| חלקיקים | `particles` |
| גרפיקת HUD | `hud` |
| רקע בתנועה | `motion-bg` |
| כותרת תחתונה | `lower-third` |
| מעברי טיקטוק | `tiktok-transition` |
| מעבר קולנועי | `cinematic-transition` |
| הרשמה לערוץ | `subscribe` |
| עוקב חדש | `new-follower` |
| כניסת בוס | `boss-entrance` |
| גלגל המזל | `lucky-wheel` |
| סקר חי | `live-poll` |

פרטים ודוגמאות: [EFFECTS_HE.md](references/EFFECTS_HE.md).

## שימוש ישיר מהטרמינל

מתוך תיקיית הסקיל:

```
node scripts/cli.js doctor
node scripts/cli.js list
node scripts/cli.js make gaming-intro --text "SHAYGAMER" --sub "מתחילים!" --size vertical --out output/intro
```

| אפשרות | ערכים |
|---|---|
| `--size` | `horizontal`, `vertical`, `square`, `WxH` |
| `--format` | `mp4`, `gif`, `webm`, `png` (רצף תמונות), `svg` (בחלק מהאפקטים) |
| `--color`, `--color2` | למשל `"#00e5ff"` |
| `--logo` | קובץ תמונה |
| `--over` | הלבשה על סרטון קיים |
| `--audio` | הוספת מוזיקה |
| `--transparent` | רקע שקוף (`webm`, `png`, `gif`) |

## English

Motion Clips is a Claude Code skill that renders motion graphics from a plain-language request, in Hebrew or English. It has 19 effects and exports MP4, GIF, WebM, PNG sequences and SVG (some effects).

Requires Claude Code, Node.js 18+ and FFmpeg.

```
npx skills add sg3r3seg/motion-clips -g -a claude-code
```

Then, in Claude Code: `/motion-clips vertical gaming intro with the text SHAYGAMER`. Effect reference: [EFFECTS_EN.md](references/EFFECTS_EN.md).

## License

[MIT](LICENSE). Third-party components (GSAP, Three.js, Playwright, fonts, FFmpeg) keep their own licences.
