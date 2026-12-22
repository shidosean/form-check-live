/* Dishes of the world, as normally served where they come from.
   name | other names | portion and what drives the calories | grams | kcal low | kcal high | protein g | countries ($XXX = whole region) */
const REGION = {
  SEA: 'TH VN LA KH MM MY SG ID PH BN TL', EAS: 'CN HK TW MO MN', NEA: 'JP KR KP', SAS: 'IN PK BD LK NP BT MV AF', CAS: 'KZ KG TJ TM UZ', CAU: 'AM AZ GE',
  GLF: 'SA AE QA KW BH OM YE IQ IR', LEV: 'LB SY JO PS IL TR CY', NAF: 'MA DZ TN LY EG', WAF: 'NG GH SN GM ML BF NE CI TG BJ GN GW SL LR CV MR',
  CAF: 'CM CF TD CG CD GA GQ ST AO', EAF: 'KE TZ UG RW BI SO DJ ET ER SS SD MG KM MU SC', SAF: 'ZA ZW ZM MW MZ NA BW LS SZ',
  NEU: 'GB IE IS NO SE FI DK', WEU: 'FR BE NL LU DE AT CH LI MC', SEU: 'IT ES PT GR MT AD SM', EEU: 'PL CZ SK HU RO BG MD UA BY RU LT LV EE', BAL: 'AL BA HR ME MK RS SI',
  NAM: 'US CA', CAM: 'MX GT SV HN NI CR PA BZ', CAR: 'CU DO HT JM PR TT BB BS AG DM GD KN LC VC', SAM: 'AR UY PY CL BO PE EC CO VE BR GY SR', OCE: 'AU NZ', PAC: 'FJ PG SB VU WS TO TV KI NR PW FM MH'
};
for (const r in REGION) REGION[r] = REGION[r].split(' ');
/* what usually moves the number in that part of the world */
const WATCH = {
  SEA: 'Coconut cream, palm sugar and wok oil move the number most. Curries and fried noodles carry far more than clear soups.',
  EAS: 'Wok oil is the hidden part: 2 to 3 tablespoons in one shared stir-fry is normal. Steamed and soup dishes are much lighter.',
  NEA: 'Broth and rice are mild. Panko frying, mayonnaise and fatty ramen broth or pork belly are the big jumps.',
  SAS: 'Ghee, oil and cream in the gravy matter more than the spice. Fried breads and samosas soak up the most.',
  CAS: 'Lamb fat and oil sit at the bottom of plov and inside manti. Leave the pool of fat and you save a lot.',
  CAU: 'Cheese breads and butter are the heavy part. Grilled meat with herbs is lighter than it looks.',
  GLF: 'Rice platters are huge and cooked in stock and ghee. Half a platter is often a full meal.',
  LEV: 'Olive oil and tahini are poured freely. Healthy fats, but still about 120 calories a tablespoon for oil.',
  NAF: 'Couscous and tagines are moderate. Added oil, fried pastries and very sweet mint tea add up.',
  WAF: 'The swallow (fufu, pounded yam, banku) and the palm oil or groundnut in the soup are where the calories sit.',
  CAF: 'Cassava staples and palm oil or groundnut sauces drive the total. Grilled fish is the light part.',
  EAF: 'Ugali or injera is most of the plate. Fried dough, coconut rice and spiced butter push it up.',
  SAF: 'Pap portions are large, and braai meat and boerewors are fatty. Relish and greens are light.',
  NEU: 'Butter, cream sauces and batter are the drivers. Oily fish is rich, but filling and high in protein.',
  WEU: 'Butter, cream and cheese finish most restaurant sauces. Bread and fries on the side are easy to forget.',
  SEU: 'Olive oil is poured, not measured. Cheese, cured meat and bread before the meal count too.',
  EEU: 'Sour cream, lard and fried crumbs on top make the difference. Clear soups are light.',
  BAL: 'Grilled minced meat, filo pastry and kajmak are rich. Salads and bean soups are lighter.',
  NAM: 'Sides, sauces, refills and cheese often equal the main dish. Many plates are two portions.',
  CAM: 'Corn dough is moderate. Lard in beans and tamales, frying, cheese and crema add the rest.',
  CAR: 'Rice and peas with coconut milk, fried plantain and fried chicken are the big ones.',
  SAM: 'Beef cuts are large, and corn or pastry snacks are dense. Fried empanadas beat baked ones by a lot.',
  OCE: 'Pies, battered fish and big brunch plates are the heavy choices. Grilled seafood and salads are not.',
  PAC: 'Coconut cream and big servings of taro, cassava or rice drive the total. Fresh fish is light.'
};
const WORLD = `
Nasi lemak|coconut rice sambal|Coconut rice, egg, anchovies, peanuts|210|480|600|14|MY SG BN
Nasi lemak with fried chicken|nasi lemak ayam|Coconut rice, fried chicken, egg|400|800|960|36|MY SG BN
Char kway teow|char kuey teow,ckt|1 plate, lard or oil and sweet sauce|384|680|800|24|MY SG BN
Mee siam||1 plate, tamarind gravy|400|520|700|20|MY SG
Roti canai|roti,roti prata,paratha curry|2 pieces with dal or curry|200|450|620|13|MY SG BN
Murtabak||1 stuffed with mutton, with curry|380|850|1100|42|MY SG BN SA YE
Beef ball noodle soup|beef kway teow soup|1 bowl|550|450|650|30|SG MY VN
Kaya toast|kaya toast eggs|2 slices, coconut jam, butter|100|330|430|7|SG MY
Ambuyat|sago starch ambuyat|Sago starch with fish and dip|350|380|520|18|BN MY
Gado gado|gado-gado|Vegetables, egg, tofu, peanut sauce|350|430|600|22|ID TL
Soto ayam|chicken soto|1 bowl, turmeric chicken broth, noodles|450|300|430|24|ID TL SR
Nasi padang|padang rice|Rice with rendang, egg and curry gravy|450|750|1000|35|ID
Bakso|meatball soup|1 bowl with noodles|450|350|500|22|ID
Martabak manis|terang bulan|2 slices, butter, sugar, peanut|150|480|600|9|ID
Ikan bakar|grilled fish banana leaf|1 whole fish, sweet soy|250|300|420|42|ID MY TL
Ikan sabuko|tamarind fish timor|1 fish portion with basil|220|230|330|34|TL
Batar daan|corn pumpkin mung bean|1 bowl|350|300|420|12|TL
Sinigang|pork sinigang|1 bowl, sour pork broth|400|280|420|24|PH
Lechon|roast suckling pig|1 serving with skin|150|430|580|32|PH PR DO CU
Sisig|pork sisig|1 sizzling plate, pork fat, egg, mayo|200|480|680|28|PH
Kare kare|oxtail peanut stew|1 bowl, peanut sauce|350|450|620|30|PH
Pancit|pancit canton,pancit bihon|1 plate|300|400|550|18|PH
Halo halo|halo-halo|1 tall glass, milk, ice cream|400|350|500|8|PH
Lumpia|lumpiang shanghai|6 small fried rolls|120|300|400|12|PH ID
Bun cha|bun cha hanoi|Grilled pork, noodles, herbs, dip|450|480|650|28|VN
Bun bo hue||1 large bowl, beef and pork|600|480|640|34|VN
Com tam|broken rice pork chop|Rice, grilled chop, egg, fish sauce|420|600|800|34|VN
Banh xeo|vietnamese pancake|1 large fried pancake, coconut milk|250|400|560|17|VN
Cao lau|mi quang|1 bowl, pork, crisp crackers|400|450|600|26|VN
Vietnamese iced coffee|ca phe sua da|1 glass, 2 tablespoons condensed milk|200|120|180|3|VN
Fish amok|amok trey,amok|1 bowl, coconut cream, no rice|250|300|430|25|KH
Lok lak|beef lok lak|Beef, rice, fried egg|400|600|800|36|KH
Kuy teav|kuyteav,phnom penh noodle soup|1 bowl with pork|500|380|520|25|KH
Nom banh chok|khmer noodles|1 bowl, fish curry gravy|400|350|480|16|KH
Khao piak sen|lao noodle soup|1 bowl with chicken|500|380|520|25|LA
Laab with sticky rice|laap khao niao|Minced meat salad and 1 basket rice|330|450|620|29|LA TH
Or lam|lao stew|1 bowl|350|220|340|22|LA
Mohinga|fish noodle soup|1 bowl with fritter and egg|450|400|550|21|MM
Tea leaf salad|lahpet thoke|1 plate, fried nuts, oil|180|300|420|11|MM
Shan noodles|shan khauk swe|1 bowl with chicken|350|420|560|23|MM
Burmese curry|wet thar hin|1 bowl, oil on top, no rice|200|350|520|24|MM
Som tam with sticky rice and grilled chicken|isan set|Papaya salad, rice, quarter chicken|550|750|920|50|TH
Moo palo|pork egg stew,ไข่พะโล้,หมูพะโล้|1 bowl, pork belly and egg|300|380|520|24|TH
Hoy tod|oyster omelette,mussel pancake,หอยทอด,oh chien|1 plate, shallow-fried batter|250|520|700|18|TH SG TW MY
Rad na|lad na,ราดหน้า|Wide noodles, thick gravy, pork|450|450|600|22|TH
Yen ta fo|เย็นตาโฟ|1 bowl pink noodle soup|450|320|450|19|TH
Suki|thai suki,สุกี้|1 bowl, glass noodles, egg, sauce|450|320|460|26|TH
Yum woon sen|glass noodle salad,ยำวุ้นเส้น|1 plate|250|200|300|15|TH
Tod mun|fish cakes thai,tod man pla,ทอดมัน|5 fried cakes with sweet dip|150|300|400|17|TH
Kanom krok|coconut pancakes,ขนมครก|8 pieces, coconut cream|160|300|400|4|TH LA
Sai krok isan|isan sausage,ไส้กรอกอีสาน|4 small sausages|120|330|430|15|TH LA
Goong ob woonsen|shrimp glass noodles,กุ้งอบวุ้นเส้น|1 clay pot|300|350|480|25|TH
Mapo tofu|ma po tofu|1 bowl, chili oil, no rice|300|350|500|22|CN HK TW
Sweet sour pork with rice||1 plate|450|700|900|25|CN HK MO
Peking duck|beijing duck|6 pancakes with skin and hoisin|300|650|850|33|CN HK
Hot pot|huoguo,chinese hot pot,shabu shabu|Meat, vegetables, noodles, dip|700|650|950|48|CN TW HK MN JP
Xiaolongbao|soup dumplings|8 dumplings|220|420|540|22|CN TW HK
Baozi|bao,pork bun,steamed bun|1 large pork bun|110|230|300|10|$EAS SG MY VN PH
Jianbing|chinese crepe|1 with egg, crisp cracker, sauce|250|400|550|15|CN
Dan dan noodles|dandanmian|1 bowl, sesame and chili oil|350|560|750|22|CN TW
Lanzhou beef noodles|lamian,hand pulled noodles|1 large bowl|600|480|620|29|CN
Twice cooked pork|hui guo rou|1 plate, belly pork, no rice|250|480|650|22|CN
Hong Kong wonton noodles|wonton soup noodles,wanton mee|1 bowl|450|380|500|21|HK MO MY SG CN
Char siu fan|roast pork rice|1 plate with sweet glaze|350|570|680|26|HK MO SG MY
Pineapple bun with butter|bolo bao|1 bun, thick butter|120|400|500|8|HK MO
Minchi|minchee|Minced meat, potato, egg, rice|400|600|780|30|MO
Pork chop bun|macau pork chop bun|1 bun, fried chop|200|430|560|26|MO
African chicken|galinha a africana|1 plate, coconut peanut sauce|350|600|800|42|MO
Beef noodle soup taiwan|taiwanese beef noodles,niu rou mian|1 large bowl|700|550|750|38|TW
Lu rou fan|braised pork rice|1 bowl, fatty pork|300|480|620|17|TW
Gua bao|pork belly bun|1 bun with belly, peanut|150|350|460|14|TW
Taiwanese fried chicken|popcorn chicken,ji pai|1 large cutlet or bag|250|600|780|37|TW
Buuz|mongolian dumplings|6 steamed, mutton|300|600|780|36|MN
Khuushuur|mongolian fried pasty|3 fried, mutton|270|750|930|32|MN
Tsuivan|mongolian noodles|1 plate, mutton|400|650|850|34|MN
Bulgogi|beef bulgogi|1 serving, no rice|200|330|440|31|KR
Samgyeopsal set|korean bbq pork belly|Belly, lettuce, sauce, no rice|250|750|950|31|KR
Kimchi jjigae|kimchi stew|1 bowl with pork, no rice|400|270|400|21|KR
Tteokbokki|topokki,spicy rice cakes|1 plate, sweet chili sauce|300|450|600|11|KR
Kimbap|gimbap|1 roll, sesame oil|230|400|510|13|KR
Korean fried chicken|yangnyeom chicken|Half chicken, sweet sauce|350|850|1100|58|KR
Naengmyeon|cold noodles,pyongyang naengmyeon|1 bowl, icy broth|600|430|560|18|KP KR
Japchae|glass noodles korean|1 plate, sesame oil|250|350|470|11|KR KP
Injo gogi bap|tofu rice roll|2 rolls with chili sauce|180|280|380|14|KP
Onban|chicken rice soup pyongyang|1 bowl|550|420|560|26|KP
Gyudon|beef bowl|1 bowl with rice|400|620|780|25|JP
Tonkatsu|pork cutlet|1 cutlet, panko, sauce, no rice|200|520|680|32|JP
Okonomiyaki||1 large, mayo and sweet sauce|350|600|800|25|JP
Takoyaki|octopus balls|8 with mayo|200|400|520|14|JP
Yakitori|chicken skewer japanese|4 skewers|140|260|360|28|JP
Onigiri|rice ball|1 filled|110|170|220|4|JP
Soba|zaru soba,buckwheat noodles|1 tray with dip|350|320|420|15|JP
Yakisoba|fried soba|1 plate with pork|350|520|680|18|JP
Tonkotsu ramen|pork bone ramen|1 bowl, fatty broth|650|750|1000|34|JP
Oyakodon|chicken egg rice bowl|1 bowl|450|600|750|34|JP
Matcha latte||1 cup, milk, sugar|300|150|230|7|JP
Vada pav|wada pav|1 bun, fried potato ball|150|290|390|8|IN
Pav bhaji||2 buttered buns, mashed vegetables|400|550|750|14|IN
Chole bhature|chana bhatura|2 fried breads, chickpeas|400|750|950|21|IN
Idli sambar|idli|3 steamed cakes, lentil soup|350|270|360|12|IN LK
Pani puri|golgappa,phuchka|6 pieces with water|150|180|280|5|IN BD NP PK
Aloo paratha|stuffed paratha|1 with butter|150|330|430|8|IN PK
Rogan josh|lamb curry,mutton curry|1 bowl, no rice|300|420|580|32|IN PK
Paneer butter masala|paneer makhani|1 bowl, cream|280|480|640|18|IN
Tandoori chicken||2 pieces, no sauce|220|330|440|44|IN PK
Thali|vegetarian thali|Rice, 2 breads, dal, 2 curries|700|850|1150|28|IN NP
Gulab jamun||2 in syrup|100|300|380|5|IN PK BD NP
Masala chai|chai,milk chai|1 cup, milk and sugar|180|80|130|3|IN PK BD NP LK
Lassi|mango lassi|1 glass, sweet|300|200|300|8|IN PK
Nihari||1 bowl, bone marrow oil, no bread|350|450|650|36|PK BD
Haleem|harees haleem|1 bowl, wheat, lentils, meat|350|400|540|28|PK BD IN
Chapli kebab||2 fried patties|200|480|640|32|PK AF
Karahi chicken|chicken karahi|1 serving, oil, no bread|300|430|600|36|PK
Kacchi biryani|mutton biryani|1 plate, mutton, potato, ghee|450|750|1000|34|BD PK IN
Hilsa fish curry|ilish,shorshe ilish|1 piece, mustard oil|200|350|480|26|BD IN
Bhuna khichuri|khichuri,khichdi|1 plate, rice and lentils, ghee|350|480|640|17|BD IN
Bhorta with rice|bhorta bhat|Mashed vegetables, mustard oil, rice|350|420|560|10|BD
Kottu roti|kothu,koththu|1 plate, chopped roti, egg, meat|400|650|900|28|LK
Rice and curry sri lankan|rice and curry|Rice, 3 to 4 curries, coconut sambol|550|650|880|24|LK MV
Hoppers|appam,egg hopper|3 with 1 egg|200|330|440|12|LK
Lamprais||1 banana leaf parcel|450|700|900|28|LK
Dal bhat|dhal bhat|Rice, lentils, vegetables, pickle|600|600|800|21|NP BT
Momo steamed|momos|10 dumplings with dip|280|450|600|24|NP BT IN
Newari khaja|samay baji|Beaten rice, meat, beans, egg|300|500|680|26|NP
Sel roti||2 fried rice rings|100|330|430|5|NP
Ema datshi|chili cheese|1 bowl, cheese and butter, no rice|250|300|430|15|BT
Phaksha paa|pork with chilies|1 serving, fatty pork, no rice|250|430|600|24|BT
Red rice bhutan|bhutanese red rice|1.5 cups cooked|250|270|330|6|BT
Mas huni|mas huni roshi|Tuna, coconut, onion, 2 flatbreads|250|400|540|26|MV
Garudhiya|tuna broth|1 bowl with rice and tuna|500|380|500|34|MV
Kabuli pulao|qabili palau,kabuli palaw|1 plate, lamb, carrot, raisins, oil|450|750|950|32|AF
Mantu|afghan dumplings|8 with yogurt and lentils|300|450|600|25|AF
Bolani|afghan stuffed bread|1 fried, potato or leek|200|400|540|9|AF
Plov|osh,pilaf uzbek,pilau uzbek|1 plate, lamb, carrots, lamb fat|400|720|950|27|$CAS AZ
Lagman|laghman|1 bowl, noodles, meat, oil|500|500|680|28|$CAS
Manti|manty|5 large, lamb and fat|300|550|730|29|$CAS TR AM
Shashlik|shashlyk|2 skewers, lamb or pork|250|600|800|50|$CAS $CAU RU UA BY MD
Samsa|somsa,uzbek samosa|1 baked, lamb and onion|140|360|480|14|$CAS
Beshbarmak|besbarmak|1 plate, meat, flat noodles|450|680|900|46|KZ KG
Baursak|boortsog|4 fried dough pieces|100|330|420|7|KZ KG MN
Kuurdak|kuyrdak|1 plate, fried meat and potato|350|620|820|34|KZ KG
Qurutob|kurutob|1 plate, flatbread, yogurt, oil|400|600|800|18|TJ
Shurbo|shurpa,shorpo,chorba lamb|1 bowl, meat and vegetable soup|450|300|430|22|TJ UZ TM KG AF
Ichlekli|turkmen meat pie|1 slice|250|550|720|25|TM
Dograma|torn bread meat soup|1 bowl|450|480|640|32|TM
Khachapuri|adjaruli khachapuri|1 boat, cheese, egg, butter|400|950|1250|42|GE
Khinkali|georgian dumplings|5 large, meat broth|350|520|680|28|GE
Lobio|georgian beans|1 clay pot|350|330|450|19|GE
Badrijani|eggplant walnut rolls|4 fried rolls with walnut|180|350|470|7|GE
Khorovats|armenian barbecue|1 serving pork, grilled vegetables|350|550|750|44|AM
Dolma|dolmades,sarma vine leaves,warak enab|8 with meat and rice|250|320|440|14|AM AZ TR GR IQ $LEV
Lahmacun|lahmajoun,turkish pizza|1 thin round|150|320|420|16|TR AM LB SY
Harissa porridge|harisa,harees|1 bowl, wheat, chicken, butter|350|400|530|26|AM AE QA BH KW OM
Piti|azeri lamb soup|1 pot, lamb fat, chickpeas|450|480|650|30|AZ
Qutab|gutab,kutab|2 stuffed flatbreads, butter|200|400|540|18|AZ
Kabsa|kabsah,machboos,majboos,mandi|1 plate, spiced rice, chicken or lamb|550|800|1100|44|$GLF
Jareesh||1 bowl, crushed wheat, yogurt|350|330|450|14|SA
Saleeg||1 plate, creamy rice, chicken|500|700|920|40|SA
Mutabbaq|motabbaq|1 fried parcel, egg, meat|250|520|700|25|SA YE KW
Luqaimat|lokma,loukoumades,awameh|6 with syrup|120|350|460|5|AE QA KW BH SA GR TR CY LB
Muhammar with fish|muhammar|Sweet date rice, fried fish|450|650|850|33|BH
Shuwa|omani lamb|1 plate, slow lamb, rice|500|800|1050|46|OM
Mashuai|kingfish lemon rice|1 plate|450|550|750|42|OM
Karak chai|karak tea,karak|1 cup, evaporated milk, sugar|180|110|170|4|AE QA KW OM BH
Mandi yemen|haneeth,zurbian|1 plate, lamb, rice|550|850|1100|46|YE
Saltah|salta|1 pot, meat stew, fenugreek, no bread|400|350|480|28|YE
Bint al sahn|honey cake yemeni|1 piece, butter, honey|150|480|620|9|YE
Masgouf|iraqi grilled carp|1 serving fish, no bread|300|380|520|46|IQ
Tashreeb|iraqi bread stew|1 bowl, lamb, soaked bread|500|600|800|37|IQ
Kubba|kibbeh,kibbe,quipe|3 fried, bulgur, lamb|180|430|570|20|IQ $LEV BR DO
Chelo kebab|koobideh,kebab koobideh|2 skewers, rice, butter|550|850|1100|46|IR
Ghormeh sabzi|herb stew|1 bowl, herbs, beef, oil, no rice|300|350|490|25|IR
Fesenjan|fesenjoon|1 bowl, walnut, pomegranate, no rice|280|520|700|27|IR
Tahdig|crispy rice|1 piece, oil or butter|100|230|320|4|IR
Shawarma plate|shawarma rice,chicken shawarma plate|Meat, rice or fries, garlic sauce|500|800|1100|46|$LEV $GLF EG
Shawarma wrap|shawarma sandwich|1 wrap with garlic sauce|280|480|640|29|$LEV $GLF EG
Tabbouleh|tabouli|1 bowl, parsley, olive oil|180|160|250|4|LB SY JO PS
Manakish|manakeesh,zaatar bread|1 with zaatar and oil|160|400|530|11|LB SY JO PS
Fattoush||1 bowl, fried bread, oil|250|200|320|5|LB SY
Mansaf||1 plate, lamb, rice, yogurt sauce|600|950|1300|56|JO PS
Maqluba|makloubeh,upside down rice|1 plate, chicken, fried vegetables|500|700|920|34|PS JO SY LB
Musakhan||1 flatbread, chicken, onions, olive oil|400|750|1000|42|PS JO
Knafeh|kunafa,kanafeh|1 piece, cheese, syrup, butter|150|450|600|12|PS JO LB EG TR
Shakshuka|shakshouka,chakchouka|2 eggs in tomato, oil, no bread|350|280|400|17|IL TN DZ MA LY
Sabich||1 pita, fried eggplant, egg, tahini|350|600|800|19|IL
Falafel wrap|falafel sandwich,falafel pita|1 pita, tahini|300|520|700|18|IL PS LB JO EG SY
Ful medames|foul,ful|1 bowl, beans, oil, no bread|300|300|430|17|EG SD SY JO YE
Koshari|koshary,kushari|1 bowl, rice, pasta, lentils, onions|500|700|920|25|EG
Molokhia|mulukhiyah|1 bowl with chicken, no rice|350|250|370|26|EG LY SD
Hawawshi||1 meat-stuffed bread, baked|250|600|780|30|EG
Doner plate|iskender,iskender kebab|Meat, bread, butter, yogurt|450|800|1050|46|TR
Adana kebab|urfa kebab|1 skewer, bread, salad|350|600|780|34|TR
Pide|turkish pide|1 boat, cheese or meat|350|800|1000|36|TR
Simit|sesame bread ring|1 ring|110|300|370|10|TR
Menemen|turkish eggs|1 pan, oil, no bread|300|280|400|16|TR
Baklava||2 small pieces, butter, nuts, syrup|80|330|430|5|TR GR $LEV BA AL MK
Souvlaki pita|souvlaki,pork gyros pita|1 wrap, fries, tzatziki|300|580|780|29|GR CY
Moussaka||1 slice, fried eggplant, bechamel|350|520|720|24|GR CY BA MK
Greek salad|horiatiki|1 bowl, feta, olive oil|350|300|440|10|GR CY
Pastitsio|macaronia tou fournou|1 slice, pasta, bechamel|350|560|740|28|GR CY MT
Halloumi grilled|halloumi|4 slices|100|310|360|22|CY LB
Sheftalia||4 grilled, no pita|200|480|640|28|CY
Tagine|tajine,lamb tagine,chicken tagine|1 serving, meat, vegetables, oil|400|450|650|34|MA DZ
Couscous royale|couscous,couscous with meat|1 plate, meat, vegetables, broth|550|650|900|37|MA DZ TN LY FR MR
Harira||1 bowl, lentils, chickpeas, tomato|350|200|300|11|MA DZ
Pastilla|bastilla,b'stilla|1 small pie, almonds, butter|200|550|720|25|MA
Mint tea|moroccan mint tea|1 glass, sweet|120|40|80|0|MA DZ TN MR
Msemen|moroccan pancake|1 with butter and honey|90|270|360|6|MA DZ
Chakhchoukha||1 plate, torn bread, lamb stew|500|650|860|34|DZ
Mhadjeb|mahjouba|2 stuffed flatbreads, oil|250|500|660|12|DZ
Brik|brik a l'oeuf,brik egg tuna|1 fried, egg and tuna|140|330|450|16|TN
Lablabi||1 bowl, chickpeas, bread, oil, egg|500|520|700|25|TN
Bazin|bazeen|Barley dough, lamb stew|500|650|860|37|LY
Shorba libiya|libyan soup|1 bowl, lamb, orzo|400|280|400|18|LY
Jollof rice|jolof rice|1 plate, tomato, oil, no meat|350|530|680|11|NG GH SL LR GM SN TG BJ
Jollof rice with chicken|jollof chicken|Rice and a fried chicken piece|480|800|1000|38|NG GH SL LR GM
Egusi soup|egusi|1 bowl, melon seed, palm oil, meat|300|480|680|29|NG BJ TG CM
Pounded yam|iyan|1 large ball|300|350|420|6|NG BJ TG GH
Fufu|foufou,cassava fufu|1 large ball|300|400|500|4|$WAF $CAF
Eba|garri,gari|1 large ball|300|400|500|3|NG BJ TG SL LR
Suya|beef suya|2 skewers, peanut spice, oil|150|350|460|40|NG NE GH
Pepper soup||1 bowl, meat or fish|400|200|320|29|NG CM LR SL
Moi moi|moin moin|1 bean cake|150|230|310|13|NG BJ
Akara|koose,accara,acaraje|4 fried bean fritters|120|300|400|12|NG GH SN GM SL ML BJ TG
Fried plantain|dodo,kelewele,alloco,aloko,tostones,platanos|1 plate, deep-fried|150|400|520|2|$WAF $CAF $CAR
Banku and tilapia|banku|Corn cassava dough, grilled fish, pepper|550|650|870|46|GH
Waakye||1 plate, rice and beans, egg, shito, meat|550|800|1080|34|GH
Kenkey and fish|kenkey|1 to 2 balls, fried fish, shito|450|650|880|36|GH
Red red|bean stew plantain|Beans in palm oil, fried plantain|400|600|800|18|GH
Light soup with fufu|fufu light soup|1 bowl, fufu, meat|650|600|800|30|GH
Thieboudienne|thiebou dieune,ceebu jen,benachin|1 plate, fish, rice, oil|550|800|1050|38|SN GM MR GW ML
Yassa|chicken yassa,yassa poulet|Chicken, onions, oil, rice|500|700|920|40|SN GM GN GW ML
Mafe|maafe,domoda,groundnut stew,peanut stew|Peanut sauce, meat, rice|500|800|1080|36|SN GM ML GN CI BF GW SL
Tiguadege na with to|to,tuwo,saghbo|Millet or corn dough, sauce|500|450|620|18|ML BF NE NG BJ TG
Brochettes|brochette,mishkaki,grilled meat skewers|3 skewers|180|380|520|42|NE ML BF CD RW BI CG TZ KE CF TD
Riz gras|rice fat|1 plate, rice in oil, meat|450|650|860|27|BF ML TD NE CI TG BJ
Babenda||1 bowl, greens, rice, peanuts|400|330|460|14|BF
Dambou|dambun|1 bowl, grain, moringa, peanuts|350|400|540|15|NE
Kilishi|dried spiced beef|1 handful, peanut coating|50|180|230|22|NE NG
Attieke with fish|attieke poisson,attieke,garba|Cassava couscous, fried fish, oil|450|600|820|35|CI
Kedjenou||1 bowl, slow chicken, no side|350|350|480|39|CI
Akoume|pate togo,ewokoume|Corn dough and sauce|500|480|660|18|TG BJ
Amiwo|red corn dough|1 plate with chicken|450|600|790|34|BJ
Poulet bicyclette|grilled free range chicken|Half chicken, small bird|250|420|560|54|BF BJ TG ML GN
Fouti|fouti sauce|Grain dough, okra sauce|450|430|590|13|GN
Cassava leaf stew|saka saka,pondu,palava sauce,plasas,isombe,mpondu|1 bowl, palm oil, fish, no staple|300|350|510|18|SL LR GN CD CG CF RW BI
Cassava leaf with rice|rice and plasas|Rice, leaves, palm oil, meat|550|750|1000|28|SL LR GN
Rice bread|liberian rice bread|1 slice, banana, oil|100|280|360|4|LR
Dumboy|liberian dumboy soup|Cassava dough, meat soup|600|560|760|29|LR
Cachupa|cachupa rica|1 bowl, corn, beans, pork|450|480|660|27|CV GW
Pastel de atum|pastel com diabo dentro|2 fried tuna pasties|140|360|480|15|CV
Caldo de peixe|fish stew cape verde|1 bowl|450|300|420|32|CV GW ST AO
Mauritanian mechoui|mechoui|1 serving lamb, no side|250|600|800|52|MR DZ MA TN
Marou we llham|mauritanian rice meat|1 plate|500|650|860|34|MR
Ndole||1 bowl, bitter leaf, peanuts, beef, oil|350|500|700|31|CM
Poulet dg|chicken dg|Chicken, fried plantain, vegetables|500|750|1000|43|CM
Eru with water fufu|eru|Leaves in palm oil, cassava dough|500|650|900|22|CM
Achu soup|achu|Taro dough, palm oil soup|500|520|720|18|CM
Kanda ti nyma|kanda|4 meatballs, peanut sauce|300|480|660|32|CF
Gozo with sauce|gozo,chikwangue,kwanga|Cassava paste, leaf or meat sauce|450|500|680|14|CF CG CD
Boule with sauce|boule,aiysh|Millet ball, okra meat sauce|500|500|690|24|TD
Jarret de boeuf|chadian beef shank|1 bowl with vegetables|400|380|530|41|TD
Moambe chicken|poulet moambe,muamba de galinha,nyembwe|Chicken, palm nut sauce, no staple|350|500|700|37|CD CG AO GA GQ ST CF
Liboke|liboke de poisson,fish in leaves|1 parcel, steamed fish|300|280|400|42|CD CG
Pondu with fufu|saka saka with fufu|Cassava leaves, palm oil, fufu|550|680|920|21|CD CG
Smoked fish with rice gabon|poisson sale,gabon smoked fish|1 plate|450|520|700|37|GA GQ
Atanga|safou,african plum|6 fruit|150|330|430|7|GA CM GQ CG
Succotash guinea|equatorial guinea succotash|1 bowl, corn, beans, tomato|350|300|410|13|GQ
Peanut chicken equatorial guinea|pollo con cacahuete|Chicken, peanut sauce, rice|500|780|1020|42|GQ
Calulu|calulu de peixe|1 bowl, fish, okra, palm oil|400|380|540|34|ST AO
Banana frita com peixe|fish with cooked banana|Grilled fish, boiled banana|450|480|650|40|ST
Funge with stew|funge,funje|Cassava paste, chicken or fish stew|550|600|820|33|AO
Mufete|mufete de cacuso|Grilled fish, beans in palm oil, plantain|600|750|1000|50|AO
Ugali with stew|ugali,ugali na nyama,posho,sadza,nshima,nsima,pap,papa,xima,bidia|Stiff maize, meat or greens stew|600|650|870|30|KE TZ UG RW BI SS $SAF CD
Nyama choma|roast goat|1 serving grilled goat or beef|250|450|640|58|KE TZ UG
Sukuma wiki|collard greens kenya|1 serving, oil|180|110|180|5|KE TZ
Githeri|maize and beans|1 bowl|350|400|530|20|KE
Chapati and beans|chapati maharagwe|2 oily chapati, beans|400|650|850|24|KE TZ UG
Mandazi|mahamri|2 fried doughnuts, coconut|100|320|420|6|KE TZ UG RW BI KM SO
Pilau east african|pilau,zanzibar pilau|1 plate, rice, beef, oil|450|650|860|29|TZ KE KM
Zanzibar pizza||1 fried parcel, egg, meat, mayo|250|520|700|24|TZ
Rolex|rolex chapati|1 chapati, 2 eggs, oil|250|500|660|20|UG
Matoke|matooke,ibitoke|Steamed plantain, meat or peanut sauce|500|520|700|24|UG RW BI TZ
Luwombo||1 parcel, chicken, peanut sauce|400|480|660|40|UG
Isombe with ubugali|agatogo|Cassava leaves or plantain, meat, starch|550|600|800|26|RW BI
Ubugali with beans|ibiharage,boko boko|Starch, beans in palm oil|500|580|780|20|BI RW
Mukeke|grilled lake fish|1 fish with plantain|450|520|700|43|BI
Bariis iskukaris|somali rice,bariis|1 plate, rice, goat or lamb, banana|600|850|1100|42|SO DJ
Canjeero|anjero,lahoh,laxoox|3 pancakes, ghee, sugar or liver|250|420|580|13|SO DJ YE
Sambusa|sambuus,sambusek|3 fried, meat|150|390|510|16|SO DJ ET ER KE TZ YE SA
Skudahkharis|skoudehkaris|1 plate, lamb rice|500|700|920|36|DJ
Fah fah|fahfah soup|1 bowl, goat soup|450|300|430|29|DJ
Doro wat|doro wot|1 serving, chicken, egg, spiced butter, no injera|300|380|540|31|ET ER
Injera||1 large round|300|380|480|12|ET ER
Injera with stews|beyaynetu,ethiopian platter,injera wat|1 injera, 4 stews|650|750|1000|30|ET ER
Tibs|zilzil tibs|Fried beef, butter, no injera|250|450|620|44|ET ER
Kitfo|ketfo|1 serving raw beef, spiced butter|200|400|560|38|ET
Shiro|shiro wat,shiro wot|1 bowl, chickpea flour, oil|300|320|450|15|ET ER
Zigni|zigni stew|1 bowl beef stew, no injera|300|380|520|32|ER
Kisra with mullah|kisra,mullah,asida|Sorghum bread, okra meat stew|500|500|690|28|SD SS
Gurasa with ful|agashe,gourrassa|Bread, beans, oil|450|600|800|24|SD
Kawari|cow foot soup sudan|1 bowl|400|280|400|28|SD SS
Walwal|sorghum balls|1 bowl, milk or peanut|400|420|580|15|SS
Romazava|malagasy beef stew|Beef, greens, rice|600|600|800|34|MG
Ravitoto|ravitoto sy henakisoa|Cassava leaves, fatty pork, rice|550|750|1000|31|MG
Koba|koba akondro|1 slice, peanut, banana, rice flour|120|330|430|9|MG
Langouste a la vanille|vanilla lobster|1 serving, cream sauce|300|380|540|40|KM
Mkatra foutra|comoros flatbread|2 pieces, coconut milk|150|380|490|8|KM
Dholl puri|dal puri mauritius|2 with bean curry|250|430|570|15|MU
Mine frit|mine frite,mauritian fried noodles|1 plate|350|540|710|20|MU
Vindaye|fish vindaye|1 serving, mustard, oil, no rice|200|280|390|29|MU
Bol renverse|magic bowl|Rice, stir fry, fried egg|500|680|880|32|MU
Grilled fish seychelles|pwason griye|1 fish with rice, chutney|500|520|700|45|SC
Coconut fish curry|cari coco,octopus curry coco|1 bowl, coconut milk, no rice|300|330|480|28|SC MU KM MV
Ladob|banana ladob|1 bowl, banana in coconut milk|250|330|450|3|SC
Bobotie||1 slice, with yellow rice|400|600|790|32|ZA NA
Bunny chow||Quarter loaf, curry|600|900|1200|42|ZA
Braai plate|braai,braaivleis|Chop, boerewors, pap|600|1000|1350|58|ZA NA BW
Boerewors roll|boerewors,boerie roll|1 roll, sausage, onion|220|550|720|24|ZA NA BW
Biltong|droewors|1 small bag|50|130|180|27|ZA NA BW ZW
Chakalaka and pap|chakalaka|Maize porridge, spicy beans|500|480|640|15|ZA LS SZ
Gatsby||Half a large sandwich, fries, meat|500|1000|1300|40|ZA
Kapenta with sadza|kapenta,matemba|Dried fish, maize, oil|500|550|740|36|ZW ZM
Sadza ne nyama|sadza beef stew|Maize, beef stew, greens|600|700|920|36|ZW
Dovi|peanut butter stew|1 bowl, chicken, peanut|350|450|620|33|ZW
Ifisashi|greens in peanut|1 bowl, no nshima|250|280|390|13|ZM MW
Chambo with nsima|chambo|Lake fish, maize, greens|600|620|830|43|MW
Kondowole|cassava ugali malawi|Starch and fish|500|580|770|30|MW
Matapa|matapa with rice|Cassava leaves, peanut, coconut|350|480|680|18|MZ
Piri piri chicken|peri peri chicken,frango piri piri,galinha a zambeziana|Half chicken, oil, no side|350|560|760|62|MZ PT AO ZA
Prego roll|prego|1 steak roll|250|480|640|33|MZ PT AO ZA
Kapana|kapana grilled beef|1 serving with salsa and bread|300|500|680|42|NA
Oshifima|oshifima with stew|Millet dough, meat stew|550|620|830|34|NA
Seswaa|seswaa with pap|Pounded beef, maize|500|620|820|46|BW
Vetkoek|fat cakes,magwinya,phaphatha|1 filled with mince|200|500|660|21|BW ZA LS SZ NA
Motoho|sour sorghum porridge|1 bowl|400|250|340|7|LS
Papa le moroho|pap and greens|Maize, greens in oil|450|430|570|11|LS SZ
Umngqusho|samp and beans,isitshwala|1 bowl|400|430|570|18|LS SZ ZA
Emasi etinkhobe|sour milk maize|1 bowl|400|380|510|15|SZ
Bangers and mash||2 sausages, mash, gravy|450|700|950|27|GB IE
Cornish pasty|pasty|1 large|250|650|800|19|GB
Chicken tikka masala with rice||1 plate, cream sauce, rice|550|800|1100|40|GB
Doner kebab and chips|kebab and chips|1 box, meat, chips, sauce|500|1000|1350|44|GB
Steak and kidney pie|meat pie,steak pie|1 individual pie|220|540|680|22|GB AU NZ IE
Scotch egg||1|120|280|350|15|GB
Scone with cream and jam|cream tea scone|1 scone, clotted cream|120|430|550|6|GB IE
Irish stew||1 bowl, lamb, potato|450|400|560|29|IE GB
Boxty|irish potato pancake|2 with butter|200|330|450|8|IE
Plokkfiskur|icelandic fish stew|1 plate, potato, butter sauce|400|460|620|34|IS
Kjotsupa|icelandic lamb soup|1 bowl|450|330|460|27|IS
Pylsa|icelandic hot dog|1 with sauces, crisp onion|170|380|480|13|IS
Skyr||1 pot|170|100|170|18|IS
Farikal|lamb and cabbage|1 plate with potatoes|500|520|720|36|NO
Raspeball|kumle,klubb|2 dumplings, bacon fat, meat|450|650|880|27|NO
Lutefisk|lutefisk with bacon|1 plate, peas, bacon, potato|450|480|680|38|NO SE
Smorbrod|smorrebrod,open sandwich|2 pieces, rye, butter, topping|250|420|580|22|DK NO
Swedish meatballs|kottbullar|8, cream sauce, potato, lingonberry|450|680|900|32|SE
Toast skagen||1, shrimp, mayo|150|300|410|15|SE
Janssons frestelse|jansson's temptation|1 serving, cream, potato|250|380|520|9|SE FI
Smorgasbord plate|julbord,herring plate|1 mixed plate|400|600|850|36|SE DK NO
Karjalanpiirakka|karelian pasty|2 with egg butter|150|330|430|9|FI
Lohikeitto|finnish salmon soup|1 bowl, cream, potato|450|420|580|28|FI
Poronkaristys|reindeer stew|1 plate, mash, lingonberry|450|530|710|39|FI NO SE
Frikadeller|danish meatballs|3, potato, gravy|400|600|790|33|DK
Stegt flaesk|fried pork belly parsley sauce|1 plate, belly, potato, white sauce|450|850|1150|34|DK
Danish pastry|wienerbrod|1 piece|90|330|420|6|DK
Steak frites|steak and fries|Steak, fries, butter or bearnaise|500|900|1250|52|FR BE LU MC CH
Coq au vin||1 serving, sauce, no side|400|520|720|46|FR
Boeuf bourguignon|beef bourguignon|1 serving, no side|400|520|730|44|FR
Duck confit|confit de canard|1 leg, crisp potatoes in duck fat|350|750|1000|42|FR
Quiche lorraine|quiche|1 large slice, cream, bacon|180|480|620|18|FR LU BE
Croque monsieur||1, ham, cheese, bechamel|220|520|680|30|FR
Crepe with nutella|crepe,crepe sucree|1 large|150|400|520|8|FR BE
Galette complete|buckwheat crepe|Ham, egg, cheese|250|430|570|27|FR
Bouillabaisse||1 bowl, rouille toast|550|520|720|50|FR MC
Ratatouille||1 serving, olive oil|300|180|300|4|FR MC
French onion soup|soupe a l'oignon|1 bowl, cheese toast|400|380|520|18|FR
Foie gras||1 slice with toast|80|330|430|8|FR
Barbagiuan||4 fried pastries, chard, cheese|140|380|500|11|MC
Socca|farinata|1 large piece, chickpea, olive oil|150|290|400|11|MC FR IT
Moules frites|mussels and fries|1 pot mussels, fries, mayo|700|850|1150|45|BE FR
Belgian fries|frites,friet,patat|1 large cone with mayo|300|700|920|8|BE NL
Carbonnade flamande|stoofvlees|Beef in beer, fries|550|900|1180|46|BE
Belgian waffle|liege waffle,gaufre|1 with sugar|110|380|480|6|BE LU
Bitterballen|kroket|6 fried with mustard|150|400|520|13|NL
Stamppot|boerenkool|1 plate, smoked sausage, butter|500|650|880|26|NL
Poffertjes||12 with butter and sugar|150|380|500|8|NL
Haring|dutch raw herring|1 with onion|90|150|200|15|NL
Judd mat gaardebounen|judd|Smoked pork, broad beans, potato|500|720|960|46|LU
Bouneschlupp|green bean soup|1 bowl, bacon|450|330|460|15|LU
Currywurst|currywurst mit pommes|1 sausage, sauce, fries|400|850|1100|24|DE
Bratwurst|bratwurst roll|1 in a roll with mustard|200|480|620|20|DE AT CH LI
Schweinshaxe|pork knuckle,eisbein|1 knuckle, dumpling, gravy|700|1200|1650|80|DE AT
Sauerbraten||1 plate, gravy, dumpling, cabbage|550|700|930|48|DE
Maultaschen|kasespatzle,spaetzle with cheese,spatzle|1 plate, butter, onion or cheese|350|620|840|27|DE CH LI AT
Pretzel|brezel|1 large|100|270|330|8|DE AT CH
Doner berlin|doner sandwich|1 bread, meat, salad, 2 sauces|400|680|880|38|DE AT CH
Wiener schnitzel plate|wiener schnitzel|Fried veal, potato salad|450|750|1000|40|AT DE CZ SI
Tafelspitz||Boiled beef, potato, horseradish|500|520|700|50|AT
Kaiserschmarrn||1 plate, butter, sugar, plum|300|600|800|17|AT
Sachertorte||1 slice with cream|130|450|570|6|AT
Cheese fondue|fondue|Cheese and bread for one|400|950|1250|52|CH LI FR
Rosti|roesti|1 large, butter|300|430|600|7|CH LI
Raclette||Cheese, potato, pickles|450|800|1050|40|CH FR LI
Zurcher geschnetzeltes|zurich veal|Veal, cream sauce, rosti|450|720|960|42|CH
Ribel|turkenribel|1 plate cornmeal, butter|300|400|540|9|LI AT
Kasknopfle|kasknoepfle|1 plate, cheese, fried onion, apple sauce|400|720|950|29|LI
Risotto|risotto milanese|1 plate, butter, parmesan|350|520|720|13|IT CH SM
Cacio e pepe|amatriciana,pasta amatriciana|1 plate|320|600|800|24|IT
Pasta pesto|pesto pasta,trofie|1 plate, basil, oil, cheese|320|600|800|19|IT
Lasagne bolognese|lasagna bolognese|1 restaurant slice, bechamel|400|620|830|34|IT SM
Osso buco||1 with risotto|500|720|960|50|IT
Neapolitan pizza|margherita,pizza napoletana|1 whole, thin|330|750|930|32|IT SM
Arancini|arancino,suppli|1 large fried rice ball|180|380|500|13|IT MT
Gnocchi||1 plate, butter or tomato|350|450|680|12|IT
Tiramisu||1 piece|130|350|470|7|IT SM
Bruschetta||2 slices, tomato, olive oil|150|250|360|6|IT
Piadina||1, ham and cheese|250|580|750|28|IT SM
Passatelli|passatelli in brodo|1 bowl in broth|350|350|480|21|SM IT
Torta tre monti|wafer cake san marino|1 slice, hazelnut|60|290|350|4|SM
Paella valenciana|seafood paella|1 plate, olive oil|450|600|820|34|ES
Tortilla espanola|spanish omelette|1 wedge, potato, olive oil|180|330|450|11|ES AD
Patatas bravas||1 plate, fried, sauce|250|430|590|6|ES AD
Croquetas|croquettes|5 fried, ham|150|360|480|13|ES AD
Jamon with bread|jamon iberico,pan con tomate|Ham, bread, tomato, oil|200|430|580|28|ES AD
Churros with chocolate|churros|5 with thick chocolate|250|550|750|9|ES MX
Gazpacho||1 bowl, olive oil|300|120|220|3|ES
Gambas al ajillo|garlic shrimp spanish|1 small dish, much oil|180|280|420|22|ES
Fabada|cocido,fabada asturiana,cocido madrileno|1 plate, beans, pork|450|650|900|36|ES
Trinxat||1 cake, potato, cabbage, bacon|300|400|540|12|AD
Escudella|escudella i carn d'olla|1 bowl, meat, pasta, beans|500|500|700|32|AD ES
Bacalhau a bras|bacalhau|1 plate, cod, egg, fried potato, oil|350|520|730|34|PT
Francesinha||1 with cheese, beer sauce, fries|650|1200|1600|62|PT
Caldo verde||1 bowl, potato, kale, sausage|350|230|340|11|PT
Pastel de nata|egg tart,custard tart|1 tart|65|190|240|4|PT MO HK
Sardinhas assadas|grilled sardines|5 with potato, oil|450|600|820|46|PT
Bifana||1 pork roll|180|380|510|24|PT
Pastizzi|pastizz|2, ricotta or peas|160|520|650|13|MT
Stuffat tal fenek|rabbit stew|1 serving, wine, tomato|400|430|600|49|MT
Ftira|hobz biz zejt|1 filled bread, tuna, oil|250|480|640|22|MT
Pierogi|varenyky,vareniki|8 with butter and onion|280|480|680|16|PL UA BY RU SK LT
Bigos|hunter's stew|1 bowl|400|380|540|25|PL
Zurek|sour rye soup|1 bowl, sausage, egg|450|350|500|19|PL
Kotlet schabowy|polish pork cutlet|Fried pork, potato, cabbage|500|780|1020|42|PL
Zapiekanka||1 long, cheese, mushrooms|300|650|850|26|PL
Svickova|svickova na smetane|Beef, cream sauce, dumplings|500|750|1000|41|CZ
Vepro knedlo zelo|roast pork dumplings|Pork, dumplings, cabbage|550|850|1150|46|CZ SK
Smazeny syr|fried cheese,vyprazany syr|Fried cheese, fries, tartar|450|1000|1300|35|CZ SK
Goulash|gulas,gulyas,gulasch|1 bowl, beef, paprika|400|420|600|34|HU CZ SK AT HR RS
Trdelnik|chimney cake,kurtoskalacs|1 with sugar|130|400|500|9|CZ SK HU RO
Bryndzove halusky|halusky|1 plate, sheep cheese, bacon fat|400|700|950|26|SK
Kapustnica|cabbage soup slovak|1 bowl, sausage|450|330|480|18|SK
Langos||1 fried bread, sour cream, cheese|250|700|930|18|HU
Chicken paprikash|csirkepaprikas|Chicken, sour cream, dumplings|500|720|960|43|HU
Halaszle|fisherman's soup|1 bowl|500|300|430|37|HU
Mici|mititei,mici with bread|4 grilled, mustard, bread|350|750|980|42|RO MD
Sarmale|sarma,cabbage rolls,holubtsi,golubtsy,golabki,sarmi|4 with sour cream or polenta|400|500|720|22|RO MD UA PL BG RS BA HR MK ME BY
Ciorba de burta|tripe soup,shkembe|1 bowl, cream|450|300|430|21|RO BG
Mamaliga with cheese|mamaliga,mamaliga cu branza|Polenta, cheese, sour cream|400|500|700|19|MD RO
Placinta|placinte|1 with cheese or potato, fried|180|450|590|13|MD RO
Zeama|chicken noodle soup moldova|1 bowl|450|220|330|19|MD
Banitsa|burek cheese,banichka|1 piece, filo, cheese|180|500|640|17|BG
Shopska salad||1 bowl, white cheese, oil|300|200|310|9|BG MK RS
Kavarma||1 clay pot, pork, vegetables|400|480|670|33|BG
Tarator|cold yogurt soup|1 bowl, walnut, oil|350|180|270|8|BG MK AL
Borscht|borsch|1 bowl, beef, sour cream|450|250|390|16|UA RU BY MD PL LT
Chicken kyiv|chicken kiev|1, butter filled, fried|220|550|720|36|UA RU
Salo with bread|salo|Cured pork fat, rye bread|100|480|600|7|UA
Deruny|draniki,placki ziemniaczane,potato pancakes,kartupelu pankukas|4 fried, sour cream|300|480|670|10|BY UA PL LV LT
Machanka|machanka with pancakes|Pork gravy, pancakes|400|700|950|32|BY
Kolduny|koldunai|10 dumplings, butter|300|560|760|24|BY LT
Pelmeni||20 with sour cream or butter|300|650|880|29|RU UA KZ
Beef stroganoff|stroganoff|1 serving, cream, with potato|450|650|880|36|RU
Blini|bliny|3 with sour cream or filling|220|420|600|13|RU BY UA
Olivier salad|russian salad,ensaladilla rusa|1 bowl, mayo|250|430|590|11|RU UA MD BY ES
Shchi|solyanka|1 bowl, meat, sour cream|450|250|390|18|RU
Cepelinai|zeppelins|2 potato dumplings, meat, bacon cream|450|800|1080|29|LT
Saltibarsciai|cold beet soup,pink soup|1 bowl with potato|450|280|400|12|LT
Kibinai|kibinas|1 baked pasty, lamb|180|480|620|19|LT
Grey peas with bacon|pelekie zirni,pelekie zirni ar speki|1 bowl|350|520|720|25|LV
Rasols|latvian potato salad|1 bowl, sour cream, mayo|250|380|530|12|LV EE
Piragi|speck rolls,pirukas|3 bacon rolls|120|380|490|13|LV EE
Mulgikapsad|sauerkraut with pork|1 plate with potato|450|520|720|29|EE
Kiluvoileib|sprat sandwich|2 on rye with egg|180|350|470|18|EE
Verivorst|blood sausage estonian|2, potato, cabbage|400|580|790|23|EE
Cevapi|cevapcici|10 in flatbread, onion, kajmak|400|800|1080|45|BA RS HR ME MK SI
Burek|borek,byrek|1 large piece, meat or cheese|250|680|880|25|BA RS AL MK ME HR SI TR
Begova corba|bey's soup|1 bowl, chicken, okra|400|240|350|19|BA
Tave kosi||1 serving, lamb, yogurt|400|530|730|41|AL
Fergese||1 pot, peppers, cheese, oil|300|380|540|18|AL
Qofte|kofte,kofta,kafta,keftedes|5 grilled|180|400|540|33|AL TR LB SY JO IQ EG GR MA
Pljeskavica|gurmanska pljeskavica|1 large patty in bread, kajmak|400|850|1130|50|RS ME BA MK
Karadordeva snicla|karadjordje schnitzel|1 rolled, cheese, fried, fries|500|1050|1400|48|RS
Ajvar with bread|ajvar|2 slices, pepper relish|150|250|350|7|RS MK BA
Tavce gravce|baked beans macedonian|1 pot|350|430|590|22|MK
Selsko meso|village meat|1 pot, pork, mushrooms|350|520|720|38|MK
Njeguski steak|njeguski stek|1 pork, ham, cheese|350|720|960|56|ME
Kacamak|cicvara|1 bowl, corn, potato, cheese cream|400|620|860|18|ME RS
Black risotto|crni rizot|1 plate, squid, olive oil|350|480|650|24|HR ME
Peka|octopus peka,lamb peka|1 serving, potato, oil|500|680|920|44|HR
Strukli|zagorski strukli|1 plate, cheese, cream|300|600|800|23|HR SI
Kranjska klobasa|carniolan sausage|1 with bread, mustard|250|620|800|28|SI
Potica||1 slice, walnut|90|310|390|7|SI
Jota|istrian stew|1 bowl, beans, sauerkraut, pork|450|370|520|20|SI HR
Buffalo wings plate|hot wings with blue cheese,wings and blue cheese|10 wings, butter sauce, dip|350|950|1250|64|US
Bbq brisket plate|texas bbq,bbq plate|Brisket, 2 sides, bread|600|1050|1450|58|US
Pulled pork sandwich||1 with sauce and slaw|300|600|800|34|US
Philly cheesesteak|cheesesteak|1 large roll|400|850|1150|50|US
Clam chowder|new england clam chowder|1 bowl, cream|350|330|480|14|US
Gumbo|jambalaya|1 bowl with rice|450|500|720|29|US
Fried chicken and biscuits|southern fried chicken|3 pieces, biscuit, gravy|500|1100|1450|60|US
Biscuits and gravy||2 biscuits, sausage gravy|350|700|930|18|US
Lobster roll||1, butter or mayo|230|430|600|25|US CA
Chicago deep dish|deep dish pizza|2 slices|400|1000|1300|42|US
Cobb salad||1 large, bacon, cheese, dressing|450|650|900|43|US
Bagel with cream cheese|bagel|1 with cream cheese|150|380|480|13|US CA
Poutine||1 regular, fries, curds, gravy|400|720|980|24|CA
Tourtiere|meat pie quebec|1 slice|200|480|620|21|CA
Montreal smoked meat|smoked meat sandwich|1 sandwich|280|500|680|40|CA
Butter tart|nanaimo bar|1|80|330|420|4|CA
Beavertail||1 fried, sugar or spread|140|430|570|8|CA
Tacos al pastor|street tacos,taco al pastor|4 small, pork, pineapple|320|600|800|34|MX
Quesadilla|quesadillas|2, cheese, fried or griddled|220|530|700|24|MX
Enchiladas||3, cheese, sauce, cream|400|650|880|32|MX
Chilaquiles||1 plate, fried tortilla, egg, cream|400|650|900|26|MX
Tamal|tamale,tamales,humitas|1 large, lard dough, filling|180|320|430|10|MX GT HN NI CR EC PE BO CL AR SV BZ
Mole poblano|chicken mole,mole|Chicken, nut and chocolate sauce, rice|500|720|980|45|MX
Pozole|posole|1 large bowl, pork|600|450|640|35|MX
Torta|mexican sandwich,torta milanesa|1 large, meat, avocado, beans|400|800|1080|42|MX
Elote|esquites|1 corn, mayo, cheese|250|320|440|11|MX
Guacamole with chips|guacamole|Dip and a basket of chips|220|600|800|9|MX US
Chile relleno|chiles rellenos|1 stuffed, battered, fried|250|430|600|20|MX GT
Horchata|agua de horchata|1 glass, sweet|350|180|260|2|MX GT SV HN ES
Pepian|pepian de pollo|Chicken, seed sauce, rice|500|600|820|42|GT
Kak'ik|kakik|1 bowl, turkey soup|550|380|540|44|GT
Garnachas|gorditas,sopes|3 fried corn, meat, cheese|240|500|680|21|GT BZ MX HN
Pupusa|pupusas|2, cheese, beans or pork, slaw|280|580|720|24|SV HN GT
Yuca frita|yuca con chicharron|Fried cassava, fried pork|350|800|1080|28|SV HN NI
Baleada|baleadas|2 flour tortillas, beans, cream, egg|350|680|900|25|HN
Sopa de caracol|conch soup|1 bowl, coconut milk|450|400|570|28|HN BZ
Pollo con tajadas|honduran fried chicken|Fried chicken, fried banana, slaw|500|950|1250|46|HN
Gallo pinto|rice and beans costa rica|1 plate, oil|250|350|470|11|CR NI
Gallo pinto breakfast|desayuno tipico|Rice, beans, 2 eggs, plantain, cheese|450|720|950|29|CR NI
Nacatamal||1 large, pork, lard|400|700|930|26|NI
Vigoron||Cassava, fried pork skin, slaw|400|650|880|25|NI
Casado||Rice, beans, meat, salad, plantain|600|750|1000|42|CR
Sancocho||1 large bowl, chicken or beef, roots|600|480|680|36|PA DO CO PR VE EC
Ropa vieja with rice|ropa vieja|Shredded beef, rice, beans|550|720|960|43|PA CU
Hojaldra|hojaldre|2 fried breads|120|400|520|8|PA
Rice and beans with stew chicken|belize rice and beans,stew chicken|Coconut rice, chicken, potato salad|600|850|1130|46|BZ
Fry jacks|johnny cakes,bakes,fried bakes,floats|3 fried, beans or egg|250|600|800|17|BZ GY TT GD LC VC DM AG KN BB
Hudut|sere|Mashed plantain, coconut fish soup|600|700|940|37|BZ HN
Cuban sandwich|cubano|1 pressed|300|650|860|42|CU US
Moros y cristianos|congri|1 plate rice and black beans|300|430|570|13|CU
Picadillo|picadillo with rice|Minced beef, rice, plantain|500|720|960|34|CU DO PR
La bandera|bandera dominicana|Rice, beans, stewed meat, salad|600|780|1030|42|DO
Mangu|mangu tres golpes|Mashed plantain, fried cheese, salami, egg|500|850|1130|33|DO
Griot|griot with pikliz,griyo|Fried pork, plantain, pikliz|450|850|1130|40|HT
Diri kole|diri ak djon djon,rice and beans haitian,riz collé|1 plate, oil|350|520|690|15|HT
Soup joumou|pumpkin soup haitian|1 bowl, beef, pasta|500|380|530|24|HT
Jerk chicken|jerk pork|Quarter chicken, no side|220|400|540|44|JM
Jerk chicken with rice and peas|jerk chicken meal|Chicken, coconut rice, slaw|550|850|1130|50|JM $CAR
Ackee and saltfish|ackee|1 plate, oil, no side|250|350|490|24|JM
Curry goat|goat curry|Goat, gravy, rice|550|750|1000|44|JM TT AG KN GY BB BS
Jamaican patty|beef patty|1|140|330|430|11|JM
Rice and peas||1 plate, coconut milk|250|350|460|10|JM BB AG KN LC VC GD
Mofongo||1 mound, fried plantain, pork crackling|300|600|830|15|PR DO
Arroz con gandules|arroz con gandules y pernil|Rice, pigeon peas, roast pork|500|800|1070|39|PR
Alcapurria|bacalaito|2 fried fritters|200|480|640|14|PR
Doubles||2 fried breads, chickpeas|220|430|570|14|TT
Roti trinidad|roti,dhalpuri roti,curry chicken roti,roti wrap|1 filled, curry chicken, potato|450|750|1000|39|TT GY SR BB GD
Pelau|chicken pelau|Rice, pigeon peas, chicken, coconut|500|720|950|36|TT GD VC AG DM
Bake and shark|bake and fish|1 fried bread, fried fish, sauces|350|800|1050|34|TT
Cou cou and flying fish|cou cou,fungee,fungi|Cornmeal okra, fish, gravy|450|480|660|32|BB AG KN VC
Macaroni pie||1 square, cheese|220|430|580|17|BB BS TT AG
Fish cutter|bajan fish cutter|1 salt bread, fried fish|220|470|620|25|BB
Cracked conch|conch fritters|Fried conch, fries|450|850|1130|36|BS
Conch salad||1 bowl, lime|250|150|230|23|BS
Peas n rice bahamas|peas and rice|1 plate with fried chicken|500|850|1120|42|BS
Pepperpot|callaloo soup,callaloo|1 bowl, greens, meat, coconut|400|330|490|24|AG GD DM TT KN VC LC
Saltfish with breadfruit|roasted breadfruit and jackfish,saltfish and dumplings,green fig and saltfish|Salt fish, starchy fruit or banana, oil|450|520|720|33|KN VC LC DM AG
Oil down||1 pot, breadfruit, coconut milk, salt meat|500|750|1030|30|GD
Mountain chicken style|dominica stewed chicken|Stewed chicken, ground provisions|500|580|780|43|DM
Bouyon|bouyon soup|1 large bowl, meat, dumplings|600|500|700|31|DM LC
Asado|parrillada,argentine asado|Mixed grill for one, no fries|400|1000|1400|82|AR UY PY
Bife de chorizo|argentine steak|1 large steak, no side|350|800|1050|86|AR UY
Empanada|empanada salteña,empanada baked,empanadas|1 baked, beef|100|260|340|11|AR UY PY BO CL ES
Empanada fried|empanada,empanadas,empanada colombiana,empanada frita,empanada venezolana|1 fried corn, meat or cheese|110|300|390|10|CO VE EC PA CL
Milanesa|milanesa napolitana|1 breaded beef, fried, no side|250|580|790|43|AR UY PY BO MX
Milanesa with fries|milanesa con papas|Breaded beef, fries|450|950|1270|46|AR UY
Choripan||1 roll, sausage, chimichurri|230|600|780|24|AR UY
Dulce de leche alfajor|alfajor,alfajores|1 filled biscuit|60|230|290|3|AR UY PY PE
Mate|yerba mate,terere|1 session, no sugar|300|0|10|0|AR UY PY
Chivito||1 steak sandwich, egg, bacon, cheese, fries|650|1200|1600|64|UY
Sopa paraguaya||1 slice, corn, cheese, fat|150|380|500|13|PY
Chipa|chipa guasu,pan de yuca|2 cheese breads|120|380|480|11|PY AR BO EC
Bori bori|vori vori|1 bowl, chicken, corn dumplings|500|430|600|29|PY
Pastel de choclo||1 dish, corn topping, beef, chicken|450|620|840|32|CL
Completo|completo italiano|1 hot dog, avocado, mayo|270|600|780|17|CL
Cazuela|cazuela de vacuno|1 bowl, meat, potato, corn, rice|600|450|620|35|CL
Lomo saltado|lomo a lo pobre|Beef, fries, rice, oil|550|800|1080|41|PE CL
Ceviche|cebiche|1 plate, fish, lime, corn, sweet potato|350|250|370|32|PE EC CL
Aji de gallina||Chicken, creamy chili nut sauce, rice|500|720|960|41|PE
Pollo a la brasa|peruvian chicken|Quarter chicken, fries, sauce|550|950|1250|52|PE
Anticuchos|beef heart skewers|3 skewers, potato|300|400|540|44|PE BO
Papa a la huancaina|causa|Potato, cheese sauce or layers|300|400|560|12|PE
Cuy|guinea pig|1 roast or fried, potato|400|600|830|56|PE EC
Salteña|saltena|1 juicy pastry|170|400|520|14|BO
Silpancho||Rice, potato, fried beef, 2 eggs|550|850|1130|43|BO
Pique macho||1 share, beef, sausage, fries, egg|550|950|1300|48|BO
Encebollado||1 bowl, tuna, cassava, chifles|600|430|600|39|EC
Llapingachos||Potato cakes, egg, sausage, avocado|450|700|950|24|EC
Bolon de verde|bolon|1 plantain ball, cheese or pork|220|480|650|14|EC
Seco de chivo|seco de pollo|Stew, yellow rice, plantain|550|750|1000|42|EC PE
Bandeja paisa||Full platter|850|1400|1850|66|CO
Ajiaco||1 bowl, chicken, potatoes, cream, corn|600|500|690|36|CO
Arepa|arepa plain|1 plain or buttered corn cake|120|240|310|6|CO VE
Arepa filled|reina pepiada,arepa rellena,arepa con queso|1, chicken avocado or cheese|270|520|700|24|VE CO
Lechona||1 serving, stuffed pork, rice, skin|350|700|950|36|CO
Pabellon criollo|pabellon|Beef, rice, beans, plantain|600|800|1070|43|VE
Cachapa||1 sweet corn pancake, cheese, butter|300|600|800|24|VE
Tequenos|tequeños|5 fried cheese sticks|150|480|620|17|VE
Hallaca||1, corn dough, meat, lard|280|500|680|20|VE
Feijoada||1 plate, pork, beans, rice, farofa|600|900|1220|50|BR
Prato feito|rice beans and beef brazil,pf|Rice, beans, steak, fries, salad|600|850|1130|46|BR
Coxinha||1 large, fried, chicken|130|330|430|12|BR
Pao de queijo|cheese bread|3 pieces|90|280|360|7|BR
Moqueca|moqueca baiana|1 bowl, fish, coconut milk, palm oil, no rice|400|450|640|38|BR
Picanha plate|churrasco,rodizio|Mixed grilled meat, sides|600|1100|1550|80|BR
Acai bowl|acai|1 bowl, granola, banana, syrup|400|480|680|8|BR
Pastel brazil|pastel frito|1 large fried pastry, cheese or meat|150|430|570|13|BR
Brigadeiro||2 balls|40|150|190|2|BR
Guyanese pepperpot|pepperpot guyana|1 bowl, beef, cassava syrup, bread|400|580|780|42|GY
Cook up rice|cook-up|1 plate, coconut rice, peas, meat|500|720|950|33|GY
Pom|pom suriname|1 serving, taro, chicken|300|450|610|28|SR
Moksi meti|moksi alesi|Rice, mixed meats|500|750|1000|38|SR
Bami|bami goreng|1 plate noodles, chicken|400|600|800|27|SR NL ID
Aussie meat pie with sauce|meat pie and sauce|1 pie, tomato sauce|210|480|600|18|AU
Chicken parma|chicken parmigiana,parmi|Fried chicken, cheese, ham, chips, salad|650|1150|1500|70|AU
Sausage sizzle|sausage in bread|1 sausage, bread, onion, sauce|150|330|430|14|AU NZ
Barramundi and chips|barramundi|1 fillet, chips, salad|500|700|950|40|AU
Smashed avocado toast|avo toast,avocado toast|2 slices, avocado, feta, egg|300|520|700|21|AU NZ
Lamington|pavlova|1 piece|90|280|360|4|AU NZ
Vegemite toast||2 slices with butter|80|230|300|8|AU
Flat white coffee||1 regular, whole milk|220|100|140|7|AU NZ
Hangi||1 plate, meat, kumara, stuffing|600|750|1020|48|NZ
Fish and chips new zealand|greasies,snapper and chips|1 fillet, 1 scoop chips|450|850|1130|34|NZ
Hokey pokey ice cream||2 scoops|140|290|370|5|NZ
Kokoda|ota ika,oka i'a,ika mata,raw fish coconut|1 bowl, raw fish, coconut cream, lime|300|300|440|30|$PAC
Lovo|umu,earth oven plate,mumu|Meat, taro, greens in coconut cream|650|850|1180|46|$PAC
Palusami|lu sipi,luau leaves|1 parcel, taro leaf, coconut cream, corned beef|250|380|540|15|FJ WS TO VU TV KI
Fiji curry with roti|fijian curry|Chicken or lamb curry, 2 roti|500|720|960|40|FJ
Taro boiled|taro,dalo|3 to 4 large slices|300|390|460|3|$PAC
Sago with fish|saksak,sago|Sago starch, fish, greens|500|520|710|29|PG SB
Chicken pot png|kaukau,sweet potato chicken coconut|Chicken, sweet potato, coconut cream|500|620|840|39|PG SB
Poi|cassava pudding,vudi vakasoso|1 slab, cassava, coconut|250|430|570|4|SB VU FJ
Tuna rice plate|fish and rice pacific,tuna and rice|Grilled or fried tuna, 2 scoops rice|450|580|780|44|SB KI NR TV MH FM PW
Laplap|lap lap|1 slab, root crop, coconut, chicken|450|620|850|27|VU
Tuluk||2 cassava pork parcels|250|480|650|18|VU
Sapasui|chop suey samoan|1 plate glass noodles, beef, with taro|500|650|870|30|WS
Panikeke|panipopo,keke|3 fried or coconut buns|150|420|570|7|WS TO
Corned beef and rice|bully beef and rice,povi masima|Tinned beef, rice|400|700|930|33|TO WS NR KI FM MH PW TV
Pulaka with coconut|pulaka,babai,te bua toro|Swamp taro, coconut cream|350|520|710|7|TV KI
Lasopy|malagasy vegetable soup|1 bowl, bone broth|400|180|290|9|MG
Mofo gasy|malagasy rice cakes,ramanonaka|5 sweet rice cakes|150|330|440|6|MG
Shark chutney with rice|satini reken|Mashed fish, lime, oil, rice|400|470|620|36|SC
Vitumbuwa|zambian fritters|5 fried dough balls|120|380|490|7|ZM MW
Village chicken with nshima|nshima with chicken|Stewed chicken, starch, greens|600|680|890|44|ZM MW
Coconut crab with rice|coconut fish nauru|1 plate|450|600|820|36|NR MH
Fried rice and chicken pacific|nauru fried chicken|Fried rice, 2 fried chicken pieces|500|850|1130|40|NR PW
Breadfruit with fish|bwiro,breadfruit,mei|Breadfruit, grilled fish, coconut|500|580|790|38|MH FM KI
Chukuk|rice balls coconut|3 with coconut|200|330|430|5|MH FM
Fruit bat soup style|palau taro and fish soup,ulkoy palau|Fish soup, taro, coconut|550|520|710|32|PW
Tinola|chicken papaya soup|1 bowl chicken soup|400|250|370|28|PW PH
`.trim().split('\n').map(l => { const p = l.split('|'); return { name: p[0], alt: p[1] ? p[1].split(',') : [], portion: p[2] || '1 serving', g: +p[3], low: +p[4], high: +p[5], protein: +p[6], home: 'L', cc: new Set(p[7].split(' ').flatMap(c => c[0] === '$' ? REGION[c.slice(1)] : c)) }; });

/* dishes in foods.js that belong to a country */
const LOCAL = {
  TH: 'Pad kra pao with rice and egg,Pad thai,Khao man gai,Papaya salad,Tom yum soup,Green curry,Moo ping,Khao soi,Khao kha moo,Mango sticky rice,Rice noodle soup,Shrimp in tamarind sauce,Crispy pork with rice,Roti with banana,Thai iced tea',
  VN: 'Pho,Banh mi,Fresh spring rolls', LA: 'Papaya salad,Sticky rice,Larb', ID: 'Nasi goreng,Mie goreng,Rendang,Chicken satay', MY: 'Laksa,Mie goreng,Rendang,Chicken satay', SG: 'Laksa,Khao man gai,Chicken satay', BN: 'Rendang,Chicken satay', PH: 'Adobo', MM: 'Dal',
  CN: 'Kung pao chicken,Chow mein,Dumplings,Rice porridge', HK: 'Dim sum,Rice porridge,Roast duck', MO: 'Dim sum', TW: 'Bubble tea,Dumplings', JP: 'Sushi,Ramen,Katsu curry,Tempura,Miso soup,Sashimi', KR: 'Bibimbap,Kimchi', KP: 'Kimchi',
  IN: 'Butter chicken,Dosa,Dal,Samosa,Palak paneer,Biryani', PK: 'Biryani,Samosa,Naan', BD: 'Biryani,Dal', LK: 'Biryani', NP: 'Samosa', AF: 'Naan', GB: 'Fish and chips,Full English breakfast,Sunday roast,Shepherds pie', IE: 'Fish and chips,Full English breakfast,Shepherds pie',
  US: 'Burger,Mac and cheese,Pancakes,Hot dog,Pork ribs', MX: 'Tacos,Burrito,Nachos', IT: 'Spaghetti bolognese,Carbonara,Lasagne', ES: 'Paella', FR: 'Croissant', DE: 'Schnitzel', AT: 'Schnitzel', LB: 'Hummus,Falafel,Kebab', IL: 'Hummus,Falafel', SY: 'Hummus,Falafel', JO: 'Hummus,Falafel', PS: 'Hummus,Falafel', TR: 'Kebab', EG: 'Falafel', AU: 'Fish and chips', NZ: 'Fish and chips', AE: 'Biryani', QA: 'Biryani', KW: 'Biryani'
};
/* sauces and extras: name | other names | amount assumed | kcal low | kcal high */
const SAUCES = `
mayonnaise|mayo,japanese mayo,kewpie|1.5 tbsp|130|150
aioli|garlic mayo,garlic mayonnaise|1.5 tbsp|130|160
garlic sauce|toum|1.5 tbsp|110|170
ketchup|tomato sauce,tomato ketchup|1.5 tbsp|20|30
mustard|mustard sauce|1 tbsp|10|25
bbq sauce|barbecue sauce,barbeque sauce|2 tbsp|50|70
sweet chili sauce|sweet chilli sauce,sweet chili|2 tbsp|55|75
hot sauce|sriracha,chili sauce,chilli sauce,tabasco,piri piri sauce,sambal oelek,harissa|1 tbsp|5|25
sambal|sambal sauce|1.5 tbsp, oil|40|80
soy sauce|soya sauce|1 tbsp|8|15
fish sauce|nam pla,prik nam pla|1 tbsp|5|15
nam jim jaew|jaew,nam jim|2 tbsp|15|35
seafood sauce|nam jim seafood|2 tbsp|10|30
oyster sauce||1 tbsp|9|20
hoisin sauce|hoisin,plum sauce|1.5 tbsp|50|60
teriyaki sauce|teriyaki|2 tbsp|30|60
tonkatsu sauce||2 tbsp|40|60
gochujang|ssamjang|1 tbsp|30|45
chili oil|chilli oil,chili crisp,lao gan ma|1 tbsp|90|120
peanut sauce|satay sauce|3 tbsp|130|190
tahini|tahini sauce,tahina,tarator sauce|2 tbsp|100|180
tzatziki|yogurt sauce,raita,garlic yogurt|3 tbsp|25|60
hummus|houmous|3 tbsp|70|110
hollandaise|hollandaise sauce,bearnaise,bearnaise sauce,béarnaise|3 tbsp|200|280
cream sauce|creamy sauce,mushroom sauce,peppercorn sauce,pepper sauce,alfredo,alfredo sauce|4 tbsp|120|200
white sauce|bechamel,bechamel sauce|4 tbsp|80|120
cheese sauce|queso|4 tbsp|100|170
gravy|brown gravy|4 tbsp|30|60
red wine sauce|jus|3 tbsp|30|70
pesto|pesto sauce|2 tbsp|150|180
tomato pasta sauce|marinara,marinara sauce,napoli sauce|half a cup|50|90
curry sauce|curry gravy|half a cup|100|180
ranch|ranch dressing,blue cheese dressing,blue cheese|2 tbsp|120|150
caesar dressing||2 tbsp|140|170
thousand island|burger sauce,special sauce,tartar sauce,tartare sauce,remoulade|2 tbsp|110|150
salad dressing|dressing,vinaigrette|2 tbsp|90|160
chimichurri||2 tbsp|100|160
salsa|pico de gallo,pebre,pikliz|3 tbsp|10|25
guacamole||3 tbsp|70|100
sour cream|crema,creme fraiche,smetana|2 tbsp|50|80
kajmak|clotted cream|2 tbsp|120|180
mole sauce||4 tbsp|100|160
shito||1 tbsp|85|105
ajvar||2 tbsp|25|50
mango chutney|chutney|1.5 tbsp|40|70
coconut cream|coconut milk|4 tbsp|110|200
butter|garlic butter,herb butter|1 tbsp|95|105
ghee|spiced butter,niter kibbeh,clarified butter|1 tbsp|110|125
olive oil|oil,sesame oil,coconut oil,lard,duck fat|1 tbsp|115|125
palm oil|red oil|1 tbsp|115|125
honey|maple syrup,syrup,jam|1 tbsp|50|65
sugar||2 tsp|30|35
condensed milk||2 tbsp|120|135
whipped cream|cream|3 tbsp|50|110
cheese|melted cheese,cheddar,mozzarella,parmesan,feta|1 thick slice|80|130
crispy shallots|fried shallots,fried garlic,crispy onions,fried onions|1.5 tbsp|50|80
peanuts|crushed peanuts,cashews,nuts|1.5 tbsp|80|100
pork crackling|crackling,pork scratchings,pork skin|small handful|100|150
croutons||small handful|50|70
`.trim().split('\n').map(l => { const p = l.split('|'); return { name: p[0], alt: p[1] ? p[1].split(',') : [], amount: p[2], low: +p[3], high: +p[4] }; });
if (typeof module !== 'undefined') module.exports = { REGION, WATCH, WORLD, LOCAL, SAUCES };
