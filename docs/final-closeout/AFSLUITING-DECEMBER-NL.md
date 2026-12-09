# Afsluiting HarborVoice: december 2026

Stand op 9 december 2026. Dit is het eindoverzicht na de creditreset van 7 december. Het vat het werk samen dat nog openstond, wat het opleverde en wat nog niet gebruikt is.

## In één oogopslag

- **77 van de 122 ElevenLabs-functies zijn aantoonbaar gebruikt** (63%). Van de 98 functies die dit abonnement (Creator) toelaat, is dat **79%**. Op 24 november waren het er 63. De volledige telling staat in [capability-status.md](capability-status.md).
- **Credits:** 64,454 van 121,000 gebruikt sinds 7 december, dus nog 56,546 over tot de reset op 7 januari 2027. Op 9 december ging er ongeveer 11,000 naar 22 synthetische oproepen, unittests op de Realtime-branch en de audiochecks.
- **Alles wat zonder jou kon, is afgewerkt.** Wat overblijft, vraagt jouw akkoord of echte mensen.

## Wat in december is afgewerkt

| Onderdeel                               | Resultaat                                                                                                                                                                    |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Webhook na elk gesprek                  | Bewezen: elke testoproep leverde een 200 op het productie-endpoint                                                                                                           |
| Synthetische spraakoproepen             | EN, NL en FR, met onderbrekingen en gemeten reactietijden                                                                                                                    |
| Bug met gesproken referenties           | "HV2048" zonder streepje gevonden en gefixt in de agentprompt (live) en in de code (wacht op de deploy)                                                                      |
| Guardrails en gestructureerde procedure | Gemeten op een aparte branch en bewust niet gemerged: ze maakten de agent slechter of trager                                                                                 |
| Realtime spraakherkenning               | Sneller na een onderbreking, maar Franse referenties werden niet herkend, dus niet overgenomen                                                                               |
| Audio                                   | WebSocket-latency, herkenning met twee kanalen, drie geluidseffecten                                                                                                         |
| Muziekreparatie                         | Northern Lights: intro en outro naadloos bij poging 4                                                                                                                        |
| Stem-remix                              | Drie Vlaamse varianten. De spraakherkenning hoort in alle drie de volledige zin, met alleen verschillen in schrijfwijze. Voorbeeld 1 houdt "Goeiedag". Nog niets opgeslagen. |
| Flows-agent en beeldbewerking           | Flow met twee stappen, de mok blijft identiek en er staat geen tekst op het beeld                                                                                            |
| Audio Native                            | Voorleesspeler live op een Learn-pagina (1:12)                                                                                                                               |
| Product Launch                          | Opnieuw geprobeerd, maar de kwaliteitspoort faalde (een verzonnen stop op het deksel). Niet gepubliceerd.                                                                    |
| Live-monitor                            | Faalde sinds 8 december omdat een kop over twee regels liep. Gefixt in PR #26: de site is weer volledig groen.                                                               |
| Dispatches #08                          | Geschreven met alleen gemeten resultaten. Staat als concept in Beehiiv.                                                                                                      |

## Wat nog niet gebruikt is, en waarom

**17 functies zijn nog niet gedemonstreerd** (stand 9 december, avond).

| Groep                             | Functies                                                                            | Wat nodig is                           |
| --------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------- |
| Hebben echte gesprekken nodig     | Analytics, Spotlight, Architect, monitoring, alerts                                 | Een pilot met echte bellers            |
| Hebben jouw beslissing nodig      | Server-/webhook-tools (nieuw publiek endpoint), widget (elke bezoeker kost credits) | Jouw akkoord                           |
| Hebben extra infrastructuur nodig | OpenTelemetry                                                                       | Een collector om naar te sturen        |
| Kunnen nog met de huidige credits | Speech Engine, multimodale invoer, workflows (ook als code), handoff tussen agents  | Een concreet testgeval                 |
| Bewust overgeslagen               | Lipsync, avatars, Dubbing Studio, GenFM                                             | Niets: ze maken de showcase niet beter |

**18 functies kunnen niet op dit abonnement.** Het gaat om:

- stemklonen
- telefonie
- WhatsApp en Slack
- overdracht naar een mens
- redactie en zero retention
- SSO en service-accounts
- private deployments
- de Studio-, Templates- en Image/Video-API's

Daarvoor is een hoger abonnement of goedkeuring van ElevenLabs nodig. **6 functies zijn niet van toepassing**, zoals Medical Scribe en Reception.ai.

## Zijn we nu een elite-gebruiker?

**Qua breedte: ja.** Drie op de vier functies die dit abonnement toelaat, zijn aantoonbaar gebruikt. Elk resultaat heeft een script, een rapport of een live pagina als bewijs. Deze kanalen zijn allemaal gebruikt:

- API
- CLI
- JS- en Python-SDK
- hosted MCP
- agents-as-code
- unit tests
- simulaties
- branches
- Flows
- de web-UI

Wat dit project onderscheidt, is dat functies eerst **gemeten** zijn. Wat slechter scoorde, is niet uitgerold: guardrails, de gestructureerde procedure en de nieuwe spraakherkenning.

**Qua diepte: nog niet helemaal.** Drie dingen ontbreken:

1. **Echte gebruikers.** Er zijn nog geen echte bellers. Alle gesprekken waren synthetisch. Analytics, monitoring en kosten per echt gesprek kunnen pas daarna.
2. **Opgelost op 9 december: productie is bij.** De lookup-fix en de verwijdering van verouderde modellen staan live (`9880e7d`).
3. **Een menselijk oor.** Niemand heeft de muziek en de stemvarianten al beluisterd.

## Afgewerkt op 9 december (avond)

- **Dispatches #08 ingepland** op dinsdag 9 maart 2027 om 08:00 CET en toegevoegd aan philippegodfroy.com (zichtbaar vanaf die datum).
- **Rechten van de API-sleutel:** `watermark` en Audio Native-schrijfrechten zijn toegevoegd, verder is niets veranderd.
  - Herkomstcontrole: 4 van 4 correct. Het watermerk bleef herkenbaar na bewerking met ffmpeg.
  - Een Audio Native-project is via de API aangemaakt en omgezet.
- **Productie live op `9880e7d`.** Eerst waren twee buildfixes nodig, omdat er op Vercel geen `.git` is. Daarna eerst een preview, dan productie.
  - Nagekeken: health, database, privéroutes, de webhookhandtekening en de live-monitor.
  - Terugdraaien kan met `vercel rollback dpl_34QBk15Q1t3y5nXckoY6jedzKnFL`.
- **Nieuw gebruikt:** spraakeffecten, Dialogue-WebSocket en de Realtime-modellen (Mini en Max).
  - Een beller op een slechte lijn met stadslawaai wordt nog steeds goed verstaan.
  - Realtime Mini is goedkoper en vermijdt trage beurten, maar haalt 54 van de 55 unittests. Daarom is het niet gemerged; Main blijft ongewijzigd.
- **Correctie:** de trage beurt na een onderbreking komt voor, maar niet altijd: 3 van de 48 antwoorden duurden langer dan 3 s. #08 is daarop aangepast.

## Wat jij nog moet doen

1. **Luisteren.** Beluister `public/december/northern-lights-repaired.mp3` en de drie `remix-flemish-preview-*.mp3`. Kies eventueel een stem om op te slaan.
2. **Een keer inloggen op productie** om te zien dat de werkruimte na de deploy werkt. Ik kan dat niet, omdat het jouw operatorcode vraagt.
3. **Product Launch.** Mijn advies is de flow privé te houden.
4. **Optioneel:** een test met een echte microfoon, en een kleine pilot met echte gebruikers. Die pilot is de grootste stap naar "elite".
