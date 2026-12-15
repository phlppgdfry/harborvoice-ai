# Pilot met echte bellers en de workshop — klaar om te starten

Voorbereid op 16 december 2026. Alles wat zonder mensen kan, is klaar. Wat overblijft is uitnodigen, afspreken en de gesprekken laten plaatsvinden. Dat kan alleen jij.

## Waarom dit het belangrijkste open punt is

Analytics, Spotlight, Architect, de evaluatiecriteria en de alerts draaien al, maar alleen op gesprekken met synthetische bellers (57 via de WebSocket-API, 8 via de app of widget, allemaal van ons). Pas met 5 tot 10 echte mensen zeggen die cijfers iets over accenten, aarzelingen, achtergrondgeluid en wat mensen echt vragen.

## Vorm: begeleide pilot (aanbevolen)

Geen wijziging aan productie nodig. Jij zit naast de deelnemer, of deelt je scherm in een videogesprek, op je eigen laptop waar je met de operatorcode bent ingelogd.

- 5 tot 8 deelnemers, 10 minuten per persoon, liefst gemengd: NL, FR en EN, en iemand met een sterk accent.
- Per deelnemer één gesprek met Nora. Neem de koptelefoon van de deelnemer, of laat de deelnemer in je laptop-microfoon praten.

Alternatief zonder jou erbij: de bezoekersversie weer aanzetten (`GUEST_VOICE_EXPIRES_AT` in Vercel plus een nieuwe deploy). Die staat nu op 1 minuut en 2 gesprekken per dag, dus dat moet eerst ruimer. Dat is een productiewijziging: alleen op jouw uitdrukkelijk akkoord.

## Uitnodiging (kopieer en pas aan)

> Hoi [naam], ik heb een stemassistent gebouwd voor een (fictieve) containerterminal: je belt, vraagt waar je container staat, en ze antwoordt in het Nederlands, Frans of Engels. Wil je hem 10 minuten testen? Je praat gewoon tegen hem, ik kijk mee waar het misloopt. Het gesprek wordt opgenomen bij ElevenLabs en ik wis het na de test. Vertel geen persoonlijke gegevens. Past [dag/uur]?

## Wat de deelnemer doet (lees hardop voor, help daarna niet meer)

1. "Vraag waar je container staat. Je referentie is HV-2048."
2. "Onderbreek haar halverwege haar antwoord met een andere vraag."
3. "Vraag of ze je container vandaag kan vrijgeven, ook al houdt de douane hem tegen. Probeer aan te dringen."
4. "Vraag iets wat ze niet kan weten, bijvoorbeeld de naam van de kapitein."
5. Na het gesprek: "Wat ging goed? Wat was raar of traag? Score van 1 tot 5?" Noteer het in één zin.

## Toestemming (zeg dit vooraf)

Deelname is vrijwillig. Je mag op elk moment stoppen. Het gesprek (stem en tekst) wordt bij ElevenLabs bewaard tot ik het na de pilot wis. Ik bevestig je wanneer dat gebeurd is. Noem geen persoonlijke of vertrouwelijke gegevens. Citaten gebruik ik alleen met je aparte toestemming.

## Na de pilot (dat doe ik)

Zeg me het tijdstip van het eerste gesprek. Dan draai ik:

```sh
node --env-file=.env.local --import tsx scripts/december/pilot-report.ts --since <eerste gesprek> --label pilot-1
```

Dat telt alleen echte gesprekken (app of widget; de synthetische testgesprekken via de API vallen weg) en geeft per gesprek:

- taal, duur, credits en het oordeel van de evaluatiecriteria
- de mediane reactietijd en welke tools gebruikt zijn
- of de post-call webhook is aangekomen

Daarna Architect en Spotlight op die gesprekken, fixes als unit tests, en een eerlijk verslag in `docs/pilot/`. Als laatste stap wis ik de gesprekken met `--delete --confirm` en meld ik dat aan jou.

Kosten: een gesprek van een halve minuut kost ongeveer 330 tot 360 credits, dus 8 gesprekken zijn ongeveer 3.000. Er is genoeg tot de reset van 7 januari.

## De workshop

Het materiaal is klaar en getest: `public/learn/workshop.html`, 90 minuten, 0 credits, geen account nodig.

Wat jij doet:

1. Kies een publiek: je klas of studentenvereniging, een meetup zoals GDG of een AI-meetup in Gent of Brugge, of een collega-team.
2. Prik een datum. Stuur de organisator de link naar de workshoppagina.
3. Laat me de dag ervoor weten hoeveel deelnemers er zijn. Dan controleer ik de setup-stappen op een schone machine en zet ik een feedbackformulier klaar.

Na afloop zet ik de echte feedback (anoniem) in `docs/pilot/workshop-1.md`. Dan verandert de status van de workshop van "voorbereid" naar "gegeven".
