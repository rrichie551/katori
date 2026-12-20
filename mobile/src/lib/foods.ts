import type { Diet, Macros } from './nutrition';

export type FoodTag = 'veg' | 'egg' | 'nonveg' | 'vegan' | 'jain';
export type Region = 'north' | 'south' | 'west' | 'east' | 'all';

export interface Food extends Macros {
  id: string;
  en: string;
  hi: string;
  /** Common serving, e.g. "1 katori (150 g)". */
  servingEn: string;
  servingHi: string;
  grams: number;
  tags: FoodTag[];
  region: Region;
  aliases?: string[];
}

/*
 * Approximate values for home-style cooking per common serving, compiled from
 * standard Indian food composition tables and recipe averages. Restaurant food
 * usually carries more oil. A katori here is a 150 ml bowl.
 */
type Row = [string, string, string, string, string, number, number, number, number, number, FoodTag[], Region, string[]?];

const K = '1 katori', KH = '1 कटोरी';
const V: FoodTag[] = ['veg'];
const VJ: FoodTag[] = ['veg', 'jain'];
const VV: FoodTag[] = ['veg', 'vegan'];
const VVJ: FoodTag[] = ['veg', 'vegan', 'jain'];
const E: FoodTag[] = ['egg'];
const N: FoodTag[] = ['nonveg'];

const rows: Row[] = [
  // Breads
  ['roti', 'Roti / Chapati', 'रोटी / चपाती', '1 medium (40 g)', '1 मध्यम (40 ग्रा)', 40, 104, 3.1, 18, 2.4, VVJ, 'all', ['phulka', 'chapathi', 'fulka']],
  ['ghee-roti', 'Roti with ghee', 'घी वाली रोटी', '1 medium', '1 मध्यम', 45, 140, 3.1, 18, 6.4, VJ, 'all'],
  ['paratha-plain', 'Plain paratha', 'सादा पराठा', '1 piece (60 g)', '1 पीस (60 ग्रा)', 60, 200, 4, 26, 9, VJ, 'north'],
  ['aloo-paratha', 'Aloo paratha', 'आलू पराठा', '1 piece (110 g)', '1 पीस (110 ग्रा)', 110, 290, 6, 40, 12, V, 'north'],
  ['paneer-paratha', 'Paneer paratha', 'पनीर पराठा', '1 piece (110 g)', '1 पीस (110 ग्रा)', 110, 320, 11, 33, 16, VJ, 'north'],
  ['naan', 'Butter naan', 'बटर नान', '1 piece (90 g)', '1 पीस (90 ग्रा)', 90, 300, 8, 45, 9, V, 'north'],
  ['puri', 'Puri', 'पूरी', '1 piece (25 g)', '1 पीस (25 ग्रा)', 25, 100, 1.8, 11, 5.5, VVJ, 'all'],
  ['bhatura', 'Bhatura', 'भटूरा', '1 piece (80 g)', '1 पीस (80 ग्रा)', 80, 290, 6, 38, 13, V, 'north'],
  ['thepla', 'Methi thepla', 'मेथी थेपला', '1 piece (40 g)', '1 पीस (40 ग्रा)', 40, 120, 3, 16, 5, V, 'west'],
  ['bajra-roti', 'Bajra roti', 'बाजरे की रोटी', '1 medium (50 g)', '1 मध्यम (50 ग्रा)', 50, 150, 4.5, 28, 2.5, VVJ, 'west'],
  ['makki-roti', 'Makki di roti', 'मक्के की रोटी', '1 medium (60 g)', '1 मध्यम (60 ग्रा)', 60, 180, 3.5, 30, 5, VV, 'north'],
  ['bread-slice', 'Bread slice (white)', 'ब्रेड स्लाइस', '1 slice (25 g)', '1 स्लाइस (25 ग्रा)', 25, 67, 2.2, 12.5, 0.8, VV, 'all'],
  // Rice
  ['rice', 'Steamed rice', 'उबले चावल', '1 katori (150 g)', '1 कटोरी (150 ग्रा)', 150, 195, 4, 43, 0.4, VVJ, 'all', ['chawal', 'bhaat', 'annam']],
  ['jeera-rice', 'Jeera rice', 'जीरा राइस', '1 katori (150 g)', '1 कटोरी (150 ग्रा)', 150, 250, 4.5, 42, 7, VJ, 'north'],
  ['veg-biryani', 'Veg biryani', 'वेज बिरयानी', '1 plate (250 g)', '1 प्लेट (250 ग्रा)', 250, 420, 9, 62, 15, V, 'all'],
  ['chicken-biryani', 'Chicken biryani', 'चिकन बिरयानी', '1 plate (300 g)', '1 प्लेट (300 ग्रा)', 300, 560, 28, 64, 20, N, 'all'],
  ['mutton-biryani', 'Mutton biryani', 'मटन बिरयानी', '1 plate (300 g)', '1 प्लेट (300 ग्रा)', 300, 640, 30, 62, 29, N, 'all'],
  ['khichdi', 'Moong dal khichdi', 'मूंग दाल खिचड़ी', '1 katori (200 g)', '1 कटोरी (200 ग्रा)', 200, 230, 8, 38, 5, VJ, 'all'],
  ['curd-rice', 'Curd rice', 'दही चावल', '1 katori (200 g)', '1 कटोरी (200 ग्रा)', 200, 260, 7, 40, 7, VJ, 'south', ['thayir sadam', 'mosaru anna']],
  ['lemon-rice', 'Lemon rice', 'लेमन राइस', '1 katori (180 g)', '1 कटोरी (180 ग्रा)', 180, 280, 5, 45, 9, VV, 'south'],
  ['pulao', 'Veg pulao', 'वेज पुलाव', '1 katori (180 g)', '1 कटोरी (180 ग्रा)', 180, 290, 6, 46, 9, V, 'north'],
  ['poha', 'Poha', 'पोहा', '1 plate (150 g)', '1 प्लेट (150 ग्रा)', 150, 250, 5, 42, 7, VV, 'west', ['pohe', 'aval']],
  ['upma', 'Upma', 'उपमा', '1 plate (180 g)', '1 प्लेट (180 ग्रा)', 180, 260, 6, 38, 9, V, 'south'],
  // Dals & curries
  ['dal-tadka', 'Dal tadka (toor)', 'दाल तड़का', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 160, 8, 20, 5.5, VJ, 'all', ['arhar dal', 'toor dal', 'dal fry']],
  ['moong-dal', 'Yellow moong dal', 'पीली मूंग दाल', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 140, 8.5, 18, 4, VVJ, 'all'],
  ['dal-makhani', 'Dal makhani', 'दाल मखनी', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 280, 10, 24, 16, VJ, 'north'],
  ['rajma', 'Rajma', 'राजमा', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 210, 9, 28, 7, VV, 'north'],
  ['chole', 'Chole / Chana masala', 'छोले', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 240, 10, 30, 9, VV, 'north', ['chana masala', 'chhole']],
  ['kadhi', 'Kadhi pakora', 'कढ़ी पकौड़ा', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 210, 6, 16, 14, V, 'north'],
  ['sambar', 'Sambar', 'सांभर', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 130, 6, 18, 4, VV, 'south', ['sambhar']],
  ['rasam', 'Rasam', 'रसम', `${K} (150 ml)`, `${KH} (150 मि.ली.)`, 150, 60, 2, 9, 2, VV, 'south'],
  ['paneer-butter-masala', 'Paneer butter masala', 'पनीर बटर मसाला', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 380, 14, 14, 30, VJ, 'north'],
  ['palak-paneer', 'Palak paneer', 'पालक पनीर', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 270, 13, 9, 20, VJ, 'north'],
  ['matar-paneer', 'Matar paneer', 'मटर पनीर', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 290, 13, 14, 20, VJ, 'north'],
  ['kadai-paneer', 'Kadai paneer', 'कड़ाही पनीर', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 310, 14, 12, 23, V, 'north'],
  ['paneer-bhurji', 'Paneer bhurji', 'पनीर भुर्जी', `${K} (120 g)`, `${KH} (120 ग्रा)`, 120, 300, 17, 7, 23, V, 'north'],
  ['aloo-sabzi', 'Aloo sabzi', 'आलू की सब्ज़ी', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 180, 3, 25, 8, VV, 'all'],
  ['aloo-gobi', 'Aloo gobi', 'आलू गोभी', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 160, 4, 18, 8, VV, 'north'],
  ['bhindi', 'Bhindi masala', 'भिंडी मसाला', `${K} (120 g)`, `${KH} (120 ग्रा)`, 120, 150, 3, 12, 10, VV, 'all', ['okra', 'lady finger']],
  ['baingan-bharta', 'Baingan bharta', 'बैंगन भर्ता', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 140, 3, 13, 9, VV, 'north'],
  ['mix-veg', 'Mixed veg sabzi', 'मिक्स वेज', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 150, 4, 15, 8, VV, 'all'],
  ['lauki', 'Lauki sabzi', 'लौकी की सब्ज़ी', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 90, 2, 9, 5, VVJ, 'all', ['bottle gourd', 'doodhi']],
  ['avial', 'Avial', 'अवियल', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 170, 3.5, 12, 12, V, 'south'],
  ['chicken-curry', 'Chicken curry (home style)', 'चिकन करी', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 260, 24, 7, 15, N, 'all'],
  ['butter-chicken', 'Butter chicken', 'बटर चिकन', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 340, 24, 9, 23, N, 'north'],
  ['mutton-curry', 'Mutton curry', 'मटन करी', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 320, 23, 6, 23, N, 'all'],
  ['fish-curry', 'Fish curry', 'मछली करी', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 220, 20, 6, 13, N, 'east', ['macher jhol', 'meen curry']],
  ['egg-curry', 'Egg curry (2 eggs)', 'अंडा करी (2 अंडे)', `${K} (180 g)`, `${KH} (180 ग्रा)`, 180, 280, 14, 9, 21, E, 'all', ['anda curry']],
  ['tandoori-chicken', 'Tandoori chicken', 'तंदूरी चिकन', '2 pieces (200 g)', '2 पीस (200 ग्रा)', 200, 330, 50, 5, 12, N, 'north'],
  ['chicken-tikka', 'Chicken tikka', 'चिकन टिक्का', '6 pieces (150 g)', '6 पीस (150 ग्रा)', 150, 250, 36, 4, 10, N, 'north'],
  // South Indian & tiffin
  ['idli', 'Idli', 'इडली', '1 piece (40 g)', '1 पीस (40 ग्रा)', 40, 58, 2, 12, 0.2, VV, 'south'],
  ['plain-dosa', 'Plain dosa', 'सादा डोसा', '1 piece (80 g)', '1 पीस (80 ग्रा)', 80, 170, 4, 28, 4.5, VV, 'south'],
  ['masala-dosa', 'Masala dosa', 'मसाला डोसा', '1 piece (180 g)', '1 पीस (180 ग्रा)', 180, 360, 7, 50, 15, VV, 'south'],
  ['uttapam', 'Onion uttapam', 'प्याज़ उत्तपम', '1 piece (120 g)', '1 पीस (120 ग्रा)', 120, 210, 5, 34, 6, VV, 'south'],
  ['medu-vada', 'Medu vada', 'मेदु वड़ा', '1 piece (40 g)', '1 पीस (40 ग्रा)', 40, 110, 4, 11, 6, VV, 'south'],
  ['coconut-chutney', 'Coconut chutney', 'नारियल चटनी', '2 tbsp (30 g)', '2 चम्मच (30 ग्रा)', 30, 70, 1, 3, 6, VV, 'south'],
  ['pongal', 'Ven pongal', 'वेन पोंगल', `${K} (180 g)`, `${KH} (180 ग्रा)`, 180, 270, 7, 38, 10, V, 'south'],
  ['appam', 'Appam', 'अप्पम', '1 piece (60 g)', '1 पीस (60 ग्रा)', 60, 120, 2, 24, 1.5, VV, 'south'],
  // Snacks & street food
  ['samosa', 'Samosa', 'समोसा', '1 piece (60 g)', '1 पीस (60 ग्रा)', 60, 260, 4, 26, 16, VV, 'all'],
  ['pakora', 'Onion pakora', 'प्याज़ पकौड़ा', '4 pieces (60 g)', '4 पीस (60 ग्रा)', 60, 200, 5, 18, 12, VV, 'all', ['bhajiya', 'pakoda']],
  ['vada-pav', 'Vada pav', 'वड़ा पाव', '1 piece (130 g)', '1 पीस (130 ग्रा)', 130, 300, 7, 42, 12, VV, 'west'],
  ['pav-bhaji', 'Pav bhaji', 'पाव भाजी', '1 plate (2 pav)', '1 प्लेट (2 पाव)', 300, 480, 11, 64, 20, V, 'west'],
  ['pani-puri', 'Pani puri', 'पानी पूरी', '6 pieces', '6 पीस', 120, 200, 4, 32, 7, VV, 'all', ['golgappa', 'puchka']],
  ['bhel-puri', 'Bhel puri', 'भेल पूरी', '1 plate (100 g)', '1 प्लेट (100 ग्रा)', 100, 220, 5, 36, 6, VV, 'west'],
  ['dhokla', 'Khaman dhokla', 'खमन ढोकला', '3 pieces (90 g)', '3 पीस (90 ग्रा)', 90, 150, 6, 22, 4, V, 'west'],
  ['kachori', 'Kachori', 'कचौरी', '1 piece (50 g)', '1 पीस (50 ग्रा)', 50, 210, 4, 21, 12, VV, 'north'],
  ['chole-bhature', 'Chole bhature', 'छोले भटूरे', '1 plate (2 bhature)', '1 प्लेट (2 भटूरे)', 310, 820, 22, 106, 35, V, 'north'],
  ['maggi', 'Instant noodles (masala)', 'मैगी / इंस्टेंट नूडल्स', '1 pack (70 g dry)', '1 पैकेट (70 ग्रा सूखा)', 70, 310, 7, 45, 12, VV, 'all', ['maggi']],
  ['momos-veg', 'Veg momos (steamed)', 'वेज मोमोज़', '6 pieces', '6 पीस', 150, 240, 7, 40, 5, VV, 'east'],
  ['momos-chicken', 'Chicken momos (steamed)', 'चिकन मोमोज़', '6 pieces', '6 पीस', 150, 280, 16, 34, 8, N, 'east'],
  ['makhana', 'Roasted makhana', 'भुना मखाना', '1 cup (30 g)', '1 कप (30 ग्रा)', 30, 110, 3, 20, 2, VJ, 'all', ['fox nuts', 'lotus seeds']],
  ['namkeen', 'Namkeen / bhujia', 'नमकीन / भुजिया', 'Handful (30 g)', 'मुट्ठी भर (30 ग्रा)', 30, 165, 4, 13, 11, VV, 'all'],
  ['sprouts-chaat', 'Sprouts chaat', 'अंकुरित चाट', '1 bowl (100 g)', '1 कटोरी (100 ग्रा)', 100, 120, 8, 18, 1.5, VV, 'all'],
  // Eggs, dairy & protein
  ['boiled-egg', 'Boiled egg', 'उबला अंडा', '1 large', '1 बड़ा', 50, 78, 6.3, 0.6, 5.3, E, 'all', ['anda']],
  ['omelette', 'Masala omelette (2 eggs)', 'मसाला ऑमलेट (2 अंडे)', '1 omelette', '1 ऑमलेट', 120, 210, 13, 3, 16, E, 'all'],
  ['egg-bhurji', 'Egg bhurji (2 eggs)', 'अंडा भुर्जी (2 अंडे)', '1 serving', '1 सर्विंग', 120, 220, 13, 4, 17, E, 'all'],
  ['paneer-raw', 'Paneer (raw)', 'पनीर', '100 g', '100 ग्रा', 100, 265, 18, 3.5, 20, VJ, 'all'],
  ['tofu', 'Tofu', 'टोफू', '100 g', '100 ग्रा', 100, 120, 13, 2.5, 7, VVJ, 'all'],
  ['soya-chunks', 'Soya chunks (cooked)', 'सोया चंक्स', '1 katori (dry 30 g)', '1 कटोरी (सूखा 30 ग्रा)', 30, 104, 15.6, 9.9, 0.2, VVJ, 'all', ['nutrela']],
  ['curd', 'Curd / Dahi (full fat)', 'दही', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 90, 5, 7, 4.5, VJ, 'all', ['yogurt', 'dahi', 'thayir']],
  ['raita', 'Boondi / cucumber raita', 'रायता', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 110, 5, 9, 6, V, 'all'],
  ['milk', 'Milk (toned)', 'दूध (टोंड)', '1 glass (250 ml)', '1 गिलास (250 मि.ली.)', 250, 145, 7.5, 12, 7.5, VJ, 'all', ['doodh']],
  ['chaas', 'Chaas / Buttermilk', 'छाछ', '1 glass (250 ml)', '1 गिलास (250 मि.ली.)', 250, 50, 2.5, 4, 2.5, V, 'all', ['mattha', 'majjige']],
  ['lassi-sweet', 'Sweet lassi', 'मीठी लस्सी', '1 glass (250 ml)', '1 गिलास (250 मि.ली.)', 250, 230, 7, 36, 6, VJ, 'north'],
  ['chicken-breast', 'Chicken breast (grilled)', 'चिकन ब्रेस्ट (ग्रिल्ड)', '100 g', '100 ग्रा', 100, 165, 31, 0, 3.6, N, 'all'],
  ['whey', 'Whey protein', 'व्हे प्रोटीन', '1 scoop (30 g)', '1 स्कूप (30 ग्रा)', 30, 120, 24, 3, 1.5, VJ, 'all'],
  ['peanuts', 'Roasted peanuts', 'भुनी मूंगफली', 'Handful (30 g)', 'मुट्ठी भर (30 ग्रा)', 30, 170, 7.5, 5, 14, VVJ, 'all', ['moongfali']],
  // Drinks
  ['chai', 'Masala chai with sugar', 'मसाला चाय (चीनी सहित)', '1 cup (150 ml)', '1 कप (150 मि.ली.)', 150, 90, 2.5, 13, 3, VJ, 'all', ['tea', 'cutting chai']],
  ['chai-nosugar', 'Chai without sugar', 'चाय (बिना चीनी)', '1 cup (150 ml)', '1 कप (150 मि.ली.)', 150, 50, 2.5, 4, 3, VJ, 'all'],
  ['filter-coffee', 'Filter coffee with sugar', 'फ़िल्टर कॉफ़ी', '1 tumbler (150 ml)', '1 गिलास (150 मि.ली.)', 150, 100, 3, 14, 3.5, VJ, 'south'],
  ['nimbu-pani', 'Nimbu pani (sweet)', 'नींबू पानी (मीठा)', '1 glass (250 ml)', '1 गिलास (250 मि.ली.)', 250, 80, 0, 20, 0, VVJ, 'all'],
  ['coconut-water', 'Coconut water', 'नारियल पानी', '1 coconut (250 ml)', '1 नारियल (250 मि.ली.)', 250, 48, 1.8, 9, 0.5, VVJ, 'all'],
  // Sweets
  ['gulab-jamun', 'Gulab jamun', 'गुलाब जामुन', '1 piece (40 g)', '1 पीस (40 ग्रा)', 40, 150, 2, 22, 6, V, 'all'],
  ['jalebi', 'Jalebi', 'जलेबी', '2 pieces (50 g)', '2 पीस (50 ग्रा)', 50, 200, 1, 32, 8, V, 'all'],
  ['rasgulla', 'Rasgulla', 'रसगुल्ला', '1 piece (50 g)', '1 पीस (50 ग्रा)', 50, 120, 2.5, 25, 1.5, VJ, 'east'],
  ['kheer', 'Rice kheer', 'चावल की खीर', `${K} (150 g)`, `${KH} (150 ग्रा)`, 150, 230, 6, 34, 8, VJ, 'all', ['payasam', 'payesh']],
  ['halwa', 'Sooji halwa', 'सूजी हलवा', `${K} (100 g)`, `${KH} (100 ग्रा)`, 100, 330, 4, 45, 15, VJ, 'all', ['sheera', 'kesari']],
  ['ladoo', 'Besan ladoo', 'बेसन लड्डू', '1 piece (40 g)', '1 पीस (40 ग्रा)', 40, 190, 4, 22, 10, VJ, 'all'],
  ['kaju-katli', 'Kaju katli', 'काजू कतली', '1 piece (15 g)', '1 पीस (15 ग्रा)', 15, 70, 1.5, 8, 3.5, VJ, 'all'],
  // Fruit & sides
  ['banana', 'Banana', 'केला', '1 medium (120 g)', '1 मध्यम (120 ग्रा)', 120, 105, 1.3, 27, 0.4, VVJ, 'all', ['kela']],
  ['apple', 'Apple', 'सेब', '1 medium (180 g)', '1 मध्यम (180 ग्रा)', 180, 95, 0.5, 25, 0.3, VVJ, 'all'],
  ['mango', 'Mango', 'आम', '1 medium (200 g)', '1 मध्यम (200 ग्रा)', 200, 120, 1.6, 30, 0.8, VVJ, 'all', ['aam']],
  ['papaya', 'Papaya', 'पपीता', '1 bowl (150 g)', '1 कटोरी (150 ग्रा)', 150, 65, 0.7, 16, 0.4, VVJ, 'all'],
  ['salad', 'Kachumber salad', 'कचूमर सलाद', '1 bowl (100 g)', '1 कटोरी (100 ग्रा)', 100, 30, 1.2, 6, 0.2, VV, 'all'],
  ['papad', 'Roasted papad', 'भुना पापड़', '1 piece', '1 पीस', 12, 40, 3, 6, 0.4, VV, 'all'],
  ['pickle', 'Mango pickle', 'आम का अचार', '1 tsp (10 g)', '1 चम्मच (10 ग्रा)', 10, 30, 0.2, 1, 2.8, VV, 'all', ['achar']],
  ['ghee', 'Ghee', 'घी', '1 tsp (5 g)', '1 चम्मच (5 ग्रा)', 5, 45, 0, 0, 5, VJ, 'all'],
];

export const FOODS: Food[] = rows.map(
  ([id, en, hi, servingEn, servingHi, grams, calories, protein, carbs, fat, tags, region, aliases]) => ({
    id, en, hi, servingEn, servingHi, grams, calories, protein, carbs, fat, tags, region, aliases,
  })
);

const FOOD_BY_ID = new Map(FOODS.map((f) => [f.id, f]));
export function foodById(id: string): Food | undefined {
  return FOOD_BY_ID.get(id);
}

/** Lower-case, strip accents and punctuation so "Chhole", "chole" and "छोले" all match well. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function fitsDiet(food: Food, diet: Diet): boolean {
  switch (diet) {
    case 'nonveg':
      return true;
    case 'eggetarian':
      return !food.tags.includes('nonveg');
    case 'veg':
      return food.tags.includes('veg');
    case 'vegan':
      return food.tags.includes('vegan');
    case 'jain':
      return food.tags.includes('jain');
  }
}

/** Ranked search across English, Hindi and common aliases. Prefix matches beat substring matches. */
export function searchFoods(query: string, opts: { diet?: Diet; limit?: number } = {}): Food[] {
  const q = normalize(query);
  const pool = opts.diet ? FOODS.filter((f) => fitsDiet(f, opts.diet!)) : FOODS;
  if (!q) return pool.slice(0, opts.limit ?? 30);
  const scored: { f: Food; s: number }[] = [];
  for (const f of pool) {
    const names = [f.en, f.hi, f.id.replace(/-/g, ' '), ...(f.aliases ?? [])].map(normalize);
    let best = 0;
    for (const n of names) {
      if (n === q) best = Math.max(best, 100);
      else if (n.startsWith(q)) best = Math.max(best, 80);
      else if (n.split(' ').some((w) => w.startsWith(q))) best = Math.max(best, 60);
      else if (n.includes(q)) best = Math.max(best, 40);
    }
    if (best > 0) scored.push({ f, s: best - f.en.length / 100 });
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, opts.limit ?? 30).map((x) => x.f);
}
