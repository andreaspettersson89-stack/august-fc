# August FC

Ett lärande fotbollsspel för mobilen. Varje match är 10 mattefrågor: rätt svar för bollen framåt, tre rätt i rad från mitten blir mål. Halvtid = en liten övning med kroppsvikt.

- Statiska filer utan byggsteg: `index.html`, `stil.css`, `matte.js` (frågorna), `app.js` (spelet).
- Allt sparas bara i telefonen (localStorage `august-fc-v1`). Inga konton, ingen server, ingen AI, ingen reklam.
- Flera spelare per telefon, var och en med eget lag, egen nivå och egen speltid. Speltid, extratid och byte av spelare ligger bakom en fyrsiffrig föräldrakod.
- Matten har 8 nivåer. 3 rätt i rad → upp en nivå, 2 fel i rad → ner en nivå.

## Testa

    node test/matte.test.js     # 24 000 frågor räknas om, alla svar ska stämma

`test/robot.mjs` provkör hela appen i en iPhone-webbläsare (se första raden i filen).

## Bilden

Arenafotot (`bilder/arena-foto.jpg`) bygger på "Anfield stadium (Liverpool) panorama view from main stand" av Yurificacion, Wikimedia Commons, licens CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0). Bilden är beskuren och retuscherad (klubbmärkena i stolarna borttagna) och delas vidare under samma licens.
