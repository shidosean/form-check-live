/* Built-in food list. One line per food:
   name | other names (comma separated) | normal portion | grams | kcal low | kcal high | protein g | home
   home: A = Asian plate, W = Western plate (both scale with the country), - = counted item, same everywhere.
   Values are approximate, for a typical cooked serving. */
const FOODS = `
Chicken breast, no skin|chicken breast,grilled chicken breast,grilled chicken,chicken,อกไก่|1 cooked breast|150|230|280|45|W
Chicken breast with skin|chicken breast skin on|1 cooked breast|160|290|340|47|W
Chicken thigh, no skin|chicken thigh,boneless chicken thigh,สะโพกไก่|2 cooked thighs, boneless|150|270|320|37|W
Chicken thigh with skin|chicken thigh skin on|2 cooked thighs, boneless|160|360|420|38|W
Chicken drumstick|drumstick,chicken leg,น่องไก่|1 cooked, with skin|55|105|130|14|-
Chicken wing|grilled chicken wing,wings,ปีกไก่|1 cooked, with skin|34|90|110|9|-
Fried chicken wing|fried wings,buffalo wings,hot wings,ปีกไก่ทอด|1 coated and fried|40|115|150|9|-
Chicken liver|liver,ตับไก่|1 cooked serving|120|180|230|30|W
Minced chicken|ground chicken,ไก่สับ|1 cooked serving|130|210|270|31|W
Pork belly|roast pork belly,samgyeopsal,หมูสามชั้น,สามชั้น|1 cooked serving|120|480|620|20|A
Crispy pork belly|moo krob,crispy pork,หมูกรอบ|1 serving|120|520|680|22|A
Pork neck|kor moo yang,grilled pork neck,pork collar,คอหมูย่าง,คอหมู|1 grilled serving|140|380|470|32|A
Pork shoulder|pulled pork,pork butt,สันคอหมู|1 cooked serving|140|350|420|35|W
Pork tenderloin|pork fillet,สันในหมู|1 cooked serving|140|195|235|37|W
Pork loin|pork loin steak,pork steak,สันนอกหมู|1 cooked serving, trimmed|150|280|350|41|W
Pork chop|pork,หมู|1 cooked chop, boneless weight|170|330|450|42|W
Pork ribs|spare ribs,baby back ribs,bbq ribs,ribs,ซี่โครงหมู|5 to 6 ribs, meat only|200|580|760|46|W
Minced pork|ground pork,หมูสับ|1 cooked serving|130|320|400|33|W
Ham|gammon,sliced ham|3 to 4 slices|80|95|140|15|W
Ribeye steak|ribeye,rib eye,scotch fillet,ริบอาย|1 cooked steak|220|570|680|55|W
Sirloin steak|sirloin,striploin,new york strip,strip steak,สันนอกวัว|1 cooked steak|200|410|510|54|W
Fillet steak|beef tenderloin,filet mignon,eye fillet,beef fillet,สันในวัว|1 cooked steak|170|340|440|47|W
Rump steak|rump,picanha|1 cooked steak|200|370|450|56|W
T-bone steak|t bone,tbone,porterhouse|1 large steak, meat only|280|670|810|70|W
Tomahawk steak|tomahawk|Half a steak, meat only|350|900|1100|85|W
Flank steak|flank,skirt steak,bavette|1 cooked steak|170|320|400|47|W
Wagyu steak|wagyu beef,wagyu,kobe beef|1 cooked steak|150|540|720|30|W
Steak|beef steak,beef,เนื้อวัว,สเต็ก|1 cooked steak, average cut|200|450|600|50|W
Beef brisket|brisket,smoked brisket,เสือร้องไห้|1 cooked serving|150|400|500|40|W
Beef short ribs|short ribs,beef ribs,galbi|1 cooked serving, meat only|170|660|800|37|W
Beef shank|beef shin,stewing beef,เนื้อน่องลาย|1 cooked serving|150|290|360|48|W
Lean minced beef|lean ground beef,lean beef mince|1 cooked serving, about 10% fat|130|260|300|34|W
Minced beef|ground beef,beef mince,mince,เนื้อสับ|1 cooked serving, about 20% fat|130|320|370|33|W
Lamb chops|lamb chop,lamb cutlet,rack of lamb,lamb|2 cooked chops, meat only|130|350|430|32|W
Lamb leg|leg of lamb,roast lamb|1 cooked serving|150|310|390|38|W
Lamb shoulder|shoulder of lamb|1 cooked serving|150|400|500|34|W
Lamb shank||1 shank, meat only|220|430|560|60|W
Minced lamb|ground lamb,lamb mince|1 cooked serving|130|340|400|32|W
Duck breast|duck breast with skin,อกเป็ด|1 cooked breast with skin|150|350|480|33|W
Roast duck|duck,duck leg,เป็ดย่าง|1 serving with skin|150|450|540|29|A
Turkey breast|turkey,roast turkey|1 cooked serving, no skin|150|200|235|44|W
Shrimp in tamarind sauce|tamarind shrimp,goong makham,กุ้งซอสมะขาม,กุ้งมะขาม|4 to 5 big fried shrimp, sweet sauce|180|400|460|27|A
Steamed rice|rice,jasmine rice,white rice,boiled rice,ข้าวสวย,ข้าว|About 1 to 1.5 cups cooked|210|250|290|5|A
Brown rice|riceberry,ข้าวกล้อง|About 1 to 1.5 cups cooked|210|230|270|6|A
Sticky rice|khao niao,ข้าวเหนียว|1 small bag or basket|150|240|280|5|A
Mango sticky rice|khao niao mamuang,ข้าวเหนียวมะม่วง|Half mango, rice, coconut cream|280|480|620|7|A
Pad thai|phad thai,pad tai,ผัดไทย|1 plate with shrimp and egg|350|600|800|25|A
Pad kra pao|pad krapow,kra pow,holy basil stir fry,basil chicken,basil pork,กะเพรา,ผัดกะเพรา|Meat, basil and oil, no rice|180|280|380|26|A
Pad kra pao with rice and egg|basil chicken rice egg,กะเพราไข่ดาว,ข้าวกะเพรา|Full plate with rice and a fried egg|430|650|850|35|A
Pad see ew|phat si io,soy sauce noodles,ผัดซีอิ๊ว|1 plate wide noodles, meat, egg|350|600|780|25|A
Drunken noodles|pad kee mao,ผัดขี้เมา|1 plate wide noodles and meat|350|580|760|25|A
Green curry|gaeng keow wan,thai green curry,แกงเขียวหวาน|1 bowl with chicken, no rice|300|350|480|24|A
Red curry|gaeng daeng,panang curry,thai red curry,แกงแดง,พะแนง|1 bowl with meat, no rice|300|370|500|24|A
Massaman curry|แกงมัสมั่น|1 bowl with meat and potato, no rice|330|500|680|27|A
Yellow curry|แกงกะหรี่|1 bowl with chicken and potato, no rice|320|400|540|23|A
Tom yum soup|tom yam goong,ต้มยำ,ต้มยำกุ้ง|1 bowl with shrimp|350|120|260|18|A
Tom kha gai|coconut chicken soup,ต้มข่า,ต้มข่าไก่|1 bowl|350|300|430|20|A
Papaya salad|som tam,somtum,ส้มตำ|1 plate with peanuts|220|130|220|6|A
Larb|laab,larb moo,larb gai,ลาบ|1 plate minced meat salad|180|200|300|24|A
Khao pad|fried rice,egg fried rice,chicken fried rice,shrimp fried rice,ข้าวผัด|1 plate|350|550|750|20|A
Pineapple fried rice|ข้าวผัดสับปะรด|1 plate|380|600|800|18|A
Khao man gai|hainanese chicken rice,chicken rice,ข้าวมันไก่|1 plate with sauce|350|580|720|30|A
Khao soi|ข้าวซอย|1 bowl with chicken|450|550|750|28|A
Crispy pork with rice|khao moo krob,ข้าวหมูกรอบ|1 plate with gravy|350|650|850|25|A
Red pork with rice|khao moo daeng,bbq pork rice,char siu rice,ข้าวหมูแดง|1 plate with gravy|350|520|680|25|A
Khao kha moo|pork leg rice,stewed pork leg,ข้าวขาหมู|1 plate with egg|400|620|850|32|A
Moo ping|grilled pork skewer,pork skewer,หมูปิ้ง|1 skewer|50|100|140|8|-
Chicken satay|satay,pork satay,สะเต๊ะ|5 skewers with peanut sauce|180|350|480|28|A
Gai yang|grilled chicken thai,ไก่ย่าง|Quarter chicken with skin|180|330|430|40|A
Fried chicken|gai tod,ไก่ทอด|2 pieces|180|430|560|34|W
Cashew chicken|gai pad med mamuang,ไก่ผัดเม็ดมะม่วง|1 plate, no rice|250|400|540|28|A
Sweet and sour pork|sweet and sour chicken,ผัดเปรี้ยวหวาน|1 plate, no rice|280|380|540|22|A
Garlic pepper pork|garlic pork,garlic chicken,garlic shrimp,หมูกระเทียม|1 plate, no rice|170|300|420|28|A
Morning glory stir fry|pad pak boong,water spinach,ผักบุ้ง|1 plate with oil|180|120|220|5|A
Stir fried vegetables|pad pak ruam,mixed vegetables stir fry,ผัดผัก|1 plate with oil|200|130|220|5|A
Thai omelette|kai jeow,ไข่เจียว|2 eggs fried in oil|130|280|380|14|A
Rice noodle soup|kuay teow,noodle soup,boat noodles,ก๋วยเตี๋ยว|1 bowl with meat|450|300|450|20|A
Rice porridge|jok,congee,khao tom,โจ๊ก,ข้าวต้ม|1 bowl with pork|400|220|340|15|A
Roti with banana|banana roti,banana pancake thai,โรตี|1 roti with condensed milk|180|420|600|9|A
Spring rolls fried|spring roll,egg roll,ปอเปี๊ยะ|4 small rolls|140|300|400|8|A
Fresh spring rolls|summer rolls,goi cuon|2 rolls with sauce|200|180|280|12|A
Steamed fish|steamed fish lime,ปลานึ่ง,ปลานึ่งมะนาว|1 fish portion|250|200|300|38|A
Fried fish|ปลาทอด|1 fish portion|220|350|500|38|A
Pho|pho bo,pho ga|1 bowl|600|400|560|28|A
Banh mi||1 sandwich|230|450|600|22|A
Nasi goreng||1 plate with egg|380|600|800|20|A
Mie goreng|mee goreng|1 plate with egg|350|580|760|18|A
Rendang|beef rendang|1 serving, no rice|180|400|540|32|A
Laksa||1 bowl|550|550|750|25|A
Adobo|chicken adobo,pork adobo|1 serving, no rice|220|350|500|30|A
Sushi|nigiri,sushi roll,maki|8 pieces|240|320|450|16|A
Sashimi||9 slices|150|180|260|32|A
Ramen||1 bowl with pork|600|550|800|28|A
Udon soup|udon|1 bowl|550|350|480|14|A
Tempura||5 pieces|180|350|480|15|A
Teriyaki chicken|chicken teriyaki|1 serving, no rice|200|300|400|32|A
Katsu curry|chicken katsu curry|1 plate with rice|550|850|1100|36|A
Miso soup||1 small bowl|200|35|70|4|A
Bibimbap||1 bowl with egg|500|550|720|26|A
Kimchi||Small side|80|15|30|2|A
Dumplings|gyoza,momo,jiaozi|6 pieces|150|280|380|14|A
Dim sum|siu mai,shumai,har gow|4 pieces|110|200|290|12|A
Chow mein|fried noodles,lo mein|1 plate|350|520|720|22|A
Kung pao chicken||1 plate, no rice|280|400|540|32|A
Butter chicken|murgh makhani|1 bowl, no rice|300|430|600|30|A
Tikka masala|chicken tikka masala|1 bowl, no rice|300|400|560|30|A
Chicken curry|curry,indian curry|1 bowl, no rice|300|350|500|28|A
Biryani|chicken biryani|1 plate|400|600|820|30|A
Dal|daal,dhal,lentil curry|1 bowl|250|200|320|13|A
Palak paneer|saag paneer|1 bowl|250|300|430|16|A
Naan|naan bread|1 piece|100|270|330|9|-
Chapati|plain roti,flatbread|1 piece|45|110|150|4|-
Samosa||1 piece|90|220|300|5|-
Dosa|masala dosa|1 with potato filling|220|330|450|9|A
Burger|hamburger,cheeseburger,beef burger|1 with cheese and bun|230|500|700|30|W
French fries|fries,chips|1 medium serving|130|350|450|5|W
Pizza|pizza slice|1 large slice|110|270|340|12|-
Whole pizza|margherita pizza,pepperoni pizza|One 30 cm pizza|420|900|1250|42|W
Spaghetti bolognese|bolognese,spaghetti,pasta meat sauce|1 plate|400|550|720|30|W
Carbonara|pasta carbonara,spaghetti carbonara|1 plate|350|650|900|28|W
Pasta tomato sauce|pasta,plain pasta|1 plate|350|420|560|14|W
Lasagne|lasagna|1 slice|350|480|650|30|W
Mac and cheese|macaroni cheese|1 bowl|300|480|650|20|W
Fish and chips||1 takeaway portion|450|850|1150|38|W
Sunday roast|roast dinner|1 plate with gravy|550|750|1000|48|W
Full English breakfast|english breakfast,fry up|1 plate|450|750|1050|42|W
Shepherds pie|cottage pie|1 serving|350|400|550|24|W
Roast chicken||1 cooked serving with skin|170|350|440|42|W
Salmon|grilled salmon,baked salmon|1 cooked fillet|150|290|350|34|W
White fish|cod,grilled fish,sea bass,snapper,fish,fish fillet|1 cooked fillet|150|150|210|32|W
Grilled shrimp|shrimp,boiled shrimp|6 large, little oil|130|130|180|28|W
Sausage|hot dog sausage|1 sausage|75|200|260|10|-
Hot dog||1 with bun|150|330|430|13|-
Bacon||2 rashers cooked|40|150|210|12|W
Tacos|taco|3 tacos|270|500|700|28|W
Burrito||1 burrito|400|750|1000|38|W
Nachos||1 sharing plate|300|750|1050|24|W
Kebab|doner kebab,shawarma,gyros|1 wrap or pita|350|600|850|36|W
Falafel||5 balls|110|330|400|13|W
Hummus||4 tablespoons|80|180|240|6|W
Paella||1 plate|400|520|700|30|W
Schnitzel||1 cutlet|200|480|620|36|W
Sandwich|ham sandwich,cheese sandwich,chicken sandwich|1 sandwich|180|350|480|20|W
Club sandwich||1 with mayonnaise|280|580|780|34|W
Caesar salad|chicken caesar salad|1 plate with dressing|280|400|580|26|W
Green salad|salad,side salad|1 bowl with light dressing|150|60|140|2|W
Vegetable soup|soup,tomato soup|1 bowl|300|100|190|4|W
Baked potato|jacket potato|1 potato with butter|250|270|350|6|W
Mashed potato|mash|1 serving with butter|200|200|280|4|W
Boiled potatoes|potato|1 serving|180|140|170|4|W
Steamed vegetables|vegetables,broccoli,veg|1 cup|150|45|80|4|W
Coleslaw||Small side|100|120|180|1|W
Baked beans|beans|Half a can|200|150|190|9|W
Boiled egg|egg,hard boiled egg,ไข่ต้ม|1 egg|50|70|80|6|-
Fried egg|ไข่ดาว|1 egg in oil|55|90|130|6|-
Scrambled eggs|omelette,omelet|2 eggs with butter|130|200|280|14|W
Toast|bread,slice bread,white bread|1 slice|35|80|105|3|-
Toast with butter|buttered toast|1 slice|42|120|155|3|-
Croissant||1|60|230|280|5|-
Pancakes|american pancakes|3 with syrup|230|450|620|11|W
Oatmeal|porridge,oats|1 bowl with milk|280|220|320|10|W
Cereal|corn flakes,granola|1 bowl with milk|230|220|340|8|W
Yogurt|yoghurt,greek yogurt|1 small pot|150|100|160|10|-
Cheese|cheddar|2 slices|40|140|170|10|-
Avocado||Half|80|120|150|2|-
Tofu||1 serving|120|110|170|13|-
Nuts|almonds,peanuts,cashews,cashew nuts|1 handful|30|170|195|6|-
Banana|กล้วย|1 medium|118|90|115|1|-
Apple||1 medium|180|85|105|0|-
Orange||1 medium|140|60|80|1|-
Mango|มะม่วง|1 whole, flesh|200|110|140|2|-
Watermelon|แตงโม|2 slices|280|75|100|2|-
Pineapple|สับปะรด|1 cup|165|75|95|1|-
Fruit salad|mixed fruit,fruit|1 bowl|200|90|140|2|-
Dates||3 large|72|190|210|1|-
Chocolate|chocolate bar,milk chocolate|1 standard bar|45|220|260|3|-
Cake|chocolate cake,birthday cake|1 slice|100|330|430|5|W
Cheesecake||1 slice|120|370|470|7|W
Ice cream|gelato,ไอศกรีม,ไอติม|2 scoops|130|250|320|5|W
Coconut ice cream|ไอติมกะทิ|1 cup|120|200|290|3|A
Cookie|biscuit,cookies|1 medium|30|130|160|2|-
Doughnut|donut|1|65|240|310|4|-
Potato chips|crisps,lays|1 small bag|30|150|170|2|-
Popcorn||1 medium box|60|280|350|5|W
Protein shake|whey protein,whey|1 scoop with water|300|110|140|24|-
Thai iced tea|thai tea,cha yen,milk tea,ชาไทย,ชาเย็น|1 glass|400|200|300|3|-
Bubble tea|boba,pearl milk tea,ชานม|1 cup with pearls|500|330|480|4|-
Coffee|black coffee,americano,tea,green tea|1 cup, no sugar|250|2|10|0|-
Latte|cappuccino,flat white,coffee with milk|1 cup whole milk|300|120|190|8|-
Iced coffee|thai iced coffee,กาแฟเย็น|1 glass, sweetened|400|180|280|4|-
Coconut water|coconut,มะพร้าว|1 coconut|330|60|85|1|-
Coke|cola,soda,soft drink,pepsi,sprite,fanta,โค้ก|1 can|330|130|145|0|-
Diet soda|coke zero,diet coke,pepsi max,zero sugar|1 can|330|0|3|0|-
Orange juice|juice,fruit juice,apple juice|1 glass|250|105|125|2|-
Smoothie|fruit shake,mango smoothie,mango shake,น้ำปั่น|1 glass with some sugar|400|180|300|3|-
Milk||1 glass whole|250|150|165|8|-
Chocolate milk|milkshake|1 glass|250|190|260|8|-
Beer|lager,chang,singha,leo,เบียร์|1 small bottle|330|130|155|1|-
Wine|red wine,white wine|1 glass|150|115|130|0|-
Whisky|whiskey,vodka,rum,gin,spirit|1 shot|44|95|105|0|-
Cocktail|mojito,margarita|1 glass|200|170|280|0|-
Water|sparkling water,soda water|1 glass|250|0|0|0|-
Peanut butter||1 tablespoon|16|90|100|4|-
Butter||1 tablespoon|14|95|105|0|-
Olive oil|oil,cooking oil|1 tablespoon|14|115|125|0|-
Mayonnaise|mayo|1 tablespoon|14|90|100|0|-
Sweet chili sauce|ketchup,sauce|1 tablespoon|18|20|40|0|-
Honey|sugar,syrup|1 tablespoon|20|50|65|0|-
`.trim().split('\n').map(l => { const p = l.split('|'); return { name: p[0], alt: p[1] ? p[1].split(',') : [], portion: p[2], g: +p[3], low: +p[4], high: +p[5], protein: +p[6], home: p[7] }; });

const ASIA = new Set('TH VN LA KH MM MY SG ID PH JP KR KP CN HK TW MO IN LK NP BD PK MV BT TL BN'.split(' '));
const BIG = { US: 1.35, CA: 1.2, AU: 1.15, NZ: 1.15 };
const servings = c => ASIA.has(c) ? 1 : BIG[c] || 1.1;
const SIZE = { Small: .7, Normal: 1, Large: 1.4 };

const STOP = new Set('a an the of in on with and some big fresh my plate bowl cup glass piece pieces homemade top over style small large'.split(' '));
const SAME = { prawn: 'shrimp', prawns: 'shrimp', goong: 'shrimp', yoghurt: 'yogurt', veggies: 'vegetable', veg: 'vegetable', chilli: 'chili', chile: 'chili', barbecue: 'grilled', bbq: 'grilled' };
const norm = s => s.toLowerCase().normalize('NFC').replace(/['’]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const stem = w => { w = SAME[w] || w; if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'; if (w.length > 4 && /(ch|sh|ss|to)es$/.test(w)) return w.slice(0, -2); return w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w; };
const words = s => norm(s).split(' ').filter(w => w && !STOP.has(w)).map(stem);
const THAI = /[\u0e00-\u0e7f]/;
/* true when a and b differ by at most one typed letter */
function near(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let x = a.length - 1, y = b.length - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y--; }
  return Math.max(x - i, y - i) <= 0 || (x - i === 1 && y - i === 1 && a[i] === b[y] && a[x] === b[i]);
}
const INDEX = FOODS.flatMap(f => [f.name, ...f.alt].map(n => ({ f, raw: norm(n), w: words(n) })));

function find(text) {
  const raw = norm(text), q = words(text.replace(/\d+([.,]\d+)?\s*(g|grams?|ml|x)?\b/gi, ' '));
  let best = null, top = 0;
  for (const e of INDEX) {
    let s = 0;
    if (e.raw === raw) s = 2;
    else if (THAI.test(e.raw)) { if (raw.replace(/ /g, '').includes(e.raw)) s = .7 + e.raw.length / 100; }
    else if (q.length && e.w.length) {
      let hit = 0; for (const w of e.w) { if (q.includes(w)) hit += 1; else if (q.some(v => near(v, w))) hit += .9; }
      s = 2 * hit / (q.length + e.w.length);
    }
    if (s > top) { top = s; best = e.f; }
  }
  return top >= .6 ? best : null;
}

/* text + size + country -> {name, portion, low, high, protein} or null */
function estimate(text, size, country) {
  const own = text.match(/(\d+(?:[.,]\d+)?)\s*(?:k?cals?|calories|kilocalories)\b/i);
  if (own) { const k = parseFloat(own[1].replace(',', '.')); return { name: text.replace(own[0], '').replace(/[\s,(]+$/, '').trim() || 'My food', portion: 'Your own number', low: k, high: k, protein: null }; }
  const f = find(text); if (!f) return null;
  const wt = text.match(/(\d+(?:[.,]\d+)?)\s*(?:g|grams?|ml)\b/i), n = text.match(/^\s*(\d{1,2})\s*x?\s+\D/i);
  let k, portion = f.portion;
  if (wt) { const g = parseFloat(wt[1].replace(',', '.')); k = g / f.g; portion = `${g} g or ml, as you typed`; }
  else {
    k = SIZE[size] || 1;
    if (f.home === '-') { if (n && +n[1] > 0) { k *= +n[1]; portion = `${n[1]} × ${f.portion.toLowerCase()}`; } }
    else k *= servings(country) / (f.home === 'A' ? 1 : 1.1);
    portion += `, about ${Math.round(f.g * k / 5) * 5} g`;
  }
  return { name: f.name, portion, low: f.low * k, high: f.high * k, protein: f.protein * k };
}
if (typeof module !== 'undefined') module.exports = { FOODS, find, estimate };
