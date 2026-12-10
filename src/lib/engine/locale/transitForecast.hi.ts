// Hindi display strings for src/lib/engine/transitForecast.ts — ids/enums stay English.

import type { ForecastAreaId } from '@/lib/engine/transitForecastAreas'

export const FORECAST_AREA_LABELS_HI: Record<ForecastAreaId, string> = {
  career: 'करियर और प्रतिष्ठा',
  wealth: 'धन और लाभ',
  relationships: 'संबंध',
  home: 'घर और परिवार',
  health: 'स्वास्थ्य और ऊर्जा',
  growth: 'शिक्षा और अध्यात्म',
}

export const TRANSIT_FORECAST_HI = {
  ordinal: {
    1: '१',
    2: '२',
    3: '३',
    4: '४',
    5: '५',
    6: '६',
    7: '७',
    8: '८',
    9: '९',
    10: '१०',
    11: '११',
    12: '१२',
  } as Record<number, string>,

  status: {
    favourable: 'शुभ',
    challenging: 'चुनौतीपूर्ण',
    vedha: '{planet} द्वारा वेध',
    vedhaFallback: 'वेध',
    vipareeta: 'प्रतिकूल, पर {planet} से शमित (विपरीत वेध)',
  },

  driver: {
    line: '{planet} {sign} में — चंद्र से {house} ({status})',
    bindus: '{n} भावाष्टकवर्ग बिंदु{qual}',
    strong: ' (बलवान)',
    natalStrong: 'जन्म कुंडली में बलवान',
    natalWeak: 'जन्म कुंडली में दुर्बल',
    good: ' (शुभ)',
    weak: ' (दुर्बल)',
    dashaAmp: '{role} स्वामी — फल प्रबल',
  },

  notes: {
    juTransit: 'गुरु {house} ({sign}) में गोचर',
    juAspect: 'गुरु {house} ({sign}) पर दृष्टि',
    saTransit: 'शनि {house} में गोचर — {effect}',
    saAspect: 'शनि {house} पर दृष्टि — {effect}',
    saUpachaya: 'धीमी, अर्जित वृद्धि',
    saPressure: 'दबाव और पुनर्गठन',
    double: 'द्वि-गोचर (गुरु + शनि) {house} पर — घटना-योग्य',
    doubleLord: 'द्वि-गोचर (गुरु + शनि) {house} भाव या उसके स्वामी {planet} पर — घटना-योग्य',
    node: '{planet} {house} पर — {effect}',
    raEffect: 'प्रबल, अस्थिर',
    keEffect: 'विरक्ति, कर्मिक',
    mdLord: '{house} स्वामी {planet} महादशा चला रहे हैं',
    adLord: '{house} स्वामी {planet} अंतर्दशा चला रहे हैं',
    dashaQuiet: 'आपकी चल रही दशा ({lords}) इस क्षेत्र से नहीं जुड़ी, इसलिए यहाँ के गोचर हल्के रूप में दिखते हैं।',
  },

  kakshya: {
    lagna: 'लग्न',
    nowGood: '{planet} {sign} की {lord} कक्ष्या ({range}) में {end} तक है। {lord} ने यहाँ बिंदु दिया है, इसलिए {planet} के फल अभी दिख सकते हैं।',
    nowWait: '{planet} {sign} की {lord} कक्ष्या ({range}) में {end} तक है। {lord} ने यहाँ बिंदु नहीं दिया, इसलिए {planet} के फल रुके रहते हैं।',
    next: ' अगली सक्रिय अवधि: {start} से ({lord} कक्ष्या)।',
  },

  ingress: {
    label: '{planet} {sign} में प्रवेश',
    detail: 'आपके {hL} भाव ({topics}) में प्रवेश। चंद्र राशि से {hM} — {status}{bindus}।',
    bindus: ', अष्टकवर्ग {n}/8 बिंदु',
  },

  station: {
    labelDirect: '{planet} वक्र से सीधा',
    labelRetro: '{planet} वक्री',
    detailDirect:
      '{planet} {sign} में, आपके {house} भाव में, फिर से आगे बढ़ते हैं। {topics} से जुड़े रुके विषय गति पकड़ते हैं।',
    detailRetro:
      '{planet} {sign} में, आपके {house} भाव में, वक्री होते हैं। {topics} से जुड़े विषयों की समीक्षा करें; निर्णय थोपने के बजाय दोबारा योजना बनाएँ।',
  },

  dasha: {
    label: '{md} / {ad} आरंभ',
    detail:
      'विंशोत्तरी अंतर्दशा {ad} महादशा {md} के अधीन — इन दोनों स्वामियों का गोचर अब सबसे अधिक भार रखता है।',
  },

  window: {
    fav: 'अनुकूल अवधि, {drivers} की सहायता से; {area} को सबसे अधिक लाभ।',
    caution: 'दबाव की अवधि, {drivers} के कारण; {area} संबंधी निर्णय धीरे-धीरे लें।',
    balanced: 'संतुलित गोचर',
    mixed: 'मिश्रित गोचर',
  },

  driverShort: '{planet} (चंद्र राशि से {house})',

  headline: {
    mood: {
      supportive: 'अनुकूल चरण',
      mild: 'हल्का अनुकूल चरण',
      balanced: 'संतुलित चरण',
      testing: 'परीक्षण चरण',
      pressure: 'उच्च-दबाव चरण',
    },
    leadPos: '{planet} (चंद्र राशि से {house}) सबसे अधिक सहायक है',
    leadNeg: '{planet} (चंद्र राशि से {house}) सबसे अधिक दबाव डालता है',
    leadNone: 'कोई एक गोचर हावी नहीं',
    dirUp: 'अगले माह में सुधार',
    dirDown: 'अगले माह में दबाव बढ़ना',
    dirSteady: 'अगले माह स्थिर',
    strongRunning: ' एक प्रबल अवधि {end} तक चल रही है।',
    strongNext: ' अगली प्रबल अवधि: {start} – {end}।',
    bestArea: ' {area} के लिए आगे की सर्वश्रेष्ठ अवधि: {start} – {end}।',
    core: '{mood} ({score}/१००) — {lead}; {dir}.{tail}',
  },

  method: [
    'जन्म चंद्र से गोचर, शास्त्रीय वेध और विपरीत वेध सहित (बृहत् पाराशर होरा शास्त्र / फलदीपिका तालिकाएँ)।',
    'प्रत्येक गोचर को गोचरित राशि में ग्रह के भिन्नाष्टकवर्ग बिंदुओं से मिलाया गया (४ शुभ, ५+ बलवान, ३ या कम दुर्बल)।',
    'चल रही विंशोत्तरी महादशा / अंतर्दशा स्वामी १.३५–१.८× भार रखते हैं — गोचर वही फल देता है जो दशा वादा करती है; जिन जीवन-क्षेत्रों के भावों के स्वामी या उनमें बैठे ग्रह दशा-स्वामी नहीं हैं, वहाँ गोचर हल्के रूप में दिखते हैं।',
    'जन्म कुंडली में बलवान ग्रह (उच्च, मूलत्रिकोण, स्वराशि) शुभ गोचर का पूरा फल और अशुभ गोचर का हल्का फल देता है; नीच ग्रह इसका उल्टा।',
    'कक्ष्या समय: प्रत्येक राशि आठ 3°45′ भागों में बँटी है, जिनके स्वामी शनि, गुरु, मंगल, सूर्य, शुक्र, बुध, चंद्र और लग्न हैं। गुरु और शनि तब फल देते हैं जब वे ऐसे भाग से गुज़रते हैं जिसके स्वामी ने बिंदु दिया हो।',
    'जीवन क्षेत्र लग्न से भाव पढ़ते हैं: गुरु/शनि गोचर या दृष्टि, द्वि-गोचर, छाया ग्रह, मंगल, भाव राशि का सर्वाष्टकवर्ग और भाव-स्वामी दशा।',
    'शनि, छाया ग्रह और मंगल उपचय भावों (३, ६, १०, ११) में वृद्धि गिने जाते हैं और अन्यत्र दबाव।',
  ],
} as const
