import { FoodCategory, FoodItem, NutrientVector, UnitType } from '../models/nutrition.models';

type CompactFood = [
  id: string,
  name: string,
  aliases: string[],
  category: FoodCategory,
  // [cal, pro, iron, calc, carb, fat, fib, vitC, pot, sod] per 100g
  nutrients: [number, number, number, number, number, number, number, number, number, number],
  defaultUnit: UnitType,
  unitWeights: Partial<Record<UnitType, number>>,
  density?: number
];

function buildFood(row: CompactFood): FoodItem {
  const [id, name, aliases, category, n, defaultUnit, unitWeights, density] = row;
  const per100g: NutrientVector = {
    calories: n[0],
    protein: n[1],
    iron: n[2],
    calcium: n[3],
    carbs: n[4],
    fat: n[5],
    fiber: n[6],
    vitaminC: n[7],
    potassium: n[8],
    sodium: n[9],
  };
  return {
    id,
    name,
    aliases,
    category,
    per100g,
    defaultUnit,
    unitWeights,
    density,
  };
}

/**
 * 124 curated offline Indian & everyday foods with ICMR-NIN / IFCT-grounded per-100g
 * Calories, Protein, Iron, Calcium, Carbs, Fat, Fiber, Vitamin C, Potassium, and Sodium.
 */
const COMPACT_INDIAN_FOODS: CompactFood[] = [
  // ==================== ROTI & BREADS (14) ====================
  ['phulka-roti', 'Phulka Roti (Whole Wheat)', ['chapati', 'roti', 'fulka', 'tawa roti'], 'Roti & Breads', [264, 8.8, 3.6, 32, 52.5, 1.8, 7.6, 0, 260, 12], 'piece', { piece: 35, small: 28, medium: 35, large: 48, plate: 105 }],
  ['butter-roti', 'Butter / Ghee Roti', ['ghee chapati', 'makkhan roti'], 'Roti & Breads', [315, 8.2, 3.3, 31, 48.0, 9.8, 6.9, 0, 240, 55], 'piece', { piece: 40, small: 32, medium: 40, large: 52, plate: 120 }],
  ['jowar-bhakri', 'Jowar Bhakri (Sorghum Roti)', ['jowar roti', 'jolada rotti'], 'Roti & Breads', [255, 7.5, 3.9, 25, 53.0, 1.7, 7.2, 0, 270, 15], 'piece', { piece: 55, small: 42, medium: 55, large: 72, plate: 110 }],
  ['bajra-roti', 'Bajra Roti (Pearl Millet)', ['bajre ki roti', 'sajje rotti'], 'Roti & Breads', [268, 8.4, 5.8, 34, 50.2, 3.6, 8.1, 0, 285, 16], 'piece', { piece: 60, small: 45, medium: 60, large: 78, plate: 120 }],
  ['ragi-roti', 'Ragi Roti (Finger Millet)', ['nachni bhakri', 'ragi rotti'], 'Roti & Breads', [248, 5.6, 3.1, 245, 51.0, 1.5, 8.4, 0, 310, 22], 'piece', { piece: 55, small: 42, medium: 55, large: 70, plate: 110 }],
  ['makki-roti', 'Makki ki Roti (Cornmeal)', ['makka roti', 'maize roti'], 'Roti & Breads', [262, 6.4, 2.1, 18, 52.0, 3.2, 6.2, 0, 210, 20], 'piece', { piece: 65, small: 50, medium: 65, large: 85, plate: 130 }],
  ['plain-paratha', 'Plain Wheat Paratha', ['tawa paratha', 'triangle paratha'], 'Roti & Breads', [326, 7.8, 3.1, 28, 49.0, 11.2, 6.4, 0, 225, 165], 'piece', { piece: 65, small: 50, medium: 65, large: 85, plate: 130 }],
  ['aloo-paratha', 'Aloo Paratha (Stuffed)', ['potato paratha'], 'Roti & Breads', [258, 5.9, 2.2, 24, 39.5, 8.6, 4.6, 6, 315, 290], 'piece', { piece: 115, small: 90, medium: 115, large: 145, plate: 230 }],
  ['paneer-paratha', 'Paneer Paratha', ['cottage cheese paratha'], 'Roti & Breads', [296, 11.4, 2.1, 148, 34.5, 12.6, 4.2, 2, 235, 305], 'piece', { piece: 120, small: 95, medium: 120, large: 150, plate: 240 }],
  ['gobi-paratha', 'Gobi Paratha', ['cauliflower paratha'], 'Roti & Breads', [242, 6.3, 2.3, 30, 36.0, 8.1, 5.2, 16, 280, 285], 'piece', { piece: 115, small: 90, medium: 115, large: 145, plate: 230 }],
  ['methi-thepla', 'Methi Thepla', ['fenugreek flatbread', 'gujarati thepla'], 'Roti & Breads', [295, 7.9, 4.2, 76, 44.0, 9.6, 6.8, 12, 295, 310], 'piece', { piece: 42, small: 32, medium: 42, large: 55, plate: 126 }],
  ['tandoori-roti', 'Tandoori Roti', ['clay oven roti'], 'Roti & Breads', [275, 8.9, 3.3, 34, 54.0, 2.1, 6.8, 0, 235, 180], 'piece', { piece: 55, small: 45, medium: 55, large: 75, plate: 110 }],
  ['garlic-naan', 'Garlic Butter Naan', ['naan', 'tandoori naan'], 'Roti & Breads', [318, 8.6, 2.4, 58, 50.5, 9.2, 2.5, 2, 145, 420], 'piece', { piece: 85, small: 65, medium: 85, large: 110, plate: 170 }],
  ['poori', 'Whole Wheat Poori (Puri)', ['puri', 'fried roti'], 'Roti & Breads', [378, 7.2, 2.8, 25, 44.0, 19.2, 5.3, 0, 195, 140], 'piece', { piece: 28, small: 22, medium: 28, large: 38, plate: 112 }],

  // ==================== DAL & LEGUMES (14) ====================
  ['yellow-dal-tadka', 'Yellow Dal Tadka (Arhar/Toor)', ['daal', 'dal', 'toor dal', 'arhar dal'], 'Dal & Legumes', [118, 6.4, 1.9, 28, 15.8, 3.4, 4.1, 4, 295, 280], 'katori', { katori: 150, cup: 240, small: 110, medium: 150, large: 210, plate: 260, tbsp: 15, tsp: 5 }, 1.02],
  ['moong-dal-plain', 'Plain Yellow Moong Dal', ['mung dal', 'dhuli moong', 'light dal'], 'Dal & Legumes', [102, 6.8, 1.7, 26, 15.2, 1.6, 3.8, 2, 280, 230], 'katori', { katori: 150, cup: 240, small: 110, medium: 150, large: 210, plate: 250, tbsp: 15 }, 1.02],
  ['dal-makhani', 'Dal Makhani (Black Urad)', ['kali dal', 'makhani dal'], 'Dal & Legumes', [168, 6.9, 2.4, 56, 16.5, 8.4, 4.8, 3, 330, 360], 'katori', { katori: 160, cup: 250, small: 120, medium: 160, large: 225, plate: 280 }, 1.05],
  ['masoor-dal', 'Masoor Dal (Red Lentil)', ['lal dal', 'pink lentil dal'], 'Dal & Legumes', [114, 7.1, 2.5, 22, 16.2, 2.3, 4.2, 3, 290, 250], 'katori', { katori: 150, cup: 240, small: 110, medium: 150, large: 210, plate: 250 }, 1.02],
  ['chana-dal', 'Chana Dal Fry', ['bengal gram dal', 'split chickpea dal'], 'Dal & Legumes', [132, 7.2, 2.3, 31, 18.0, 3.5, 5.1, 3, 310, 275], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 215, plate: 260 }, 1.03],
  ['rajma-masala', 'Rajma Masala (Kidney Beans)', ['rajma', 'kidney bean curry'], 'Dal & Legumes', [136, 6.8, 2.5, 38, 19.2, 3.6, 5.6, 5, 360, 310], 'katori', { katori: 160, cup: 250, small: 120, medium: 160, large: 225, plate: 280 }, 1.05],
  ['chole-masala', 'Chole (Chana Masala)', ['chhole', 'kabuli chana', 'chickpea curry'], 'Dal & Legumes', [148, 6.9, 2.6, 46, 20.1, 4.4, 5.8, 6, 320, 345], 'katori', { katori: 160, cup: 250, small: 120, medium: 160, large: 225, plate: 280 }, 1.05],
  ['kala-chana', 'Kala Chana Curry (Black Chickpea)', ['black chana', 'desi chana'], 'Dal & Legumes', [142, 7.4, 3.3, 54, 19.8, 3.6, 6.4, 4, 345, 290], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 215, plate: 260 }, 1.04],
  ['sambar', 'South Indian Sambar', ['sambhar', 'lentil vegetable stew'], 'Dal & Legumes', [78, 3.5, 1.4, 34, 11.4, 1.9, 3.1, 9, 235, 320], 'katori', { katori: 150, cup: 240, small: 110, medium: 150, large: 220, glass: 240 }, 1.02],
  ['kadhi-pakora', 'Punjabi Kadhi Pakora', ['besan kadhi', 'dahi kadhi'], 'Dal & Legumes', [116, 4.2, 1.2, 68, 10.6, 6.4, 1.8, 2, 175, 330], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 220, plate: 260 }, 1.03],
  ['lobhia-curry', 'Lobia Curry (Black-Eyed Peas)', ['chawli', 'rongi', 'black eyed pea'], 'Dal & Legumes', [124, 6.6, 2.3, 30, 17.4, 2.9, 5.0, 4, 315, 275], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 215 }, 1.03],
  ['sprouted-moong', 'Sprouted Moong Salad (Raw/Steamed)', ['ankurit moong', 'moong sprouts'], 'Dal & Legumes', [74, 6.2, 1.9, 28, 11.5, 0.5, 4.4, 18, 265, 45], 'katori', { katori: 100, cup: 160, small: 75, medium: 100, large: 150, plate: 180 }, 0.68],
  ['dal-palak', 'Dal Palak (Spinach Lentil)', ['palak dal', 'spinach dal'], 'Dal & Legumes', [106, 6.1, 2.9, 64, 13.6, 2.9, 4.2, 14, 355, 270], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 215 }, 1.03],
  ['misal-usal', 'Matki Usal (Sprouted Moth Curry)', ['moth bean curry', 'misal'], 'Dal & Legumes', [135, 7.6, 2.8, 44, 18.2, 3.4, 5.2, 6, 330, 315], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 220 }, 1.03],

  // ==================== SABZI & CURRIES (18) ====================
  ['aloo-gobi', 'Aloo Gobi (Dry Sabzi)', ['potato cauliflower', 'gobhi aloo'], 'Sabzi & Curries', [112, 2.6, 1.1, 26, 14.2, 5.1, 3.1, 26, 335, 290], 'katori', { katori: 120, cup: 190, small: 90, medium: 120, large: 170, plate: 210 }, 0.8],
  ['bhindi-masala', 'Bhindi Masala (Okra Fry)', ['ladyfinger sabzi', 'bhindi'], 'Sabzi & Curries', [118, 2.4, 1.2, 68, 10.4, 7.6, 3.8, 16, 285, 285], 'katori', { katori: 105, cup: 165, small: 80, medium: 105, large: 150, plate: 180 }, 0.7],
  ['palak-paneer', 'Palak Paneer', ['spinach cottage cheese'], 'Sabzi & Curries', [164, 8.6, 2.9, 195, 6.4, 11.8, 2.8, 15, 365, 340], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 220, plate: 270 }, 1.03],
  ['matar-paneer', 'Matar Paneer', ['peas paneer curry'], 'Sabzi & Curries', [176, 8.4, 1.4, 158, 10.6, 11.2, 2.9, 10, 260, 355], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 220, plate: 270 }, 1.03],
  ['paneer-butter-masala', 'Paneer Butter Masala', ['paneer makhani', 'shahi paneer'], 'Sabzi & Curries', [218, 8.2, 1.1, 165, 10.8, 16.2, 1.9, 8, 240, 410], 'katori', { katori: 160, cup: 250, small: 120, medium: 160, large: 225, plate: 280 }, 1.05],
  ['kadai-paneer', 'Kadai Paneer', ['karahi paneer'], 'Sabzi & Curries', [192, 9.1, 1.3, 174, 8.8, 13.6, 2.4, 24, 275, 365], 'katori', { katori: 150, cup: 235, small: 110, medium: 150, large: 210 }, 1.0],
  ['paneer-bhurji', 'Paneer Bhurji (Scrambled Paneer)', ['paneer scramble'], 'Sabzi & Curries', [225, 13.6, 1.1, 285, 5.4, 16.8, 1.4, 11, 215, 330], 'katori', { katori: 130, cup: 205, small: 95, medium: 130, large: 185 }, 0.86],
  ['baingan-bharta', 'Baingan Bharta (Roasted Eggplant)', ['brinjal bharta'], 'Sabzi & Curries', [94, 1.9, 0.9, 22, 9.6, 5.4, 3.6, 9, 265, 295], 'katori', { katori: 135, cup: 215, small: 100, medium: 135, large: 190 }, 0.9],
  ['lauki-sabzi', 'Lauki Sabzi (Bottle Gourd)', ['ghiya', 'dudhi sabzi'], 'Sabzi & Curries', [58, 1.1, 0.7, 24, 6.4, 3.1, 1.9, 9, 185, 240], 'katori', { katori: 140, cup: 220, small: 105, medium: 140, large: 195 }, 0.93],
  ['tinda-sabzi', 'Tinda / Torai Sabzi (Gourd)', ['turai', 'ridge gourd', 'apple gourd'], 'Sabzi & Curries', [64, 1.3, 0.8, 28, 7.1, 3.4, 2.2, 11, 195, 245], 'katori', { katori: 140, cup: 220, small: 105, medium: 140, large: 195 }, 0.93],
  ['aloo-matar', 'Aloo Matar Curry', ['potato green peas'], 'Sabzi & Curries', [108, 3.1, 1.2, 24, 15.8, 3.6, 3.2, 14, 310, 295], 'katori', { katori: 150, cup: 240, small: 110, medium: 150, large: 210 }, 1.0],
  ['mix-veg-sabzi', 'Mix Veg Sabzi', ['mixed vegetable', 'veg jalfrezi'], 'Sabzi & Curries', [114, 2.9, 1.2, 36, 12.2, 5.9, 3.5, 22, 295, 310], 'katori', { katori: 130, cup: 205, small: 95, medium: 130, large: 180 }, 0.86],
  ['methi-aloo', 'Methi Aloo (Fenugreek Potato)', ['aloo methi'], 'Sabzi & Curries', [126, 3.2, 3.4, 96, 14.5, 6.2, 3.8, 20, 385, 285], 'katori', { katori: 120, cup: 190, small: 90, medium: 120, large: 170 }, 0.8],
  ['sarson-saag', 'Sarson ka Saag (Mustard Greens)', ['saag', 'mustard spinach curry'], 'Sabzi & Curries', [104, 3.4, 3.8, 138, 8.2, 6.4, 4.1, 28, 410, 315], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 220 }, 1.03],
  ['jeera-aloo', 'Jeera Aloo (Cumin Potatoes)', ['dry potato sabzi'], 'Sabzi & Curries', [138, 2.2, 0.9, 14, 19.6, 5.6, 2.4, 12, 390, 285], 'katori', { katori: 125, cup: 200, small: 95, medium: 125, large: 175 }, 0.83],
  ['cabbage-matar', 'Patta Gobi Matar (Cabbage Sabzi)', ['band gobi', 'cabbage peas'], 'Sabzi & Curries', [86, 2.4, 1.0, 42, 9.8, 4.1, 3.2, 28, 235, 265], 'katori', { katori: 115, cup: 185, small: 85, medium: 115, large: 165 }, 0.77],
  ['soya-chunks-curry', 'Soyabean (Nutrela) Curry', ['soya chunk sabzi', 'meal maker'], 'Sabzi & Curries', [145, 15.6, 4.2, 95, 11.4, 4.2, 4.8, 5, 425, 325], 'katori', { katori: 155, cup: 245, small: 115, medium: 155, large: 220 }, 1.03],
  ['mushroom-matar', 'Mushroom Matar Masala', ['mushroom curry'], 'Sabzi & Curries', [106, 3.8, 1.1, 24, 9.6, 5.8, 2.6, 12, 325, 310], 'katori', { katori: 145, cup: 230, small: 110, medium: 145, large: 205 }, 0.96],

  // ==================== RICE & BIRYANI (11) ====================
  ['steamed-white-rice', 'Steamed White Rice (Cooked)', ['chawal', 'plain rice', 'bhaat'], 'Rice & Biryani', [130, 2.7, 0.4, 10, 28.2, 0.3, 0.5, 0, 35, 4], 'katori', { katori: 140, cup: 195, small: 105, medium: 140, large: 210, plate: 250 }, 0.88],
  ['brown-rice', 'Cooked Brown Rice', ['whole grain rice'], 'Rice & Biryani', [123, 2.7, 0.6, 12, 25.6, 1.0, 1.9, 0, 86, 5], 'katori', { katori: 140, cup: 195, small: 105, medium: 140, large: 210, plate: 250 }, 0.88],
  ['jeera-rice', 'Jeera Rice (Cumin Rice)', ['zeera rice'], 'Rice & Biryani', [162, 2.9, 0.7, 15, 28.4, 4.0, 0.8, 0, 48, 220], 'katori', { katori: 145, cup: 205, small: 110, medium: 145, large: 215, plate: 260 }, 0.9],
  ['veg-pulao', 'Vegetable Pulao', ['matar pulao', 'pulav'], 'Rice & Biryani', [158, 3.6, 1.0, 24, 26.2, 4.4, 2.2, 8, 125, 275], 'plate', { plate: 260, katori: 150, cup: 210, small: 160, medium: 260, large: 350 }, 0.92],
  ['veg-biryani', 'Vegetable Dum Biryani', ['subz biryani'], 'Rice & Biryani', [178, 4.2, 1.3, 36, 26.8, 5.9, 2.5, 6, 145, 365], 'plate', { plate: 300, katori: 160, cup: 225, small: 200, medium: 300, large: 420 }, 0.95],
  ['chicken-biryani', 'Chicken Dum Biryani', ['hyderabadi biryani', 'murgh biryani'], 'Rice & Biryani', [194, 11.2, 1.3, 32, 21.8, 6.8, 1.4, 3, 190, 415], 'plate', { plate: 320, katori: 170, cup: 240, small: 220, medium: 320, large: 450 }, 0.98],
  ['moong-khichdi', 'Moong Dal Khichdi', ['khichri', 'dal khichdi'], 'Rice & Biryani', [122, 4.6, 1.2, 20, 19.6, 2.6, 2.4, 1, 145, 240], 'katori', { katori: 165, cup: 250, small: 130, medium: 165, large: 240, plate: 290 }, 1.04],
  ['curd-rice', 'Curd Rice (Thayir Sadam)', ['dahi chawal', 'yogurt rice'], 'Rice & Biryani', [132, 3.8, 0.5, 84, 20.5, 3.8, 0.6, 2, 118, 225], 'katori', { katori: 165, cup: 250, small: 130, medium: 165, large: 240, plate: 280 }, 1.04],
  ['lemon-rice', 'Lemon Rice (Chitranna)', ['nimbu chawal'], 'Rice & Biryani', [168, 3.4, 0.9, 18, 27.6, 4.9, 1.3, 8, 92, 290], 'katori', { katori: 150, cup: 215, small: 115, medium: 150, large: 220, plate: 260 }, 0.92],
  ['tamarind-rice', 'Tamarind Rice (Puliyogare)', ['pulihora'], 'Rice & Biryani', [182, 3.5, 1.3, 24, 28.8, 5.8, 1.6, 2, 130, 340], 'katori', { katori: 150, cup: 215, small: 115, medium: 150, large: 220, plate: 260 }, 0.92],
  ['rajma-chawal-bowl', 'Rajma Chawal Bowl (Combo)', ['rajma rice'], 'Rice & Biryani', [138, 4.9, 1.5, 24, 23.8, 2.1, 3.2, 3, 205, 185], 'plate', { plate: 320, katori: 170, cup: 250, small: 220, medium: 320, large: 440 }, 1.0],

  // ==================== SOUTH INDIAN (13) ====================
  ['steamed-idli', 'Steamed Idli', ['idly', 'rice cake'], 'South Indian', [146, 4.2, 0.8, 18, 30.2, 0.6, 1.5, 0, 72, 220], 'piece', { piece: 55, small: 45, medium: 55, large: 70, plate: 165 }],
  ['rava-idli', 'Rava Idli (Sooji Idli)', ['suji idli'], 'South Indian', [172, 4.8, 0.9, 32, 28.4, 4.4, 1.6, 2, 95, 285], 'piece', { piece: 65, small: 50, medium: 65, large: 82, plate: 195 }],
  ['plain-dosa', 'Plain Dosa (Crisp)', ['sada dosa', 'dosai'], 'South Indian', [198, 4.8, 1.0, 22, 33.4, 4.9, 1.7, 0, 88, 310], 'piece', { piece: 85, small: 65, medium: 85, large: 115, plate: 170 }],
  ['masala-dosa', 'Masala Dosa (with Potato)', ['aloo dosa'], 'South Indian', [186, 4.1, 1.1, 21, 29.2, 5.8, 2.2, 7, 198, 345], 'piece', { piece: 185, small: 145, medium: 185, large: 240, plate: 220 }],
  ['rava-dosa', 'Rava Dosa', ['crispy sooji dosa'], 'South Indian', [218, 4.6, 1.0, 24, 34.0, 7.1, 1.6, 2, 96, 335], 'piece', { piece: 100, small: 75, medium: 100, large: 130, plate: 200 }],
  ['onion-uttapam', 'Onion Tomato Uttapam', ['uthappam'], 'South Indian', [168, 4.5, 0.9, 25, 28.8, 3.8, 2.1, 7, 138, 295], 'piece', { piece: 120, small: 95, medium: 120, large: 155, plate: 240 }],
  ['medu-vada', 'Medu Vada (Urad Dal Donut)', ['uzhunnu vada', 'wada'], 'South Indian', [285, 9.2, 2.2, 44, 32.5, 13.4, 4.5, 0, 245, 360], 'piece', { piece: 55, small: 42, medium: 55, large: 72, plate: 110 }],
  ['ven-pongal', 'Ven Pongal (Khara Pongal)', ['ghee pongal'], 'South Indian', [164, 4.8, 1.1, 20, 22.8, 5.9, 1.8, 0, 128, 265], 'katori', { katori: 165, cup: 245, small: 125, medium: 165, large: 235, plate: 280 }, 1.02],
  ['rava-upma', 'Vegetable Rava Upma', ['sooji upma', 'uppittu'], 'South Indian', [148, 3.6, 1.0, 22, 23.2, 4.4, 2.1, 6, 118, 290], 'katori', { katori: 155, cup: 230, small: 115, medium: 155, large: 225, plate: 260 }, 0.96],
  ['pesarattu', 'Pesarattu (Green Moong Dosa)', ['moong dosa', 'andhra dosa'], 'South Indian', [166, 8.6, 2.4, 42, 24.4, 3.6, 4.9, 4, 310, 265], 'piece', { piece: 95, small: 75, medium: 95, large: 125, plate: 190 }],
  ['appam', 'Kerala Appam (Palappam)', ['rice hopper'], 'South Indian', [164, 2.8, 0.6, 12, 31.8, 2.8, 1.1, 0, 68, 210], 'piece', { piece: 65, small: 50, medium: 65, large: 85, plate: 195 }],
  ['puttu', 'Steamed Rice Puttu (with Coconut)', ['chiratta puttu'], 'South Indian', [195, 3.6, 0.9, 16, 36.2, 4.2, 2.2, 1, 110, 165], 'piece', { piece: 120, small: 90, medium: 120, large: 165, plate: 220 }],
  ['coconut-chutney', 'Fresh Coconut Chutney', ['nariyal chutney'], 'South Indian', [182, 2.8, 1.3, 18, 8.4, 15.6, 4.2, 4, 215, 340], 'tbsp', { tbsp: 18, tsp: 6, katori: 60, small: 30, medium: 50, large: 80 }, 1.0],

  // ==================== SNACKS & BREAKFAST (17) ====================
  ['kanda-poha', 'Kanda Batata Poha (with Peanuts)', ['poha', 'flattened rice'], 'Snacks & Breakfast', [156, 3.5, 2.2, 18, 25.4, 4.6, 2.1, 8, 145, 285], 'katori', { katori: 140, cup: 210, small: 110, medium: 140, large: 210, plate: 230 }, 0.85],
  ['sabudana-khichdi', 'Sabudana Khichdi (Tapioca)', ['sago khichdi'], 'Snacks & Breakfast', [214, 3.6, 0.9, 18, 35.8, 6.4, 1.4, 5, 162, 265], 'katori', { katori: 145, cup: 215, small: 110, medium: 145, large: 210, plate: 240 }, 0.9],
  ['besan-chilla', 'Besan Chilla (Gram Flour Pancake)', ['besan cheela', 'pudla'], 'Snacks & Breakfast', [192, 9.6, 2.6, 38, 24.5, 6.2, 4.8, 9, 325, 295], 'piece', { piece: 85, small: 65, medium: 85, large: 115, plate: 170 }],
  ['moong-chilla', 'Moong Dal Chilla (High Protein)', ['moong cheela'], 'Snacks & Breakfast', [168, 10.4, 2.3, 36, 22.8, 3.8, 4.6, 6, 315, 270], 'piece', { piece: 90, small: 70, medium: 90, large: 120, plate: 180 }],
  ['khaman-dhokla', 'Khaman Dhokla (Steamed)', ['gujarati dhokla'], 'Snacks & Breakfast', [162, 6.2, 1.7, 28, 25.8, 3.8, 3.2, 4, 210, 390], 'piece', { piece: 42, small: 32, medium: 42, large: 55, plate: 168 }],
  ['samosa', 'Punjabi Aloo Samosa', ['singara'], 'Snacks & Breakfast', [276, 4.9, 1.5, 20, 31.6, 14.4, 2.8, 6, 215, 420], 'piece', { piece: 85, small: 60, medium: 85, large: 115, plate: 170 }],
  ['aloo-tikki', 'Aloo Tikki (Pan-Fried)', ['potato patty'], 'Snacks & Breakfast', [196, 3.1, 1.1, 18, 26.2, 8.9, 2.7, 10, 310, 365], 'piece', { piece: 75, small: 55, medium: 75, large: 100, plate: 150 }],
  ['vada-pav', 'Vada Pav (Mumbai Style)', ['wada pao'], 'Snacks & Breakfast', [248, 5.6, 1.6, 34, 34.4, 9.8, 2.8, 6, 225, 460], 'piece', { piece: 125, small: 100, medium: 125, large: 155, plate: 250 }],
  ['pav-bhaji', 'Pav Bhaji (Bhaji + 2 Buttered Pav)', ['pao bhaji'], 'Snacks & Breakfast', [176, 4.4, 1.4, 34, 22.8, 7.6, 3.1, 16, 245, 435], 'plate', { plate: 320, katori: 160, small: 240, medium: 320, large: 420 }],
  ['bhel-puri', 'Bhel Puri (Street Style)', ['jhal muri', 'bhel'], 'Snacks & Breakfast', [192, 4.6, 1.9, 26, 31.8, 5.2, 3.1, 14, 185, 385], 'plate', { plate: 150, katori: 85, cup: 120, small: 110, medium: 150, large: 210 }],
  ['pani-puri', 'Pani Puri / Golgappa (Full Plate)', ['puchka', 'gupchup'], 'Snacks & Breakfast', [145, 3.2, 1.3, 22, 22.8, 4.6, 2.2, 9, 165, 410], 'plate', { plate: 160, piece: 26, small: 120, medium: 160, large: 220 }],
  ['roasted-makhana', 'Roasted Makhana (Fox Nuts)', ['lotus seeds', 'phool makhana'], 'Snacks & Breakfast', [347, 9.7, 1.4, 60, 76.9, 0.6, 7.6, 0, 500, 35], 'katori', { katori: 22, cup: 32, small: 15, medium: 25, large: 40 }],
  ['roasted-chana', 'Roasted Bhuna Chana', ['roasted bengal gram'], 'Snacks & Breakfast', [369, 20.4, 6.2, 58, 58.2, 5.4, 13.8, 1, 710, 45], 'katori', { katori: 45, cup: 75, small: 30, medium: 45, large: 70, tbsp: 12 }],
  ['sprouts-chaat', 'Mixed Sprouts Chaat', ['moong chana chaat'], 'Snacks & Breakfast', [98, 6.8, 2.2, 32, 15.2, 1.1, 4.8, 22, 285, 220], 'katori', { katori: 130, cup: 200, small: 95, medium: 130, large: 185, plate: 210 }],
  ['murmura-chivda', 'Murmura Chivda (Puffed Rice Mix)', ['chiwda', 'kurmura'], 'Snacks & Breakfast', [392, 7.8, 3.2, 34, 68.5, 9.6, 3.8, 1, 185, 390], 'katori', { katori: 30, cup: 45, small: 20, medium: 30, large: 50 }],
  ['paneer-tikka', 'Grilled Paneer Tikka', ['tandoori paneer'], 'Snacks & Breakfast', [228, 14.8, 1.1, 310, 5.8, 16.2, 1.3, 18, 225, 375], 'plate', { plate: 180, piece: 35, small: 120, medium: 180, large: 240 }],
  ['masala-oats', 'Indian Masala Oats (Cooked)', ['savory oats'], 'Snacks & Breakfast', [84, 3.0, 1.1, 20, 13.4, 2.0, 2.4, 6, 112, 245], 'katori', { katori: 180, cup: 250, small: 140, medium: 180, large: 260, plate: 280 }, 1.02],

  // ==================== DAIRY, EGGS & NON-VEG (12) ====================
  ['plain-curd', 'Plain Curd / Homemade Dahi', ['dahi', 'yogurt', 'curd'], 'Dairy, Eggs & Non-Veg', [63, 3.5, 0.2, 149, 4.7, 3.3, 0, 1, 155, 46], 'katori', { katori: 150, cup: 240, small: 100, medium: 150, large: 220, tbsp: 15 }, 1.03],
  ['cucumber-raita', 'Cucumber / Veg Raita', ['kheera raita', 'dahi raita'], 'Dairy, Eggs & Non-Veg', [52, 2.7, 0.3, 112, 4.4, 2.5, 0.5, 4, 158, 195], 'katori', { katori: 140, cup: 225, small: 100, medium: 140, large: 200 }, 1.01],
  ['boondi-raita', 'Boondi Raita', ['curd boondi'], 'Dairy, Eggs & Non-Veg', [86, 3.8, 0.6, 118, 8.2, 4.2, 0.9, 1, 168, 255], 'katori', { katori: 145, cup: 230, small: 105, medium: 145, large: 205 }, 1.01],
  ['raw-paneer', 'Fresh Paneer (Malai/Homemade)', ['cottage cheese', 'paneer cubes'], 'Dairy, Eggs & Non-Veg', [265, 18.3, 0.4, 480, 3.4, 20.8, 0, 0, 125, 24], 'piece', { piece: 30, katori: 100, small: 50, medium: 100, large: 150 }],
  ['boiled-egg', 'Boiled Egg (Whole)', ['ubla anda', 'hard boiled egg'], 'Dairy, Eggs & Non-Veg', [155, 12.6, 1.2, 50, 1.1, 10.6, 0, 0, 126, 124], 'piece', { piece: 50, small: 44, medium: 50, large: 58 }],
  ['masala-omelette', 'Indian Masala Omelette', ['anda omelette', 'egg omelet'], 'Dairy, Eggs & Non-Veg', [168, 10.8, 1.3, 48, 3.2, 12.4, 0.6, 7, 152, 310], 'piece', { piece: 110, small: 75, medium: 110, large: 155, plate: 140 }],
  ['egg-bhurji', 'Egg Bhurji (Anda Bhurji)', ['scrambled eggs indian'], 'Dairy, Eggs & Non-Veg', [174, 11.2, 1.4, 52, 3.6, 12.8, 0.8, 9, 175, 325], 'katori', { katori: 130, cup: 200, small: 95, medium: 130, large: 185, plate: 210 }],
  ['tandoori-chicken', 'Tandoori Chicken (Bone-out Edible)', ['grilled chicken tikka'], 'Dairy, Eggs & Non-Veg', [168, 24.8, 1.2, 26, 2.8, 6.2, 0.4, 4, 295, 385], 'piece', { piece: 95, small: 75, medium: 95, large: 130, plate: 200 }],
  ['homestyle-chicken-curry', 'Homestyle Chicken Curry', ['murgh tari', 'chicken gravy'], 'Dairy, Eggs & Non-Veg', [162, 15.8, 1.3, 28, 5.2, 8.6, 1.1, 5, 255, 360], 'katori', { katori: 165, cup: 250, small: 125, medium: 165, large: 235, plate: 290 }, 1.04],
  ['butter-chicken', 'Butter Chicken (Murgh Makhani)', ['chicken makhani'], 'Dairy, Eggs & Non-Veg', [198, 14.2, 1.1, 44, 7.8, 12.4, 0.9, 5, 245, 420], 'katori', { katori: 165, cup: 250, small: 125, medium: 165, large: 235, plate: 290 }, 1.05],
  ['grilled-fish-tikka', 'Grilled Fish Tikka (Rohu/Basa)', ['machli tikka'], 'Dairy, Eggs & Non-Veg', [148, 21.4, 0.9, 42, 2.2, 5.8, 0.3, 4, 335, 340], 'piece', { piece: 60, small: 85, medium: 120, large: 170, plate: 180 }],
  ['fish-curry', 'Homestyle Fish Curry (Rohu/Pomfret)', ['machli curry'], 'Dairy, Eggs & Non-Veg', [142, 14.6, 1.1, 56, 4.8, 7.2, 0.8, 5, 285, 355], 'katori', { katori: 165, cup: 250, small: 125, medium: 165, large: 230, plate: 280 }, 1.04],

  // ==================== SWEETS & DESSERTS (8) ====================
  ['gulab-jamun', 'Gulab Jamun (in Syrup)', ['mithai'], 'Sweets & Desserts', [318, 4.2, 0.6, 72, 48.2, 12.2, 0.5, 0, 95, 65], 'piece', { piece: 48, small: 35, medium: 48, large: 65 }],
  ['rasgulla', 'Bengali Rasgulla (Chhena)', ['roshogolla'], 'Sweets & Desserts', [186, 4.0, 0.3, 86, 38.4, 1.8, 0, 0, 52, 28], 'piece', { piece: 50, small: 38, medium: 50, large: 68 }],
  ['rice-kheer', 'Rice Kheer (Payasam)', ['chawal kheer', 'payesh'], 'Sweets & Desserts', [142, 3.6, 0.4, 108, 22.8, 4.1, 0.4, 0, 145, 42], 'katori', { katori: 140, cup: 225, small: 100, medium: 140, large: 200 }, 1.05],
  ['gajar-halwa', 'Gajar ka Halwa (Carrot Halwa)', ['gajrela'], 'Sweets & Desserts', [236, 4.2, 0.8, 122, 30.8, 10.9, 2.2, 3, 245, 58], 'katori', { katori: 110, cup: 185, small: 80, medium: 110, large: 160, tbsp: 18 }, 0.95],
  ['besan-ladoo', 'Besan Ladoo', ['besan laddu'], 'Sweets & Desserts', [468, 9.4, 2.6, 36, 56.2, 23.2, 4.4, 0, 310, 32], 'piece', { piece: 38, small: 28, medium: 38, large: 52 }],
  ['jalebi', 'Crisp Jalebi (in Sugar Syrup)', ['imarti'], 'Sweets & Desserts', [365, 2.6, 0.7, 16, 61.5, 12.4, 0.6, 0, 48, 38], 'piece', { piece: 35, small: 25, medium: 35, large: 50, plate: 105 }],
  ['kaju-katli', 'Kaju Katli (Cashew Barfi)', ['kaju barfi'], 'Sweets & Desserts', [445, 10.2, 3.2, 28, 49.6, 23.4, 1.8, 0, 335, 18], 'piece', { piece: 18, small: 14, medium: 18, large: 25 }],
  ['moong-halwa', 'Moong Dal Halwa', ['lentil halwa'], 'Sweets & Desserts', [368, 7.6, 1.8, 52, 44.2, 18.2, 2.8, 0, 235, 45], 'katori', { katori: 100, small: 75, medium: 100, large: 150, tbsp: 18 }],

  // ==================== CHAI & DRINKS (9) ====================
  ['masala-chai', 'Masala Chai (Milk & 1 tsp Sugar)', ['indian tea', 'adrak chai', 'chai'], 'Chai & Drinks', [46, 1.5, 0.1, 52, 6.2, 1.6, 0, 0, 88, 22], 'cup', { cup: 150, glass: 180, small: 120, medium: 150, large: 220, ml: 1 }, 1.01],
  ['black-tea', 'Black Tea / Green Tea (Unsweetened)', ['kali chai', 'lemon tea'], 'Chai & Drinks', [2, 0.0, 0.0, 2, 0.4, 0.0, 0, 1, 32, 3], 'cup', { cup: 180, glass: 220, small: 140, medium: 180, large: 250, ml: 1 }, 1.0],
  ['filter-coffee', 'South Indian Filter Coffee (with Milk)', ['kaapi', 'milk coffee'], 'Chai & Drinks', [54, 1.9, 0.1, 68, 6.8, 2.1, 0, 0, 105, 28], 'cup', { cup: 150, glass: 180, small: 120, medium: 150, large: 220, ml: 1 }, 1.01],
  ['toned-milk', 'Toned Milk (Warm/Cold)', ['doodh', 'milk'], 'Chai & Drinks', [59, 3.1, 0.1, 120, 4.8, 3.0, 0, 1, 148, 44], 'glass', { glass: 250, cup: 240, katori: 150, small: 180, medium: 250, large: 320, ml: 1 }, 1.03],
  ['chaas-buttermilk', 'Spiced Chaas (Buttermilk)', ['mattha', 'taak', 'neer mor'], 'Chai & Drinks', [26, 1.4, 0.1, 56, 2.2, 1.2, 0.1, 1, 68, 165], 'glass', { glass: 250, cup: 240, small: 180, medium: 250, large: 330, ml: 1 }, 1.01],
  ['sweet-lassi', 'Punjabi Sweet Lassi', ['meethi lassi', 'curd smoothie'], 'Chai & Drinks', [98, 2.9, 0.2, 112, 14.6, 3.1, 0, 1, 132, 38], 'glass', { glass: 250, cup: 240, small: 180, medium: 250, large: 340, ml: 1 }, 1.05],
  ['nimbu-pani', 'Fresh Nimbu Pani (Light Sugar & Salt)', ['shikanji', 'lemonade'], 'Chai & Drinks', [28, 0.1, 0.1, 6, 7.2, 0.0, 0.1, 14, 34, 120], 'glass', { glass: 250, cup: 240, small: 180, medium: 250, large: 330, ml: 1 }, 1.01],
  ['coconut-water', 'Tender Coconut Water (Nariyal Pani)', ['nariyal paani'], 'Chai & Drinks', [19, 0.7, 0.3, 24, 3.7, 0.2, 1.1, 2, 250, 105], 'glass', { glass: 250, cup: 240, piece: 300, small: 200, medium: 250, large: 350, ml: 1 }, 1.0],
  ['sattu-drink', 'Chana Sattu Cooler (Spiced)', ['sattu sharbat', 'roasted gram drink'], 'Chai & Drinks', [68, 3.8, 1.1, 14, 10.6, 1.0, 2.4, 4, 132, 140], 'glass', { glass: 250, cup: 240, small: 180, medium: 250, large: 330, ml: 1 }, 1.02],

  // ==================== FRUITS & BASICS (10) ====================
  ['banana', 'Banana (Robusta / Elaichi)', ['kela'], 'Fruits & Basics', [89, 1.1, 0.3, 5, 22.8, 0.3, 2.6, 9, 358, 1], 'piece', { piece: 100, small: 65, medium: 100, large: 135 }],
  ['apple', 'Fresh Apple (with Skin)', ['seb'], 'Fruits & Basics', [52, 0.3, 0.1, 6, 13.8, 0.2, 2.4, 5, 107, 1], 'piece', { piece: 150, small: 120, medium: 150, large: 200 }],
  ['papaya', 'Ripe Papaya', ['papita'], 'Fruits & Basics', [43, 0.5, 0.3, 20, 10.8, 0.3, 1.7, 61, 182, 8], 'katori', { katori: 140, cup: 150, small: 100, medium: 150, large: 220, plate: 220 }],
  ['guava', 'Fresh Guava (Amrood)', ['amrood', 'peru'], 'Fruits & Basics', [68, 2.6, 0.3, 18, 14.3, 1.0, 5.4, 228, 417, 2], 'piece', { piece: 120, small: 90, medium: 120, large: 170 }],
  ['pomegranate', 'Pomegranate Arils (Anar)', ['anaar', 'pomegranate seeds'], 'Fruits & Basics', [83, 1.7, 0.3, 10, 18.7, 1.2, 4.0, 10, 236, 3], 'katori', { katori: 120, cup: 174, small: 85, medium: 120, large: 175 }],
  ['mango', 'Ripe Mango (Alphonso / Kesar)', ['aam'], 'Fruits & Basics', [60, 0.8, 0.2, 11, 15.0, 0.4, 1.6, 36, 168, 1], 'katori', { katori: 150, cup: 165, piece: 180, small: 130, medium: 180, large: 240 }],
  ['orange', 'Fresh Orange / Mosambi', ['santra', 'sweet lime'], 'Fruits & Basics', [47, 0.9, 0.1, 40, 11.8, 0.1, 2.4, 53, 181, 0], 'piece', { piece: 130, small: 100, medium: 130, large: 175 }],
  ['roasted-peanuts', 'Roasted Peanuts (Moongfali)', ['singdana', 'groundnuts'], 'Fruits & Basics', [585, 25.8, 2.3, 62, 16.1, 49.2, 8.5, 0, 658, 18], 'tbsp', { tbsp: 15, tsp: 5, katori: 45, small: 20, medium: 30, large: 50 }],
  ['almonds', 'Soaked / Raw Almonds (Badam)', ['badaam'], 'Fruits & Basics', [579, 21.2, 3.7, 269, 21.6, 49.9, 12.5, 0, 733, 1], 'piece', { piece: 1.2, tbsp: 10, small: 10, medium: 15, large: 28 }],
  ['desi-ghee', 'Homemade Desi Ghee', ['clarified butter', 'ghee'], 'Fruits & Basics', [900, 0.0, 0.0, 0, 0.0, 100.0, 0, 0, 0, 0], 'tsp', { tsp: 5, tbsp: 14, ml: 0.91 }, 0.91],
];

export const INDIAN_FOODS_DATABASE: FoodItem[] = COMPACT_INDIAN_FOODS.map(buildFood);

export const FOOD_CATEGORIES: FoodCategory[] = [
  'Roti & Breads',
  'Dal & Legumes',
  'Sabzi & Curries',
  'Rice & Biryani',
  'South Indian',
  'Snacks & Breakfast',
  'Dairy, Eggs & Non-Veg',
  'Sweets & Desserts',
  'Chai & Drinks',
  'Fruits & Basics',
  'Custom',
];

/**
 * Matches a Gemini-recognized dish name/alias against our offline Indian food database
 * so home-cooked staples like Dal, Roti, Palak Paneer, Idli, etc. get consistent ICMR-NIN data.
 */
export function findBestDatabaseMatch(name: string, alias?: string, allFoods: FoodItem[] = INDIAN_FOODS_DATABASE): FoodItem | null {
  const q1 = (name || '').toLowerCase().trim();
  const q2 = (alias || '').toLowerCase().trim();
  if (!q1 && !q2) return null;

  let best: FoodItem | null = null;
  let bestScore = 0;

  for (const food of allFoods) {
    const targetName = food.name.toLowerCase();
    const candidates = [targetName, ...food.aliases.map((a) => a.toLowerCase())];

    for (const c of candidates) {
      if (c === q1 || (q2 && c === q2)) {
        return food;
      }
      if (q1.length >= 4 && (c.includes(q1) || q1.includes(c))) {
        const ratio = Math.min(c.length, q1.length) / Math.max(c.length, q1.length);
        const score = 0.65 + ratio * 0.3;
        if (score > bestScore) {
          bestScore = score;
          best = food;
        }
      }
      if (q2 && q2.length >= 3 && (c.includes(q2) || q2.includes(c))) {
        const ratio = Math.min(c.length, q2.length) / Math.max(c.length, q2.length);
        const score = 0.6 + ratio * 0.28;
        if (score > bestScore) {
          bestScore = score;
          best = food;
        }
      }
    }
  }

  return bestScore >= 0.72 ? best : null;
}
