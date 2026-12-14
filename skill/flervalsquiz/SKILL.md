---
name: flervalsquiz
description: Gör flervalsquiz för att plugga inför prov och förhör utifrån underlag (PDF, PowerPoint, instuderingsfrågor, läxförhör, anteckningar, foton av boksidor) och publicerar dem i Pluggquiz – en mobilvänlig webbapp på GitHub Pages med pluggläge, provläge och "öva på mina fel". Använd skillen när någon vill göra quiz, förhörsfrågor, flervalsfrågor, övningsprov eller pluggfrågor av ett material, vill att ett barn eller en elev ska kunna öva på mobilen inför ett prov, eller vill lägga till, rätta eller uppdatera ett quiz i Pluggquiz – även när ordet "quiz" inte används (t.ex. "hjälp min dotter plugga till NO-provet med de här bilderna", "gör förhörsfrågor av kapitel 4"). Also use for English requests to turn study material into a multiple-choice practice quiz.
---

# Flervalsquiz från underlag

Skillen gör om ett studiematerial till ett flervalsquiz i **Pluggquiz**. Pluggquiz är en statisk webbapp där motorn är generell och varje quiz är en egen JSON-fil. Eleven öppnar en länk i mobilen. Ingen inloggning behövs, och statistiken sparas i webbläsaren.

Ett nytt quiz innebär alltså **inte** någon ny kod. Det är:
1. en fil `quizzes/<id>.json` enligt [references/quiz-format.md](references/quiz-format.md)
2. en rad i `quizzes/index.json`
3. en commit och push när användaren vill publicera, så publiceras det

Det mesta av jobbet är att skriva **bra frågor**. Läs [references/fragekvalitet.md](references/fragekvalitet.md) innan du börjar skriva. Där står vad som skiljer ett quiz som lär ut från ett som går att gissa sig igenom.

## Var ramverket finns

- Lokalt: `~/git/flervals-quiz-plugg`. Om repot saknas: `gh repo clone kilen-crypto/flervals-quiz-plugg ~/git/flervals-quiz-plugg`.
- Publicerat: `https://kilen-crypto.github.io/flervals-quiz-plugg/?quiz=<id>` (GitHub Pages från `main`, rotmappen).
- Verktyg i repot: `tools/validate-quiz.mjs` (kvalitetskontroll). Skillens egna skript ligger i `scripts/` bredvid den här filen.

Arbeta i repot. Lägg källmaterial i en egen mapp där, t.ex. `underlag/<ämne>/`. `.gitignore` utesluter `underlag/`, `*.pdf`, `*.pptx` och `*.docx`, så lärarens material publiceras inte. Läromedlet är någon annans verk och ska inte ligga i ett publikt repo.

## Arbetsgång

### 1. Läs underlaget – allt, och noggrant
Provet bygger på det läraren har lyft fram, så det är det quizet ska träna.

- **PDF:** läs alla sidor. Över 10 sidor läses i delar om högst 20 sidor.
- **PowerPoint:** kör
  `python3 -I <skill>/scripts/extract_pptx_text.py fil.pptx --notes -o /tmp/bilder.md`
  och läs resultatet.
  - Använd alltid `--notes`, eftersom lärare ofta har det egentliga stoffet i talaranteckningarna.
  - Bilder markerade ”bara bild” saknar text. Be om en PDF-export om de verkar viktiga.
- **Foton eller skärmdumpar:** läs dem som bilder.
- Leta särskilt efter:
  - **lärarens egna instuderingsfrågor, förhörsfrågor och svar.** De styr vad provet handlar om och väger tyngst.
  - **rättelser:** fel i läromedlet som någon har pekat ut. Använd det rättade och säg det i förklaringen.
  - **omfånget:** del 1 eller del 2, vilka bilder eller sidor, provdatum och tid.

### 2. Stäm av innan du skriver
Det tar lång tid att skriva frågorna, så det lönar sig att fråga först. Fråga kort om det som inte framgår av underlaget eller samtalet:
- **Omfång:** vilka delar ingår?
- **Provdatum och tid:** visas som nedräkning.
- **Antal frågor.** Riktvärde: 2–3 per instuderingsfråga, eller cirka 1 per viktigt begrepp, årtal eller person. Föreslå ett antal. Om användaren har sagt ett antal gäller det.
- Föreslå **avsnitt** som följer lärarens egna rubriker. Eleven känner igen dem, och statistiken per avsnitt visar då var hon eller han behöver plugga mer. Anpassa antalet avsnitt efter quizets storlek, så att varje avsnitt får minst cirka 5 frågor. Ett quiz på 15–20 frågor passar med 3–4 avsnitt, och ett på 150 frågor med 8–10. Färre än 5 frågor ger en procentsiffra som svänger för mycket för att säga något.
- **Finns det redan ett quiz om samma sak?** Läs `quizzes/index.json` och titta i quiz med samma ämne eller underlag. Det finns två vägar:
  - **eget quiz**, t.ex. för ett förhör som kommer före det stora provet. Det är bra för fokus, men eleven får en del frågor dubbelt.
  - **nya frågor i det befintliga quizet**, om materialet hör till samma prov.
  
  Välj den som passar bäst och skriv uttryckligen i svaret vilket quiz som överlappar och hur, så att användaren kan välja annorlunda.

Om användaren redan har sagt allt detta, eller ber dig köra på direkt: välj rimligt och säg vad du valde.

### 3. Välj id och filnamn
`id` = kort, a–z, 0–9 och bindestreck, t.ex. `no-kemi-ak8`, `engelska-glosor-v12`.
- Id:t blir en del av länken och nyckeln för elevens sparade statistik. Byt därför aldrig id på ett quiz som används.
- Skriv inte elevens namn i id, titel eller filer. Repot är publikt.

### 4. Skriv frågorna – ett avsnitt i taget
Börja filen med toppnivån och `chapters` och fyll sedan på med frågor avsnitt för avsnitt, med Write och därefter Edit. Det håller varje steg hanterbart, och du kan validera under tiden.

De viktigaste reglerna (detaljer och exempel finns i fragekvalitet.md):
- **4 alternativ, rätt svar först (`"answer": 0`).** Motorn blandar ordningen vid visning, så det är bara en skrivkonvention som gör det lätt att granska.
- **Felalternativen ska vara rimliga och hämtas från samma material:** andra årtal, personer och begrepp i kursen. Då tränar frågan just de förväxlingar som eleven riskerar att göra på provet.
- **Gör inte rätt svar till det längsta och mest detaljerade.** Det är det vanligaste felet. Håll rätt svar kort och lägg detaljerna i `explanation`.
- **Förklaring (1–2 meningar) och källa på varje fråga.** Källan ska vara exakt, t.ex. ”Instuderingsfråga 7” eller ”Bild 42”, så att eleven kan slå upp den.
- **Bakgrund (2–4 meningar) på varje fråga** i fältet `background`: varför det hände, vad det ledde till och hur det hänger ihop med resten. Eleverna vill förstå svaret, inte bara veta det.
- **1–2 varianter per fråga** i `variants`: samma fakta frågad från ett annat håll, med andra felalternativ. Appen växlar mellan formuleringarna, så eleven lär sig faktan i stället för att känna igen en mening. Detaljer och exempel finns i fragekvalitet.md.
- Blanda frågetyper: fakta, begrepp, orsak och följd, ”vilket stämmer INTE”, och ämnets egna analysverktyg (t.ex. perspektiv i historia, formler i fysik).

### 5. Validera och rätta
```bash
node tools/validate-quiz.mjs quizzes/<id>.json --longest
```
- **Fel** måste bort.
- **Varningar** ska åtgärdas, särskilt *”Rätt svar är det längsta alternativet i X %”*. Målet är under 30 %. Slumpnivån är 25 %, och över det börjar längden avslöja svaret.
- `--longest` listar de värsta frågorna först. Korta rätt svar eller förläng felalternativ i dem tills andelen är nere.

Om det är många frågor att ändra går det fortare med ett litet engångsskript som ersätter `options`-raden per id, än med hundra separata ändringar.

Gör sedan ett **eget stickprov:** läs cirka 20 frågor mot underlaget.
- Stämmer rätt svar?
- Är något felalternativ i själva verket också sant? Exempel: ”Konstitution” fungerade inte som fel svar på frågan om vilket ord som nämns i självständighetsförklaringen, eftersom ordet förekommer där.

### 6. Registrera
Lägg till en rad i `quizzes/index.json`:
```json
{ "id": "<id>", "title": "<titel>", "subject": "<ämne>", "examDate": "ÅÅÅÅ-MM-DD" }
```
Med ett quiz öppnar startsidan det direkt. Med flera quiz visar den en lista.

### 7. Förhandsgranska i mobilvy
Starta servern från `.claude/launch.json` (`pluggquiz`, `python3 -m http.server 8765`). Öppna sedan `http://localhost:8765/index.html?quiz=<id>&r=1`. Parametern `&r=` lurar webbläsarens cache, så öka den vid varje ny laddning.

I mobilvy (375×812):
- Starta en omgång i pluggläge och svara fel en gång. Feedback, förklaring och källa ska synas.
- Kontrollera resultatsidan.
- Kontrollera att konsolen inte visar några fel.

Rensa sedan testdatan: `localStorage`-nycklar som börjar med `pluggquiz:`.

### 8. Publicera – bara när användaren vill
Repot är publikt. Fråga därför användaren innan du committar och pushar, om de inte redan har bett dig publicera.

Om användaren säger något i stil med ”pusha inget”, ”lägg bara till lokalt” eller ”jag vill titta först”: **gör ingen commit heller.** Lämna ändringarna ocommittade och visa dem med `git status --short`. Användaren vill granska innan något sparas. En lokal commit ser ut som ett färdigt beslut och följer lätt med nästa gång någon pushar. Avsluta i stället med att säga vilka filer som är nya eller ändrade, och hur man publicerar när det är dags.
```bash
git add quizzes/ && git status --short   # kontrollera att inget källmaterial kommer med
git commit -m "Quiz: <titel>" && git push
```
- Om du har ändrat `assets/app.js` eller `assets/styles.css`: höj `?v=` på båda raderna i `index.html`, annars kan mobiler visa den gamla versionen.
- Pages bygger på cirka 1 minut. Kontrollera med `gh api repos/kilen-crypto/flervals-quiz-plugg/pages/builds/latest --jq .status`. Öppna sedan den publika länken och kontrollera att quizet laddas.
- Ge användaren länken `https://kilen-crypto.github.io/flervals-quiz-plugg/?quiz=<id>`, och tipset att öppna den i Safari eller Chrome och välja ”Lägg till på hemskärmen”.

## Uppdatera ett befintligt quiz
- **Rätta en fråga:** ändra text, alternativ eller förklaring men behåll `id`, så att elevens statistik fortsätter gälla för frågan.
- **Lägga till frågor:** läs först vad quizet redan frågar om samma sak, så att de nya frågorna tar andra vinklar i stället för att upprepa. Använd nya id i serien (`upp20`, `upp21` …) och lägg frågorna i rätt avsnitt.
- **Ta bort en fråga:** gör det bara om den är fel eller utanför provets omfång. Motorn hoppar över statistik för id som inte längre finns.
- Validera, kontrollera och publicera som ovan. Samma regel gäller: ingen commit om användaren inte vill publicera än.

## När motorn behöver ändras
Det ska sällan behövas. Om det gör det, t.ex. för en ny funktion som gäller alla quiz:
- håll ändringen generell, så att inget ämnesspecifikt hamnar i `assets/`
- höj `?v=` i `index.html`
- testa ett befintligt quiz också, så att inget gått sönder
