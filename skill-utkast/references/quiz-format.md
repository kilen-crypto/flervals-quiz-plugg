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
      "source": "Instuderingsfråga 1"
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

## Registret `quizzes/index.json`

```json
{ "quizzes": [ { "id": "…", "title": "…", "subject": "…", "examDate": "ÅÅÅÅ-MM-DD" } ] }
```

## Sparad data i webbläsaren
Motorn sparar per quiz i `localStorage`:
- `pluggquiz:<id>:stats` – per fråga: antal gånger sedd, antal rätt och om senaste svaret var rätt
- `pluggquiz:<id>:prefs` – valda avsnitt, antal frågor och läge
- `pluggquiz:<id>:session` – en pågående omgång, så att den kan fortsättas efter omladdning

En fråga räknas som ”kan” om senaste svaret var rätt. ”Öva på mina fel” tar med frågor där senaste svaret var fel. Vanliga omgångar väljer först felsvarade frågor, sedan osedda och sist redan kända.
