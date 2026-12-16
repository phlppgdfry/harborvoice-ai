# Your own voice: recording and cloning

Prepared 16 December 2026. Your plan (Creator) allows both Instant Voice Cloning (IVC) and Professional Voice Cloning (PVC, 1 slot); `voice_slots_used` is 4 of 30. Only you can do the recording, and PVC also asks you to read a short verification text live in the app.

## Recording (10 minutes, for IVC)

- Quiet room, no music, no echo (a bedroom with curtains is better than a kitchen). Phone or laptop mic 20–30 cm from your mouth; a headset mic is fine.
- macOS: **QuickTime Player → File → New Audio Recording**, or the Voice Memos app. Save as `.m4a`.
- Read the text below at your normal speed and in your normal voice, as if you were explaining it to a colleague. 90 seconds to 3 minutes in total. Mistakes do not matter: pause, then repeat the sentence. Do not whisper or act.
- More audio is **not** better for IVC: above 3 minutes the result rarely improves.

### Dutch (main)

> Goeiedag, ik ben Philippe. Ik bouw software voor havens en logistiek, vooral rond Zeebrugge.
> Een terminal draait dag en nacht. Schepen komen binnen, containers worden gelost, en vrachtwagens wachten aan de poort.
> Als er iets misloopt, wil een chauffeur maar één ding weten: waar staat mijn container, en wanneer mag ik vertrekken?
> Daarom maakte ik HarborVoice, een stemassistent die in het Nederlands, Frans en Engels antwoordt.
> Ze zoekt een zending op, zegt eerlijk wat ze niet weet, en geeft nooit vracht vrij die de douane tegenhoudt.
> Dat klinkt eenvoudig, maar het moeilijkste is niet de technologie. Het moeilijkste is zorgen dat het systeem nooit iets belooft wat niet klopt.
> Ik test daarom alles: honderden gesprekken, met ruis, met onderbrekingen, met mensen die haast hebben.
> En pas als het meetbaar werkt, zet ik het live.
> Referentie H V twintig achtenveertig staat op kade vier, zone C. Douanestatus: tegengehouden. Verwachte vrijgave: morgen om veertien uur dertig.

### English (shorter, so the clone also speaks English with your accent)

> Hello, I'm Philippe. I build software for ports and logistics in Belgium.
> HarborVoice is a voice assistant that answers drivers and planners in Dutch, French and English.
> It looks up a shipment, says honestly what it does not know, and never releases cargo that customs is holding.
> The hard part is not the technology. It is making sure the system never promises something that is not true.

## Making the IVC (I do this, ~1 minute)

Put the file(s) in `~/Desktop/HarborVoice-jouw-stem/` and tell me. I run:

```sh
node --env-file=.env.local --import tsx scripts/december/own-voice-clone.ts --live ~/Desktop/HarborVoice-jouw-stem/*.m4a
```

It checks the files, creates "Philippe Godfroy (own voice, IVC)" with noise removal, lets the clone say one Dutch and one English sentence, transcribes both and writes `docs/december/own-voice-clone.json`. You then listen to `public/december/own-voice-nl.mp3` and `own-voice-en.mp3` and say whether it sounds like you.

## PVC (optional, the "real" clone; only you can do it)

1. Record **at least 30 minutes** (1–2 hours is better) in the same quiet place: read articles, your README, a book chapter. One speaker, no music.
2. elevenlabs.io → **Voices → Create a voice → Professional Voice Clone**. Name it "Philippe Godfroy (PVC)", language Dutch.
3. Upload the recordings, confirm that the voice is your own.
4. **Verify**: the app shows a short text; read it aloud live into the microphone. This is the step nobody can do for you.
5. Training takes a few hours; you get an email. Tell me, and I run the same checks on the PVC voice and add both to the capability status (`ivc`, `pvc`).

## What I will not do with it

The clone stays private in your workspace (no Voice Library sharing unless you ask). Nora keeps Matilda; your voice is for your own demos, narration and the workshop intro.
