# Afsluiting HarborVoice: december 2026

Stand op 14 december 2026. Dit is het eindoverzicht na de creditreset van 7 december. Het vat het werk samen dat nog openstond, wat het opleverde en wat nog niet gebruikt is.

## In één oogopslag

- **92 van de 122 ElevenLabs-functies zijn aantoonbaar gebruikt** (75%). Van de 97 functies die dit abonnement (Creator) toelaat, is dat **95%**. Op 24 november waren het er 63, op 9 december 77, op 10 december 91. Er staat niets meer op "gepland". De volledige telling staat in [capability-status.md](capability-status.md).
- **Credits:** 74,768 van 121,000 gebruikt sinds 7 december, dus nog 46,232 over tot de reset op 7 januari 2027. Op 14 december ging er ongeveer 3,500 naar de nieuwe lipsync-video (2,424), de dubbing-test en de alerttest.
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

Op 10 december zijn 14 van de 17 openstaande functies gebruikt, op 14 december ook Dubbing Studio. Er blijven er twee over:

| Functie         | Stand                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Alerts          | Ingesteld. Op 14 december zijn met opzet 6 toolfouten veroorzaakt, maar er is nog geen alert gezien. Alerting is bij ElevenLabs nog Alpha. |
| Live monitoring | Kan niet: ElevenLabs geeft dit alleen aan Enterprise-klanten (de API antwoordt `monitoring_enterprise_only`).                              |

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

**Qua breedte: ja, bijna volledig.** 92 van de 97 functies die dit abonnement toelaat, zijn aantoonbaar gebruikt (95%). Elk resultaat heeft een script, een rapport of een live pagina als bewijs. Deze kanalen zijn allemaal gebruikt:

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
2. **Een menselijk oor.** Jij zag dat de eerste lipsync-video een vrouw met een mannenstem toonde; die is opnieuw gemaakt. De muziek, de stemvarianten, de GenFM-podcast en de nieuwe video zijn nog door niemand beluisterd.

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

## Afgewerkt op 14 december

- **API-sleutel:** Dubbing en Projects staan nu op schrijven (met jouw akkoord).
  - De Studio-API blijft toch dicht. ElevenLabs zegt dat je daarvoor door hun verkoopteam moet worden vrijgegeven.
- **Dubbing Studio gebruikt.** Een zin van Nora werd in het Nederlands gedubd. In de editor is de vertaling van "je" naar "u" gezet, de zin opnieuw gegenereerd en de Nederlandse versie gerenderd.
  - Bewerken via de API kan niet op dit abonnement.
- **Lipsync-video opnieuw gemaakt.** Jij had gelijk: de eerste video toonde een vrouw met de stem "Eric", de mannenstem die Nora aan de telefoon gebruikt. De nieuwe video heeft dezelfde avatar met een vrouwenstem ("Matilda").
  - Geen van beide video's staat op de site, en ze zijn niet gedownload.
- **Beeldinvoer op Main uitgezet.** Nora's taalmodel weigert afbeeldingen, dus een upload kon alleen mislukken.
- **Alerttest.** In 3 testgesprekken liet ik de zoekfunctie met opzet falen. Nora bleef eerlijk ("de opzoeking lukt nu niet"), maar er is nog geen alert binnengekomen.

## Wat jij nog moet doen

1. **Kijken en luisteren:**
   - de nieuwe lipsync-video (Image & Video → History, 14 december)
   - de Nederlandse render in Dubbing ("HarborVoice Dubbing Studio check")
   - de GenFM-podcast
   - `public/december/northern-lights-repaired.mp3`
   - de opgeslagen Vlaamse stem
2. **Beslissen over Nora's telefoonstem.** Die is sinds het begin "Eric", een mannenstem, terwijl de naam Nora vrouwelijk klinkt. Een andere stem verandert elk gesprek, dus dat beslis jij. Daarna test ik ze opnieuw.
3. **Eén keer inloggen op productie.** Dat vraagt jouw operatorcode, dus dat kan ik niet.
4. **Grafana Cloud-lab:** zeg letterlijk dat ik het token van dat lab mag gebruiken. Pas dan stuur ik de traces daarheen.
5. **Downloaden:** wil je de video, de podcast of de dub op de site? Zeg welke, dan download ik ze.
6. **Studio-API:** kan alleen via het verkoopteam van ElevenLabs.
7. **Product Launch:** mijn advies is de flow privé te houden.
8. **Optioneel:**
   - een test met een echte microfoon
   - een kleine pilot met echte bellers; pas dan zeggen analytics en alerts echt iets
