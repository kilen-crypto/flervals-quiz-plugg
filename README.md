# Pluggquiz – flervalsfrågor inför prov

En mobilvänlig webbapp med flervalsfrågor. Den är statisk (HTML, CSS och JS), har inga beroenden och kräver inget byggsteg.

- **Pluggläge:** du ser direkt om svaret är rätt, med förklaring, bakgrund och källa.
- **Provläge:** resultatet och en genomgång av felen visas på slutet.
- **Öva på mina fel:** statistiken sparas i webbläsaren (localStorage).
- **Olika formuleringar:** en fråga kan ha varianter som prövar samma fakta från ett annat håll. Appen växlar mellan dem, så att man lär sig faktan i stället för att känna igen en mening.

## Quiz
| Quiz | Länk |
|---|---|
| USA:s historia del 1 (prov 18 dec) | `?quiz=usa-historia-del-1` |

## Struktur
```
index.html                 app-skal
assets/app.js              quizmotorn (generell)
assets/styles.css          utseende, mobil först, ljust och mörkt läge
quizzes/index.json         register över quizen
quizzes/<id>.json          ett quiz (format: skill/flervalsquiz/references/quiz-format.md)
tools/validate-quiz.mjs    kvalitetskontroll av ett quiz
skill/flervalsquiz/        skill för Claude Code som gör nya quiz av underlag
```

## Lägga till ett quiz
1. Skapa `quizzes/<id>.json` enligt formatet.
2. Kör `node tools/validate-quiz.mjs quizzes/<id>.json --longest`.
3. Lägg till quizet i `quizzes/index.json`.
4. Om du har ändrat `assets/`: höj `?v=` i `index.html`.

## Köra lokalt
```bash
python3 -m http.server 8765
```
Öppna sedan `http://localhost:8765/`.

Källmaterialet (lärarens filer) ligger lokalt och checkas inte in.

## Skillen `flervalsquiz`
`skill/flervalsquiz/` är en skill för Claude Code. Den gör ett nytt quiz av underlag (PDF, PowerPoint, instuderingsfrågor), validerar det och publicerar det här. Installera den som personlig skill genom att länka in mappen:
```bash
mkdir -p ~/.claude/skills && ln -s ~/git/flervals-quiz-plugg/skill/flervalsquiz ~/.claude/skills/flervalsquiz
```
