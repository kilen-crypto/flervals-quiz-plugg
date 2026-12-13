---
name: flervalsquiz
description: Skapar ett mobilvänligt flervalsquiz för att plugga inför prov, utifrån underlag som användaren matar in (PDF, PowerPoint, text, bilder, instuderingsfrågor). Använd när användaren vill göra ett quiz, förhörsfrågor eller pluggfrågor av ett material, eller lägga till ett nytt prov i Pluggquiz.
---

# Flervalsquiz från underlag

> **Utkast.** Den här filen förbereder en riktig skill och byggs om med skill-creator när
> ramverket har testats på riktigt. Allt nedan bygger på det första quizet
> (`quizzes/usa-historia-del-1.json`).

Ramverket finns i repot `flervals-quiz-plugg`. **Motorn ändras aldrig per quiz.** Ett nytt quiz är:
1. en ny fil `quizzes/<id>.json` enligt [quiz-format.md](references/quiz-format.md)
2. en ny rad i `quizzes/index.json`

## Arbetsgång

### 1. Läs underlaget
- PDF: läs hela, med alla sidor. PowerPoint: extrahera texten per bild, t.ex. `unzip -p fil.pptx ppt/slides/slideN.xml` och plocka ut `<a:t>`. Pptx-filer kan vara stora (bilder), så läs bara text.
- Leta särskilt efter:
  - **lärarens egna instuderingsfrågor och svar** – de styr vad provet handlar om
  - **rättelser** (fel i läromedlet) – använd det rättade och påpeka det i förklaringen
  - **vad provet omfattar** (t.ex. ”del 1”, bild X–Y, provdatum, tid)

### 2. Stäm av med användaren innan du skriver frågor
Fråga kort (AskUserQuestion) om sådant som inte framgår:
- omfång (vilka delar/bilder ingår)
- provdatum och tid (visas som nedräkning)
- ungefärligt antal frågor. Riktvärde: 2–3 per instuderingsfråga, och minst 10 per avsnitt.

Föreslå avsnitt som följer lärarens egna rubriker.

### 3. Skriv frågorna
Följ [fragekvalitet.md](references/fragekvalitet.md). Det viktigaste:
- 4 alternativ. Rätt svar läggs först (`"answer": 0`), eftersom motorn blandar alternativen.
- Felalternativen ska vara rimliga och hämtas från samma material: andra årtal, personer och begrepp i kursen.
- Rätt svar får **inte** vara det längsta alternativet för ofta. Validatorn varnar över 40 %.
- Varje fråga ska ha en förklaring på 1–2 meningar och en källa (”Instuderingsfråga 7”, ”Läxförhör bild 100”).
- Skriv i flera omgångar, ett avsnitt i taget, och kör validatorn mellan omgångarna.

### 4. Validera
```bash
node tools/validate-quiz.mjs quizzes/<id>.json
```
Ska ge 0 fel. Åtgärda varningarna, särskilt längdbias: korta rätt svar och flytta detaljerna till förklaringen, eller förläng felalternativen.

### 5. Registrera
Lägg till quizet i `quizzes/index.json` med `id`, `title`, `subject` och `examDate`. Om det finns flera quiz visar startsidan en lista. Annars öppnas quizet direkt.

### 6. Förhandsgranska
Starta `python3 -m http.server` (finns i `.claude/launch.json`) och testa i mobilvy (375×812):
- starta en omgång i pluggläge och i provläge
- kontrollera resultatsidan och ”Öva på mina fel”
- titta efter fel i konsolen

Lägg till en extra parameter i adressen (`&r=1`) för att slippa webbläsarens cache.

### 7. Publicera
- `git add` bara app, quiz och verktyg. **Källmaterialet checkas aldrig in** (se `.gitignore`).
- Om `assets/app.js` eller `assets/styles.css` har ändrats: höj `?v=` i `index.html`.
- Gör commit och push. Pages publicerar automatiskt efter cirka 1 minut.
- Ge användaren länken: `https://<konto>.github.io/flervals-quiz-plugg/?quiz=<id>`

## Integritet
Repot är publikt. Skriv inte elevens namn, skola eller annan personinformation i quiz-filerna eller titlarna.
