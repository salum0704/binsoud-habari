# Ukaguzi wa kabla ya kuhamia JSON — Binsoud Habari

## Hali na mipaka

Huu ni waraka wa ukaguzi tu. Hakuna mabadiliko yaliyofanywa kwenye HTML/JavaScript za uzalishaji, Firestore data, au Firestore Security Rules.

Branch hii imetokana na main commit `460f0d3b15397fe7af4c063b8621d63736a4e32f`. Haipaswi kuunganishwa mpaka ukaguzi na majaribio yakamilike na mmiliki aidhinishe.

## Kilichothibitishwa

- Kurasa nyingi za umma hupakua collection nzima ya `articles` kupitia `getCachedSnapshot`, kisha kuchuja kwenye browser.
- Homepage hupakua `articles` na pia `videos`.
- `video.html` hupakua collection nzima ya `videos`; maelezo yake ya ndani yanasema hakuna sharti la `isPublished`. Hivyo video zilizohifadhiwa na admin zinapaswa kubaki zinaonekana kama ilivyo sasa.
- `audio.html` husoma rekodi za audio kutoka `articles`, na hutambua `category === "audio"` pamoja na status `published` au status tupu.
- Kurasa nyingine hazitumii kanuni moja ya status kwa usawa. Kwa mfano `search.html` huchuja `status === "published"`, ilhali homepage na baadhi ya kurasa hukubali status tupu.
- `habari.html` hutafuta kwanza document kwa ID, kisha ina fallback ya kusoma collection nzima. Mabadiliko ya fallback yanahitaji tahadhari ili URL za zamani ziendelee kufanya kazi.
- Workflow `.github/workflows/social-share-pages.yml` huendesha kila saa sita, husoma collections za Firestore, na hufanya push ya faili za `share/` kwenye branch inayotumika.
- Script ya sasa ya social-share pages hufuta folda nzima ya `share/` kabla ya kuijenga upya. Kwa hiyo haipaswi kutumiwa kama msingi wa JSON bila kubadilishwa na kupimwa.

## Hatari zinazopaswa kuepukwa

1. Kutumia filter moja ya status kwa kila ukurasa kunaweza kuficha habari ambazo baadhi ya kurasa zinaonyesha sasa.
2. Kuchukulia audio kama collection tofauti kutavunja mfumo uliopo; rekodi zake ziko ndani ya `articles`.
3. Kuchuja video kwa `status === "published"` kunaweza kuficha video halali.
4. Kuchapisha rekodi zote bila whitelist kunaweza kufichua taarifa za ndani kama `adminEmail` au `authorId`.
5. Kuweka workflow inayofanya push moja kwa moja kwenye main kunaweza kupita utaratibu wa ukaguzi na idhini.
6. Kuendesha export kamili mara kwa mara kunaweza kuongeza Firestore reads badala ya kuzipunguza.
7. Kuondoa fallback ya Firestore kabla JSON haijathibitishwa kutafanya kurasa zishindwe pale faili la JSON linapokosekana au kuchelewa.

## Kazi iliyoongezwa kwenye branch ya majaribio

- `functions/public-data-preview.js` ni helper safi ya kubadilisha rekodi za mfano kuwa data ya umma; haina Firebase import wala kuandika faili.
- Inatumia allowlist ya fields kwa articles na videos, hivyo `adminEmail`, `authorId` na fields zisizoorodheshwa hazitoki.
- Articles zenye `pending`, `rejected`, status nyingine isiyoruhusiwa, `isPublished:false`, au `published:false` zinaondolewa. Status tupu inabaki kwa sababu baadhi ya kurasa za sasa huihesabu kuwa ya umma; kurasa zenye filter kali zaidi bado zinapaswa kutumia filter yao.
- Videos hazichujwi kwa status, kulingana na sera ya sasa kwamba video zilizohifadhiwa na admin huonekana mara moja.
- Audio bado inawakilishwa ndani ya `articles` na fields zake `audioUrl`/`imageUrl` zimehifadhiwa.
- `functions/public-data-preview.test.js` ina majaribio 11 yanayokagua status, audio, video, faragha, timestamp, duplicate IDs, legacy display aliases na tarehe zote zinazotumika na kurasa za umma. Tarehe za Firestore katika fields `date`, `publishDate`, `publishedAt`, `createdAt`, `created_at`, `updatedAt`, `updated_at` na `timestamp` hubadilishwa kuwa ISO strings; maandishi ya tarehe na namba huhifadhiwa kama zilivyo. Allowlist imepanuliwa baada ya ukaguzi wa matumizi ya fields kwenye kurasa za umma: title/headline/name, body/content/details, category aliases, author aliases, image aliases, tarehe, na media aliases za audio/video. Category arrays za maandishi zinahifadhiwa; media objects huruhusiwa tu kupitia `url`, `downloadURL`, `downloadUrl` au `src`. Raw `html` haijajumuishwa kwa tahadhari ya usalama.
- `functions/fixtures/public-data-sample.json` ni data ya mfano tu; ina habari iliyochapishwa, status tupu, pending, audio, video isiyo na status na fields za siri za majaribio.
- `functions/generate-public-data-preview.js` huzalisha `data-preview-sample/articles.json`, `videos.json` na `manifest.json`. Haisomi Firestore, haihitaji secret, haigusi `share/`, na hutengeneza folda ya muda kisha kuthibitisha JSON kabla ya kubadilisha folda ya sample.
- GitHub Actions run `50915181343` imepita kwenye commit `97dd961e3ef3e611829b7323d4bb489f19614810`: majaribio 11/11 yamepita, ikiwemo kuhifadhi maandishi ya tarehe na namba kama zilivyo; sample generator imethibitisha articles 3 (pending imeondolewa) na video 1. [Angalia run](https://github.com/salum0704/binsoud-habari/actions/runs/50915181343). Uhakiki huu ni wa sample pekee, si wa data halisi ya Firestore. Kuendesha: `node --test functions/public-data-preview.test.js` kutoka root ya repo.
- Hizi ni helper na test tu; sample generator haisomi Firestore, hakuna JSON ya umma iliyochapishwa, na hakuna ukurasa wa umma uliobadilishwa. Browser comparison na schema check kwa data halisi iliyosanifiwa bado hazijafanyika.

## Mpango salama wa utekelezaji

### Awamu ya 1 — mkataba wa data

- Tengeneza whitelist ya fields za umma kwa articles na videos.
- Hifadhi document ID, tarehe, title, category, maelezo, picha, na fields nyingine ambazo UI inazitumia kweli.
- Usijumuishe fields za akaunti, utawala, siri, au metadata zisizohitajika.
- Hifadhi tabia tofauti za status kwa kila aina ya maudhui; usibuni sheria mpya ya uchapishaji.

### Awamu ya 2 — JSON ya majaribio bila kubadilisha kurasa

- Tengeneza generator inayotoa JSON kwenye folda tofauti, bila kufuta `share/` wala kubadilisha faili za sasa.
- Ongeza ukaguzi wa schema, idadi ya rekodi, duplicate IDs, tarehe, na JSON validity.
- Usiiunganishe na workflow inayopush main moja kwa moja.
- Tumia data ya mfano iliyosanifiwa kwa majaribio; usihitaji service-account secret ndani ya chat.

### Awamu ya 3 — majaribio ya browser

- Linganisha matokeo ya JSON dhidi ya Firestore kwenye homepage, kategoria, search, audio, video na habari moja moja.
- Jaribu habari yenye status tupu, published, pending, pamoja na video ya kawaida.
- Jaribu ID za zamani, rekodi zilizofutwa, na cache iliyokwisha muda.
- Dumisha fallback ya sasa mpaka matokeo yathibitishwe.

### Awamu ya 4 — uhamishaji wa hatua kwa hatua

- Hamisha ukurasa mmoja tu kwanza kwenye branch ya majaribio.
- Linganisha idadi na maudhui kabla/baada.
- Ongeza ukurasa mwingine baada ya majaribio kupita.
- Main na Firebase Rules zibaki bila kuguswa mpaka kuwe na idhini ya wazi.

## Vigezo vya kukubali

- Hakuna habari iliyochapishwa inayopotea au kubadilika bila sababu.
- Hakuna habari pending inayovuja kwenye JSON ya umma.
- Video zote zinazotakiwa kuonekana bado zinaonekana.
- Audio zinaendelea kupatikana kutoka `articles`.
- Utafutaji na viungo vya habari za zamani vinaendelea kufanya kazi.
- JSON haijumuishi `adminEmail`, `authorId`, au taarifa nyingine za ndani.
- Generator ikishindwa, faili zilizopo za uzalishaji hazifutwi.
- Hakuna push/merge ya main bila idhini ya mmiliki.

## Uamuzi wa sasa

Hakuna mabadiliko ya uzalishaji yanayopendekezwa katika hatua hii. Kwanza kamilisha mkataba wa data na JSON generator ya majaribio; usibadilishe readers wa umma mpaka ulinganisho wa matokeo ukamilike.


## Ukaguzi wa njia ya kuunganisha JSON na tovuti

Ukaguzi wa ziada wa faili za `main` umeonyesha mambo yafuatayo:

- `assets/firestore-cache.js` bado hufanya `getDocs(collection(...))` kwa collection nzima pale cache ya browser inapokosekana au ku-expire. Hii ndiyo tabia tunayotaka kuondoa hatua kwa hatua baada ya JSON kuthibitishwa.
- `functions/generate-share-pages.js` si generator salama ya JSON ya umma. Inasoma collections zote, inaandika ndani ya `share/`, na hutumia filter moja ya `isPublished` kwa articles na videos. Hilo halilingani na sera ya sasa ya video kwamba kila video iliyohifadhiwa na admin huonekana mara moja.
- Workflow `.github/workflows/social-share-pages.yml` ina ruhusa ya `contents: write`, huendesha kwa ratiba ya kila saa sita, na mwisho hufanya `git push` kwenye branch iliyo-checkout. Kwa hiyo haitatumika kama msingi wa workflow mpya ya JSON; hatuta-run au kuibadilisha kwa kazi hii.
- Repo ina `functions/package.json` na Firebase Admin SDK, lakini hakuna sababu ya kuongeza Firebase reads kwa kila mgeni. Data ya JSON inapaswa kuzalishwa upande wa server kwa ratiba inayodhibitiwa, kisha kutolewa kama faili tuli kupitia hosting/CDN.
- Tovuti ya sasa hutumia GitHub Pages URL. `firebase.json` ni mipangilio ya Firebase Hosting na haithibitishi kuwa GitHub Pages inatumia Firebase Hosting. Kwa hiyo hatua ya kwanza ya integration itakuwa preview ya static files kwenye branch, si kubadili hosting provider.

### Muundo unaopendekezwa kwa awamu ya majaribio

1. Tengeneza faili tofauti za public data, kwa mfano `data/articles.json`, `data/videos.json` na `data/manifest.json`; usitumie folda ya `share/`.
2. Generator itumie allowlist iliyopimwa, ihifadhi sera tofauti za article/video, na iandike kwanza kwenye temporary directory kabla ya kubadilisha output.
3. Kila JSON iwe na `generatedAt`, schema version na counts ili browser iweze kuthibitisha kama data imekamilika.
4. Browser reader mpya itaanza kama module tofauti kwenye branch ya preview. Itajaribu JSON kwanza, lakini itaendelea na reader ya Firestore kama fallback mpaka browser tests na comparison zikamilike.
5. Usifanye scheduled workflow yenye push ya moja kwa moja kwenye `main`. Kwanza jaribu workflow ya manual kwenye branch ya preview, bila kuendesha export halisi wala kuhitaji secrets kwenye chat.
6. Baada ya data halisi kuthibitishwa, pima idadi ya reads na ulinganishe homepage, categories, search, audio, video na article details kabla ya kuomba idhini ya merge.

### Kizuizi cha sasa

Hakuna export ya Firestore halisi iliyofanyika. Hatuna ushahidi wa kutosha kuthibitisha field shapes zote, idadi ya data, au kama URL za media zinakuja kama strings au objects. Kwa hiyo hakuna reader wa umma aliyebadilishwa, na hakuna ahadi kwamba quota tayari imetatuliwa.


## Msomaji wa JSON wa majaribio (haujaunganishwa na kurasa)

Imeongezwa module `assets/public-json-preview.mjs` pamoja na tests zake `functions/public-json-preview-reader.test.mjs`. Module hii ni ya majaribio pekee; hakuna HTML ya umma inayoi-import.

- Inaruhusu kusoma `articles.json` na `videos.json` pekee.
- Husoma manifest kwanza na kuhakiki schema version, tarehe ya kutengenezwa na idadi ya records.
- Hukataa JSON yenye idadi isiyolingana, rekodi isiyo na ID, au duplicate IDs.
- Huhifadhi matokeo ya mwisho yaliyothibitishwa kwenye memory ya ukurasa; refresh ikishindwa, hutumia nakala hiyo badala ya kupeleka data batili kwa UI.
- Huunganisha maombi yanayoendelea ya collection moja ili yasifanye fetch mbili kwa wakati mmoja.
- Workflow ya preview sasa inaendesha tests za helper ya data na tests za msomaji wa JSON.

Hii bado haijathibitisha JSON ya Firestore halisi, haijapunguza reads za production, na haijaunganishwa na homepage au kurasa nyingine. Inahitaji Actions run mpya na baadaye browser tests kabla ya hatua inayofuata.
