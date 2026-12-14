# Quiz-formatet

Ett quiz är en JSON-fil `quizzes/<id>.json`. Filnamnet måste vara samma som `id`.

```json
{
  "id": "usa-historia-del-1",
  "title": "USA:s historia del 1",
  "subject": "Historia",
  "examDate": "2026-12-18",
  "examTime": "09:30",
  "language": "sv",
  "sources": ["Pluggsvar …", "Powerpoint …"],
  "chapters": [
    { "id": "upptackt", "title": "Upptäcktsfärderna och kolonisationen" }
  ],
  "questions": [
    {
      "id": "upp01",
      "chapter": "upptackt",
      "question": "Vilka kontrollerade handeln med Asien …?",
      "options": ["Osmanska riket och Venedig", "England och Nederländerna", "Påven och Frankrike", "Aztekerna och inkariket"],
      "answer": 0,
      "explanation": "Osmanska riket och Venedig hade tullar och monopol …",
      "background": "Kryddor, siden och porslin från Asien var mycket värdefulla i Europa …",
      "source": "Instuderingsfråga 1",
      "variants": [
        {
          "question": "Varför letade Spanien och Portugal efter en sjöväg till Asien?",
          "options": ["Osmanska riket och Venedig styrde handeln dit", "De ville sprida protestantismen", "Landvägen var stängd av Mongoliet", "De hade ont om guld i Amerika"],
          "answer": 0
        }
      ]
    }
  ]
}
```

## Fält på toppnivå

| Fält | Krav | Beskrivning |
|---|---|---|
| `id` | ja | a–z, 0–9 och bindestreck. Används i adressen (`?quiz=<id>`) och som nyckel för sparad statistik. **Byt aldrig id på ett quiz som används**, för då försvinner elevens statistik. |
| `title` | ja | Visas överst och i webbläsarens flik. |
| `subject` | nej | Liten rubrik ovanför titeln. |
| `examDate` | nej | `ÅÅÅÅ-MM-DD`. Ger en nedräkning på startsidan. |
| `examTime` | nej | `TT:MM`. |
| `language` | nej | Bara information. Motorns texter är på svenska. |
| `sources` | nej | Lista över underlaget. Bara information. |
| `chapters` | ja | Avsnitt i den ordning de ska visas. |
| `questions` | ja | Frågorna. |

## Fält per fråga

| Fält | Krav | Beskrivning |
|---|---|---|
| `id` | ja | Unikt inom quizet. Konvention: prefix för avsnittet + nummer (`upp01`). **Ändra inte id på befintliga frågor**, eftersom statistiken sparas per id. |
| `chapter` | ja | Ett `id` från `chapters`. |
| `question` | ja | Frågetexten. |
| `options` | ja | 3–6 alternativ (standard 4). Inga dubbletter. |
| `answer` | ja | Index i `options` för rätt svar. Konvention: `0`, eftersom motorn blandar ordningen. |
| `explanation` | nej, men skriv alltid | Visas efter svaret i pluggläge och i genomgången i provläge. |
| `source` | nej, men skriv alltid | Visas som ”Källa: …”. |
| `shuffle` | nej | Sätt `false` för att behålla ordningen, t.ex. för en följd av årtal. Då måste rätt svar ligga på olika positioner. |
| `background` | nej, men skriv gärna | 2–4 meningar sammanhang: varför det hände, vad det ledde till, hur det hänger ihop med resten av kursen. Visas under rubriken ”Bakgrund” efter förklaringen. Gäller alla varianter av frågan. |
| `variants` | nej, men skriv gärna | Andra formuleringar som prövar **samma fakta**. Varje variant har `question`, `options` och `answer`, och kan ha egen `explanation` och `shuffle`. Källa och bakgrund ärvs från frågan. Se nedan. |

## Varianter

Motorn väljer en formulering varje gång frågan dyker upp: själva frågan eller en av varianterna, och aldrig samma som förra gången om det finns fler. Statistiken gäller frågans `id`, oavsett formulering. Eleven får alltså kunna faktan, inte känna igen en mening.

En bra variant frågar från ett annat håll. Den ska inte bara byta ord:
- **Vänd på frågan:** ”Vem ledde X?” blir ”Vad är Y känd för?”, och ”När hände X?” blir ”Vad hände år Z?”.
- **Byt utgångspunkt:** orsak blir följd, och begrepp blir exempel (”Vad kallas det när …?” ↔ ”Vad innebär …?”).
- **Byt felalternativ**, så att eleven inte kan känna igen rätt svar på vilka alternativ som står bredvid.
- Rätt svar får gärna vara formulerat på ett annat sätt än i frågan.

Varianten kontrolleras precis som frågan av validatorn: unik frågetext, 3–6 alternativ och längdkontrollen.

## Registret `quizzes/index.json`

```json
{ "quizzes": [ { "id": "…", "title": "…", "subject": "…", "examDate": "ÅÅÅÅ-MM-DD" } ] }
```

## Sparad data i webbläsaren
Motorn sparar per quiz i `localStorage`:
- `pluggquiz:<id>:stats` – per fråga: antal gånger sedd, antal rätt, om senaste svaret var rätt och vilken formulering som visades senast
- `pluggquiz:<id>:prefs` – valda avsnitt, antal frågor och läge
- `pluggquiz:<id>:session` – en pågående omgång, så att den kan fortsättas efter omladdning

En fråga räknas som ”kan” om senaste svaret var rätt. ”Öva på mina fel” tar med frågor där senaste svaret var fel. Vanliga omgångar väljer först felsvarade frågor, sedan osedda och sist redan kända.
