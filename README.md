# Ljósleiðarinn — forsíðuhugmynd

Ein forsíða. Ekki endurgerð á öllum vef Ljósleiðarans, ekki nýtt vörumerki.
Tilgangurinn er að sýna hvernig núverandi vörumerki Ljósleiðarans — bleiki
liturinn, merkið, röddin — getur birst í mun þroskaðri og eftirminnilegri
framsetningu.

![Forsíðan í heild](preview-desktop.jpg)

![Í síma](preview-mobile.jpg)

**Keyrsla:** kyrrstæð síða, engin byggingarskref.

```
python3 -m http.server 8000     # eða hvaða staðbundinn vefþjónn sem er
```

Opnaðu `http://localhost:8000`. Letur er hýst á staðnum, svo síðan þarf
vefþjón (ekki `file://`) til að hlaða `woff2`-skrám.

---

## Hugmyndin: ljós inni í gleri

Ein sjónræn hugmynd stýrir öllu: **einn gagnsær glerþráður með bleiku ljósi
inni í sér.** Ekki nettengslamyndir, ekki punktar og línur, ekki blár
ljómandi hnöttur.

Þráðurinn er teiknaður í SVG í lögum sem líkja eftir efninu:

| Lag | Hlutverk |
|---|---|
| skuggi | sest þráðurinn á flötinn |
| ysta brún + hjúpur | ytra byrði glersins |
| glerbolur | gagnsæi og fylling |
| speglun (færð upp fyrir miðju) | gerir strokið að sívalningi, ekki flatri línu |
| litrofsbrún, 1px | ljósdreifing við glerbrún — bleikt/fölblátt, notað sparlega |
| kjarni + ljómi | ljósið sjálft í bleikum vörumerkjalit |

Dýptarskerpa fæst með þremur afritum af sömu braut, hverju með sinni
óskerpu og maska: næsti hlutinn er úr fókus, miðjan skörp, fjarlægi hlutinn
mjúkur aftur. Þráðurinn liggur ekki einfaldlega vinstri → hægri heldur
sveigir að myndavélinni, fer út fyrir rammann og bak við letrið.

### Ljósbrot (§15)

Þar sem þráðurinn liggur yfir letur er afrit af textanum klippt niður í
mjóa rönd meðfram brautinni og fært til um 4px. Röndin er reiknuð úr
raunverulegri braut þráðarins (normalvigrar meðfram henni), svo hún fylgir
sveigjunni nákvæmlega. Þetta er gler — ekki vatn — svo hreyfingin er engin,
aðeins hliðrun.

### Ljóspúlsinn (§16)

Þegar síðan hleðst berst einn afmarkaður bleikur púls inn í þráðinn og
ferðast eftir honum. Þegar hann kemur á leiðarenda birtist efni hetjunnar.
Um 980ms. Svo stöðvast það — engin endalaus lykkja.

Púlsinn tengist líka heimilisfangsleitinni: dauf hreyfing við fókus, einn
sterkur púls við innsendingu.

---

## Uppbygging

```
01  HERO             þráður + „Allt mögulegt mögulegt.“ + Get ég tengst?
02  ÞRÁÐURINN        efnið sjálft og hvað það ber
03  TÍU GÍG          glerletur, þráðurinn fer bak við það
04  MÖGULEIKARNIR    einn gluggi, fjögur orð, ljósið færist til
05  HEIMILI/FYRIRTÆKI tvö ástönd, skipt um brennipunkt
06  INNVIÐIRNIR      raunverulegar framkvæmdamyndir, opið net, umfang
    FRÉTTIR          ein frétt + Sendu okkur línu
07  GET ÉG TENGST?   sama aðgerð og í upphafi — síðan byrjar og endar á tengingu
```

## „Get ég tengst?“

Meginaðgerð síðunnar, ekki falin í valmynd. Hún birtist á þremur stöðum:
í hausnum, í hetjunni (sýnileg án þess að skruna, líka í síma) og í
lokakaflanum.

Reiturinn er ekki kassi heldur botnlína sem bleikt ljós ferðast yfir við
fókus. **Engin uppfletting er fundin upp** — við innsendingu keyrir
ljóspúlsinn og notandanum er vísað á raunverulegu leitina á
`ljosleidarinn.is`.

---

## Vörumerkið

* **Merkið er óbreytt.** Opinberu skrárnar af `ljosleidarinn.is/markadsefni`
  (bleik og hvít útgáfa), aðeins snyrtar og stærðarbreyttar.
* **Bleiki liturinn `#C01082`** er lesinn beint úr merkinu og staðfestur í
  stílskrá núverandi vefs.
* Stoðlitir: optical white `#F7F6F4`, glass `#E8E9E8`, svart `#0B0A0B`,
  kol `#1B191B`, fölbleikt `#F6EAF2` / `#FBF3F8`.
* Letur vefsins er **Simplon Norm** (leyfisskylt). Hér er notað **Inter**
  sem nákominn, frjáls staðgengill, ásamt **IBM Plex Mono** fyrir
  tæknileg smámerki. Í raunútfærslu færi Simplon Norm inn í staðinn.
* Enginn blár halli, enginn gullinn lúxus, ekkert neon.

## Textinn

Nánast allur texti er **orðréttur af núverandi vef Ljósleiðarans**:

| Efni | Uppruni |
|---|---|
| „Ljósleiðarinn gerir allt mögulegt mögulegt“ | forsíða |
| „byggir upp og rekur stafræna innviði…“ | forsíða |
| „Sláðu inn götuheiti í nefnifalli og húsnúmer“ | leitarreitur forsíðu |
| 10 gígabitar, var áður 1 gígabiti | frétt um TÍU GÍG |
| tilvitnun Dagnýjar Jóhannesdóttur | sama frétt |
| „Hraði frá 50 og upp í 10.000 megabita“ + listinn | Fyrirtæki |
| Ein heimsókn, skrefin fimm | Heimili |
| streymi / fjarfundir / netleikir / myndlyklar | Heimili |
| þjónustusvæðið, 16 byggðir | Þéttbýli |
| opið net, Gagnaveita Reykjavíkur 2007, Orkuveitan | Starfsemi og skipulag |
| yfir 100.000 heimili | forsíða |
| Sendu okkur línu | forsíða |
| fréttin um Ljósleiðaradeildina | fréttasíða |
| Bæjarhálsi 1, 516 7777, opnunartími, kt., vsk. | fótur |

Engar afkastatölur, þjónustuloforð eða samstarfsaðilar eru fundnir upp.
Merki fjarskiptafélaga eru hvergi sýnd — „opið net“ er sýnt sem hugtak:
einir innviðir, margar þjónustuleiðir.

## Myndefnið

Öll ljósmyndun er **raunverulegt myndefni Ljósleiðarans**, sótt af vef
félagsins og skorið í ritstjórnarleg snið: plógur að leggja ídráttarrör úr
lofti, kefli og rör í nærmynd, vinnuvélar yfir á, bifreið félagsins í hrauni,
fáninn, Ljósleiðaradeildin, fréttamyndin.

Ljósfræðin — þræðirnir, glerið, ljósbrotið, glerletrið — er **öll teiknuð í
CSS og SVG**. Engin þung WebGL, ekkert rauntíma-ljóstæknilíkan.

> **Það sem vantar fyrir raunútfærslu:** myndataka innan úr íslenskum
> heimilum og fyrirtækjum (streymi, fjarfundir, netleikir, rekstur) og eitt
> skjalasafnsljósmynd fyrir söguþáttinn. Þar sem slíkt myndefni er ekki til
> í safni félagsins nota kaflarnir 04 og 05 ljósfræðilegar plötur í staðinn
> — þær eru hluti af sjónmálinu, ekki staðgenglar fyrir myndir sem eiga að
> koma. Söguþátturinn er leystur með texta (Gagnaveita Reykjavíkur 2007 →
> TÍU GÍG) í stað mynda­pars.

---

## Aðgengi

* Merkingarbær HTML, ein `h1`, kaflar með fyrirsagnastigveldi.
* Litastyrkur: gagnsæisþrepin eru stillt á WCAG AA — 4.5:1 fyrir smátexta,
  3:1 fyrir stórt letur, bæði á optical white og á svörtu.
* Sýnileg fókusmörk alls staðar, þau skipta um lit á dökkum köflum.
* Lyklaborð: örvatakkar í Heimili/Fyrirtæki og í Möguleikunum,
  „Beint í aðalefni“ stökkhlekkur, valmynd í síma með `aria-expanded`.
* Ljósbrot, óskerpa og gagnsæi liggja aldrei ofan á lesmáli þannig að
  það verði ólæsilegt — glerið fer **bak við** letrið.
* `prefers-reduced-motion`: púlsinn hverfur, ljósbrotsafritið er falið,
  linsuskiptin verða samstundis, allt efni birtist strax. Sjónræna
  hugmyndin lifir án hreyfingar.
* Snertifletir eru rúmir, `Athuga` er alvöru `submit`-hnappur í `form`.

## Í síma

Ekki afskorin skjáborðsmynd: þráðurinn snýst í lóðrétta samsetningu og
dýptarskerpan snýst með honum. Púlsinn fer einu sinni niður. Röðin er
merki → fyrirsögn → stutt lýsing → **Get ég tengst?** Leitin er sýnileg
áður en vörumerkjasagan byrjar, því þetta er nytjavefur líka.

## Skrár

```
index.html
assets/css/ljosleidarinn.css     hönnunarkerfið
assets/js/ljosleidarinn.js       Fibre (glerþráðurinn), Refractor (ljósbrot), víxlun
assets/fonts/                    Inter + IBM Plex Mono, hýst á staðnum
assets/img/                      merki + myndefni Ljósleiðarans, skorið og þjappað
```

Engin byggingarskref, engin ytri köll, engin rakning.

---

Hugmyndaútfærsla. Ekki opinber vefur Ljósleiðarans. Texti, myndefni og merki
eru í eigu Ljósleiðarans ehf.
