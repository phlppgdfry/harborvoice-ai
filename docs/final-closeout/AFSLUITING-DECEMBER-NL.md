# Afsluiting HarborVoice: december 2026

Stand op 10 december 2026. Dit is het eindoverzicht na de creditreset van 7 december. Het vat het werk samen dat nog openstond, wat het opleverde en wat nog niet gebruikt is.

## In één oogopslag

- **91 van de 122 ElevenLabs-functies zijn aantoonbaar gebruikt** (75%). Van de 97 functies die dit abonnement (Creator) toelaat, is dat **94%**. Op 24 november waren het er 63, op 9 december 77. De volledige telling staat in [capability-status.md](capability-status.md).
- **Credits:** 71,224 van 121,000 gebruikt sinds 7 december, dus nog 49,776 over tot de reset op 7 januari 2027. Op 10 december ging er 6,770 naar de laatste functies, waarvan 3,522 naar GenFM en de lipsync-video.
- **Alles wat zonder jou kon, is afgewerkt.** Wat overblijft, vraagt jouw akkoord of echte mensen.

## Wat in december is afgewerkt

| Onderdeel                               | Resultaat                                                                                                                                                                                |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Webhook na elk gesprek                  | Bewezen: elke testoproep leverde een 200 op het productie-endpoint                                                                                                                       |
| Synthetische spraakoproepen             | EN, NL en FR, met onderbrekingen en gemeten reactietijden                                                                                                                                |
| Bug met gesproken referenties           | "HV2048" zonder streepje gevonden en gefixt in de agentprompt (live) en in de code (wacht op de deploy)                                                                                  |
| Guardrails en gestructureerde procedure | Gemeten op een aparte branch en bewust niet gemerged: ze maakten de agent slechter of trager                                                                                             |
| Realtime spraakherkenning               | Sneller na een onderbreking, maar Franse referenties werden niet herkend, dus niet overgenomen                                                                                           |
| Audio                                   | WebSocket-latency, herkenning met twee kanalen, drie geluidseffecten                                                                                                                     |
| Muziekreparatie                         | Northern Lights: intro en outro naadloos bij poging 4                                                                                                                                    |
| Stem-remix                              | Drie Vlaamse varianten. De spraakherkenning hoort in alle drie de volledige zin, met alleen verschillen in schrijfwijze. Voorbeeld 1 ("Goeiedag") is op 10 december opgeslagen als stem. |
| Flows-agent en beeldbewerking           | Flow met twee stappen, de mok blijft identiek en er staat geen tekst op het beeld                                                                                                        |
| Audio Native                            | Voorleesspeler live op een Learn-pagina (1:12)                                                                                                                                           |
| Product Launch                          | Opnieuw geprobeerd, maar de kwaliteitspoort faalde (een verzonnen stop op het deksel). Niet gepubliceerd.                                                                                |
| Live-monitor                            | Faalde sinds 8 december omdat een kop over twee regels liep. Gefixt in PR #26: de site is weer volledig groen.                                                                           |
| Dispatches #08                          | Geschreven met alleen gemeten resultaten. Staat als concept in Beehiiv.                                                                                                                  |

## Wat nog niet gebruikt is, en waarom

Op 10 december zijn 14 van de 17 openstaande functies gebruikt (zie hieronder). Er blijven er drie over:

| Functie         | Stand                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Alerts          | Ingesteld en teruggelezen, maar er is nog geen alert afgegaan. Dat gebeurt pas bij echte fouten.                         |
| Live monitoring | Kan niet: ElevenLabs geeft dit alleen aan Enterprise-klanten (de API antwoordt `monitoring_enterprise_only`).            |
| Dubbing Studio  | Niet gedaan. Dubbing zelf is in november gebruikt. Een nieuwe dub van 27 seconden kost 6,088 credits, voor weinig extra. |

**19 functies kunnen niet op dit abonnement.** Het gaat om:

- stemklonen
- telefonie
- WhatsApp en Slack
- overdracht naar een mens
- redactie en zero retention
- SSO en service-accounts
- private deployments
- de Studio-, Templates- en Image/Video-API's
- live monitoring (alleen Enterprise)

Daarvoor is een hoger abonnement of goedkeuring van ElevenLabs nodig. **6 functies zijn niet van toepassing**, zoals Medical Scribe en Reception.ai.

## Zijn we nu een elite-gebruiker?

**Qua breedte: ja, bijna volledig.** 91 van de 97 functies die dit abonnement toelaat, zijn aantoonbaar gebruikt (94%). Elk resultaat heeft een script, een rapport of een live pagina als bewijs. Deze kanalen zijn allemaal gebruikt:

- API en WebSockets
- CLI
- JS- en Python-SDK
- hosted MCP
- agents-as-code
- unit tests en simulaties
- branches en workflows
- Flows en Studio
- de web-UI, inclusief Architect

Wat dit project onderscheidt, is dat functies eerst **gemeten** zijn. Wat slechter scoorde, is niet uitgerold: guardrails, de gestructureerde procedure, de nieuwe spraakherkenning en de Realtime-modellen.

**Qua diepte: nog niet helemaal.** Twee dingen ontbreken nog:

1. **Echte gebruikers.** Alle gesprekken waren synthetisch of een test van de ontwikkelaar. Analytics, alerts en kosten per echt gesprek zeggen pas iets na een pilot.
2. **Een menselijk oor.** Niemand heeft de muziek, de stemvarianten, de GenFM-podcast en de lipsync-video al beluisterd.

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

## Afgewerkt op 10 december

Alles staat met cijfers in [december/README.md](../december/README.md#the-last-unused-features-10-dec).

- **Spotlight en Architect.** Spotlight toonde 2,3% geslaagde gesprekken. Architect vond de oorzaak: een criterium gaf "unknown" als er niet over escalatie gesproken werd, en dan telt het hele gesprek niet als geslaagd.
- **Evaluatie gerepareerd (Main).** Een onderwerp dat niet ter sprake komt, telt nu als geslaagd, tenzij Nora iets onwaars beweert. Een controlegesprek scoort nu op alle drie de criteria "success".
- **Alerts (Main):** bij te veel mislukte gesprekken of toolfouten gaat er een melding naar de bestaande, ondertekende webhook.
- **OpenTelemetry.** De trace van een gesprek ging naar een echte OTLP-collector (Vector, lokaal): 42 spans uit 4 gesprekken.
- **Speech Engine** met een eigen server zonder LLM: 4 van de 4 antwoorden juist, mediaan 0,94 s.
- **Workflow met overdracht** (testbranch). Een beller die blijft aandringen op vrijgave, gaat naar een aparte "Customs desk"-agent. Die weigert ook een vrijgavetijd te beloven.
- **Webhook-tool** (testbranch) die de publieke statuspagina leest.
- **Beeldinvoer** (testbranch). Nora las "HV-2049" van een foto van een vrachtlabel.
  - **Bevinding:** op Main staat beeldinvoer aan, maar het huidige taalmodel weigert afbeeldingen.
- **Widget (Main).** Tekstchat met een beoordeling op het einde.
  - **Bevinding:** de tekstchat werkte pas nadat de "text_only"-override was toegestaan.
- **GenFM-podcast** (1:16). GenFM verzon dat de beller naar "a live agent" ging; dat is vóór het genereren verbeterd.
- **Lipsync-video** met een stock-avatar en een zin van Nora.
- **Stem opgeslagen:** "HarborVoice · Flemish Dispatcher (remix)".

**Niet gedaan, met reden:**

- **Dubbing Studio:** te duur voor wat het toevoegt.
- **Live monitoring:** alleen voor Enterprise.
- **Doorsturen naar je Grafana Cloud-lab:** werd tegengehouden, omdat het token bij een ander project hoort. Dat beslis jij.
- **API-sleutelrechten voor Studio en Dubbing:** niet uitgebreid. Ik heb de web-app gebruikt.

## Wat jij nog moet doen

1. **Luisteren en kijken.**
   - `public/december/northern-lights-repaired.mp3`
   - de opgeslagen Vlaamse stem
   - de GenFM-podcast in Studio (project "Nora: The Voice Agent Revolutionizing Logistics")
   - de lipsync-video bij Image & Video → History
2. **Eén keer inloggen op productie** om te zien dat de werkruimte na de deploy werkt. Ik kan dat niet, omdat het jouw operatorcode vraagt.
3. **Beslissen over je Grafana Cloud-lab:** wil je dat de traces van Nora daar ook naartoe gaan? Dan gebruik ik het token van dat lab.
4. **Product Launch.** Mijn advies is de flow privé te houden.
5. **Optioneel:**
   - een test met een echte microfoon
   - een kleine pilot met echte bellers; die maakt analytics en alerts pas echt zinvol
