# Pluggquiz – flervalsfrågor inför prov

En mobilvänlig webbapp med flervalsfrågor. Den är statisk (HTML, CSS och JS), har inga beroenden och kräver inget byggsteg.

- **Pluggläge:** du ser direkt om svaret är rätt, med förklaring och källa.
- **Provläge:** resultatet och en genomgång av felen visas på slutet.
- **Öva på mina fel:** statistiken sparas i webbläsaren (localStorage).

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
quizzes/<id>.json          ett quiz (format: skill-utkast/references/quiz-format.md)
tools/validate-quiz.mjs    kvalitetskontroll av ett quiz
skill-utkast/              förberedelse för en skill som skapar nya quiz
```

## Lägga till ett quiz
1. Skapa `quizzes/<id>.json` enligt formatet.
2. Kör `node tools/validate-quiz.mjs quizzes/<id>.json`.
3. Lägg till quizet i `quizzes/index.json`.
4. Om du har ändrat `assets/`: höj `?v=` i `index.html`.

## Köra lokalt
```bash
python3 -m http.server 8765
```
Öppna sedan `http://localhost:8765/`.

Källmaterialet (lärarens filer) ligger lokalt och checkas inte in.
