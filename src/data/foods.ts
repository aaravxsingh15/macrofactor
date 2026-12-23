import type { Food } from '../db/types';
// Typical values per 100 g edible portion, rounded from general nutrition references. Home-cooked
// dishes vary with the recipe, so treat those as estimates.
// name | kcal | protein | carbs | fat | fiber | serving:grams, ...
const RAW = `
Chicken breast, cooked|165|31|0|3.6|0|1 breast:170,1 piece:85
Chicken breast, raw|120|22.5|0|2.6|0|1 breast:200
Chicken thigh, cooked|209|26|0|10.9|0|1 thigh:100
Chicken drumstick, cooked|172|28|0|5.7|0|1 drumstick:55
Chicken mince, cooked|189|23|0|10.9|0|1 serving:100
Turkey breast, cooked|147|30|0|2.1|0|1 slice:30
Beef mince, 10% fat, cooked|217|26|0|11.8|0|1 serving:100
Beef steak, sirloin, cooked|206|29|0|9|0|1 steak:200
Mutton curry|150|13|4|9|0.8|1 bowl:200
Lamb, roasted|258|25.5|0|16.5|0|1 serving:100
Pork chop, cooked|231|26|0|13.5|0|1 chop:140
Bacon, cooked|541|37|1.4|42|0|1 slice:8
Ham, sliced|145|21|1.5|5.5|0|1 slice:28
Salmon, cooked|206|22|0|12.4|0|1 fillet:150
Tuna, canned in water|116|25.5|0|0.8|0|1 drained can:120
Prawns, cooked|99|24|0.2|0.3|0|1 serving:100
White fish (cod), cooked|105|23|0|0.9|0|1 fillet:150
Rohu fish, cooked|120|21|0|3.5|0|1 piece:80
Fish curry|120|13|4|6|0.7|1 bowl:200
Egg, whole, boiled|155|12.6|1.1|10.6|0|1 large egg:50
Egg white|52|10.9|0.7|0.2|0|1 large white:33
Omelette, plain|154|10.6|0.6|11.7|0|2-egg omelette:120
Scrambled eggs|149|10|1.6|11|0|2 eggs:120
Milk, whole|61|3.2|4.8|3.3|0|1 cup:244,1 glass:200
Milk, toned|58|3.1|4.7|3|0|1 cup:244,1 glass:200
Milk, skimmed|34|3.4|5|0.1|0|1 cup:244,1 glass:200
Soy milk, unsweetened|33|2.9|1.7|1.6|0.4|1 cup:240
Almond milk, unsweetened|15|0.6|0.3|1.2|0.2|1 cup:240
Oat milk|47|1|6.7|1.5|0.8|1 cup:240
Greek yogurt, plain, nonfat|59|10.2|3.6|0.4|0|1 tub:170
Greek yogurt, plain, whole|97|9|4|5|0|1 tub:170
Curd (dahi), whole milk|61|3.5|4.7|3.3|0|1 bowl:150,1 tbsp:15
Buttermilk (chaas)|20|1|2|0.8|0|1 glass:200
Lassi, sweet|75|2.5|11|2.3|0|1 glass:250
Paneer|296|19|4|23|0|1 cube:15,1 serving:100
Paneer, low fat|190|25|5|7.5|0|1 serving:100
Cottage cheese, low fat|82|11|4.3|2.3|0|1 cup:226
Cheddar cheese|403|23|3.1|33|0|1 slice:28
Mozzarella|280|28|3.1|17|0|1 serving:28
Cheese slice, processed|300|17|7|23|0|1 slice:20
Cream cheese|342|6|4.1|34|0|1 tbsp:15
Butter|717|0.9|0.1|81|0|1 tsp:5,1 tbsp:14
Ghee|895|0|0|99.5|0|1 tsp:5,1 tbsp:14
Whey protein powder|400|78|8|6|0|1 scoop:30
Whey isolate powder|370|88|2|1|0|1 scoop:30
Plant protein powder|385|75|8|5.5|4|1 scoop:30
Tofu, firm|144|17.3|2.8|8.7|2.3|1 serving:100
Soya chunks, dry|345|52|33|0.5|13|1 cup:50
Tempeh|192|20.3|7.6|10.8|5|1 serving:100
Peanut butter|588|25|20|50|6|1 tbsp:16
Almond butter|614|21|18.8|55.5|10.3|1 tbsp:16
Almonds|579|21.2|21.6|49.9|12.5|1 almond:1.2,1 handful:28
Peanuts, roasted|585|23.7|21.5|49.7|8|1 handful:28
Cashews|553|18.2|30.2|43.9|3.3|1 cashew:1.6,1 handful:28
Walnuts|654|15.2|13.7|65.2|6.7|1 half:4,1 handful:28
Pistachios|560|20.2|27.2|45.3|10.6|1 handful:28
Mixed nuts|607|20|21|54|7|1 handful:28
Chia seeds|486|16.5|42.1|30.7|34.4|1 tbsp:12
Flax seeds|534|18.3|28.9|42.2|27.3|1 tbsp:10
Pumpkin seeds|559|30.2|10.7|49|6|1 tbsp:9
Makhana (fox nuts), roasted|350|9.7|77|0.5|14.5|1 cup:15
Roasted chana|370|22|58|6|17|1 handful:30
White rice, cooked|130|2.7|28.2|0.3|0.4|1 cup:158,1 bowl:150
White rice, dry|365|7.1|80|0.7|1.3|1 cup:185
Brown rice, cooked|123|2.7|25.6|1|1.6|1 cup:195
Basmati rice, cooked|121|3.5|25.2|0.4|0.4|1 cup:163
Jeera rice|155|3|27|3.8|0.6|1 bowl:150
Vegetable pulao|140|3|23|4|1.4|1 bowl:200
Chicken biryani|160|9|18|5.8|0.8|1 plate:300
Vegetable biryani|140|3.2|21|4.8|1.7|1 plate:300
Curd rice|105|3|16|3|0.4|1 bowl:200
Lemon rice|160|3|26|5|1|1 bowl:150
Quinoa, cooked|120|4.4|21.3|1.9|2.8|1 cup:185
Couscous, cooked|112|3.8|23.2|0.2|1.4|1 cup:157
Pasta, cooked|158|5.8|30.9|0.9|1.8|1 cup:140
Pasta, dry|371|13|74.7|1.5|3.2|1 serving:80
Noodles, cooked|138|4.5|25.2|2.1|1.2|1 cup:160
Instant noodles, dry|450|9|61|18.5|3|1 pack:70
Oats, dry|379|13.2|67.7|6.5|10.1|1/2 cup:40
Oatmeal, cooked in water|71|2.5|12|1.5|1.7|1 cup:234
Muesli|370|10|66|7|8|1 bowl:50
Granola|471|10|64|20|7|1 bowl:50
Cornflakes|357|7.5|84|0.4|3.3|1 cup:28
White bread|266|8.9|49|3.3|2.7|1 slice:28
Whole wheat bread|252|12.4|43|3.5|6|1 slice:32
Bagel|264|10.6|52|1.3|2.3|1 bagel:100
Burger bun|279|9.8|50|4|2|1 bun:50
Tortilla, wheat|312|8.2|50|8.1|3.5|1 tortilla:50
Roti / chapati, no ghee|264|9.2|50|3|8.5|1 roti:40
Phulka|250|9|50|1.2|8|1 phulka:30
Paratha, plain|326|6.4|45|13.2|5|1 paratha:80
Aloo paratha|240|5.2|35|9|3.8|1 paratha:120
Paneer paratha|270|10|32|11.5|3.8|1 paratha:120
Naan|290|9.6|50|5.7|2.2|1 naan:90
Butter naan|325|9|48|11|2|1 naan:95
Poori|340|7|42|16|4|1 poori:25
Bhatura|330|8|45|13|2|1 bhatura:80
Idli|135|4.2|28|0.4|1.2|1 idli:40
Dosa, plain|170|4|29|4|1.3|1 dosa:90
Masala dosa|175|3.9|26|6.3|1.9|1 dosa:160
Uttapam|180|5|28|5.3|1.8|1 uttapam:130
Medu vada|290|10|28|15.5|5|1 vada:50
Upma|125|3.2|18|4.6|1.5|1 bowl:200
Poha|150|3|25|4.5|1.3|1 plate:200
Sabudana khichdi|190|2.5|30|7|1|1 plate:200
Moong dal khichdi|105|4|17|2.3|1.7|1 bowl:250
Dhokla|160|6.5|24|4.2|2.4|1 piece:40
Besan chilla|185|9|20|7.5|4|1 chilla:80
Moong dal chilla|165|9.5|19|5.5|3.5|1 chilla:80
Dal tadka|105|5.8|13|3.4|3.3|1 bowl:200
Dal makhani|140|5.5|13|7.5|3.8|1 bowl:200
Moong dal, cooked|80|5.6|12.5|0.8|3|1 bowl:200
Toor dal, cooked|95|6|15|1.2|3.6|1 bowl:200
Sambar|60|2.7|8.5|1.8|2.4|1 bowl:200
Rasam|25|1|4|0.7|0.6|1 bowl:200
Rajma curry|115|5.8|15|3.5|4.8|1 bowl:200
Chole (chickpea curry)|135|6|17|5|5|1 bowl:200
Kadhi pakora|95|3.3|8.5|5.3|1.1|1 bowl:200
Paneer butter masala|215|8|7.5|17|1.2|1 bowl:200
Palak paneer|155|8|5.5|11.5|2|1 bowl:200
Matar paneer|150|7|9|9.8|2.4|1 bowl:200
Paneer bhurji|210|13|5|15.5|1|1 bowl:150
Butter chicken|165|12|6|10.5|0.8|1 bowl:200
Chicken tikka masala|145|13|6|7.8|1|1 bowl:200
Chicken curry, home style|130|13|4|7|0.8|1 bowl:200
Tandoori chicken|160|24|3|5.6|0.4|1 leg piece:120
Chicken tikka|155|24|3.5|5|0.5|1 piece:30
Egg curry|130|8|4.5|9|0.8|1 bowl:200
Egg bhurji|175|11.5|3.5|12.8|0.6|1 serving:120
Aloo gobi|95|2.2|11|5|2.4|1 bowl:150
Bhindi masala|100|2.2|9|6.5|3.5|1 bowl:150
Baingan bharta|85|1.8|9|5|3.2|1 bowl:150
Mixed vegetable curry|95|2.4|10|5.2|2.7|1 bowl:150
Pav bhaji|150|4|21|5.7|2.6|1 plate:300
Vada pav|285|7|38|11.8|3|1 vada pav:140
Samosa|300|5|32|17|3|1 samosa:80
Pakora|290|7.5|26|17.5|4|1 piece:20
Kachori|385|7|42|21|4|1 kachori:60
Pani puri|180|3.5|28|6|2.5|1 piece:20
Bhel puri|190|5|32|5|3|1 plate:150
Momos, vegetable, steamed|160|4.7|25|4.5|1.7|1 momo:25
Momos, chicken, steamed|185|10|22|6.2|1|1 momo:25
Raita|60|2.6|5|3.3|0.4|1 bowl:100
Coconut chutney|205|3.2|9|18|4.5|1 tbsp:15
Pickle (achar)|180|1.5|10|15|3|1 tsp:10
Papad, roasted|330|24|55|2|14|1 papad:10
Potato, boiled|87|1.9|20.1|0.1|1.8|1 medium:150
Potato, baked|93|2.5|21.2|0.1|2.2|1 medium:173
Sweet potato, cooked|90|2|20.7|0.2|3.3|1 medium:114
French fries|312|3.4|41.4|14.7|3.8|1 medium serving:117
Mashed potato|113|1.9|16.9|4.2|1.5|1 cup:210
Broccoli, cooked|35|2.4|7.2|0.4|3.3|1 cup:156
Spinach, raw|23|2.9|3.6|0.4|2.2|1 cup:30
Carrot|41|0.9|9.6|0.2|2.8|1 medium:61
Tomato|18|0.9|3.9|0.2|1.2|1 medium:123
Cucumber|15|0.7|3.6|0.1|0.5|1/2 cucumber:150
Onion|40|1.1|9.3|0.1|1.7|1 medium:110
Capsicum / bell pepper|26|1|6|0.3|2.1|1 medium:119
Cauliflower|25|1.9|5|0.3|2|1 cup:107
Cabbage|25|1.3|5.8|0.1|2.5|1 cup:89
Green beans, cooked|35|1.9|7.9|0.3|3.2|1 cup:125
Green peas, cooked|84|5.4|15.6|0.2|5.5|1 cup:160
Mushrooms|22|3.1|3.3|0.3|1|1 cup:70
Lettuce|15|1.4|2.9|0.2|1.3|1 cup:36
Sweet corn, cooked|96|3.4|21|1.5|2.4|1 cob:100
Mixed salad, no dressing|20|1.2|4|0.2|1.6|1 bowl:150
Chickpeas, cooked|164|8.9|27.4|2.6|7.6|1 cup:164
Kidney beans, cooked|127|8.7|22.8|0.5|6.4|1 cup:177
Black beans, cooked|132|8.9|23.7|0.5|8.7|1 cup:172
Lentils, cooked|116|9|20.1|0.4|7.9|1 cup:198
Sprouted moong|30|3|5.9|0.2|1.8|1 cup:104
Edamame|121|11.9|8.9|5.2|5.2|1 cup:155
Hummus|166|7.9|14.3|9.6|6|1 tbsp:15
Avocado|160|2|8.5|14.7|6.7|1/2 avocado:100
Banana|89|1.1|22.8|0.3|2.6|1 medium:118
Apple|52|0.3|13.8|0.2|2.4|1 medium:182
Orange|47|0.9|11.8|0.1|2.4|1 medium:131
Mango|60|0.8|15|0.4|1.6|1 mango:200,1 cup:165
Grapes|69|0.7|18.1|0.2|0.9|1 cup:151
Strawberries|32|0.7|7.7|0.3|2|1 cup:152
Blueberries|57|0.7|14.5|0.3|2.4|1 cup:148
Watermelon|30|0.6|7.6|0.2|0.4|1 cup:152
Papaya|43|0.5|10.8|0.3|1.7|1 cup:145
Pineapple|50|0.5|13.1|0.1|1.4|1 cup:165
Pomegranate|83|1.7|18.7|1.2|4|1/2 cup:87
Guava|68|2.6|14.3|1|5.4|1 guava:100
Pear|57|0.4|15.2|0.1|3.1|1 medium:178
Kiwi|61|1.1|14.7|0.5|3|1 kiwi:69
Dates|282|2.5|75|0.4|8|1 date:8
Raisins|299|3.1|79|0.5|3.7|1 tbsp:9
Olive oil|884|0|0|100|0|1 tsp:4.5,1 tbsp:13.5
Vegetable oil|884|0|0|100|0|1 tsp:4.5,1 tbsp:13.6
Mustard oil|884|0|0|100|0|1 tsp:4.5,1 tbsp:13.6
Coconut oil|892|0|0|99.1|0|1 tsp:4.5,1 tbsp:13.6
Mayonnaise|680|1|0.6|75|0|1 tbsp:14
Tomato ketchup|101|1|27.4|0.1|0.3|1 tbsp:17
Soy sauce|53|8.1|4.9|0.6|0.8|1 tbsp:16
Honey|304|0.3|82.4|0|0.2|1 tbsp:21
Sugar|387|0|100|0|0|1 tsp:4
Jaggery|383|0.4|98|0.1|0|1 piece:10
Jam|278|0.4|68.9|0.1|1.1|1 tbsp:20
Dark chocolate, 70%|598|7.8|45.9|42.6|10.9|1 square:10
Milk chocolate|535|7.7|59.4|29.7|3.4|1 bar:40
Ice cream, vanilla|207|3.5|23.6|11|0.7|1 scoop:66
Gulab jamun|320|6|50|11|0.5|1 piece:50
Rasgulla|186|4|40|1.4|0|1 piece:50
Jalebi|380|3.5|62|13.5|0.7|1 piece:30
Kheer|130|3.7|20|4|0.2|1 bowl:150
Besan ladoo|480|9|52|26.5|4.5|1 ladoo:40
Biscuit, digestive|480|7|66|21|3.5|1 biscuit:15
Biscuit, glucose|450|7|76|13|2|1 biscuit:6
Cookie, chocolate chip|488|5.1|64|24|2.4|1 cookie:16
Cake, chocolate, iced|389|3.5|50.7|20.1|2.4|1 slice:80
Potato chips|536|7|53|34.6|4.8|1 small bag:28
Namkeen, mixture|530|13|46|33|6|1 handful:30
Popcorn, air-popped|387|12.9|77.8|4.5|14.5|1 cup:8
Protein bar|360|33|38|11|8|1 bar:60
Pizza, cheese|266|11.4|33.3|9.8|2.3|1 slice:107
Pizza, chicken|260|13|30|9.8|2|1 slice:115
Burger, chicken|250|13|25|11|1.5|1 burger:190
Burger, beef, single|254|13|28|10|1.5|1 burger:115
Burger, veg|235|6|32|9.5|3|1 burger:160
Chicken nuggets|296|15|15|19.5|1|1 nugget:16
Fried chicken|260|22|9|15|0.4|1 piece:120
Sandwich, vegetable grilled|210|7|30|7|3|1 sandwich:150
Sandwich, chicken|230|14|24|9|1.8|1 sandwich:170
Chicken shawarma roll|210|12|20|9.2|1.5|1 roll:220
Paneer roll|250|10|27|11.5|2.2|1 roll:200
Fried rice, vegetable|165|3.6|26|5.2|1.3|1 plate:250
Fried rice, chicken|170|7.5|22|5.8|1|1 plate:250
Hakka noodles|165|4|24|5.8|1.7|1 plate:250
Sushi roll|145|5.5|25|2.5|1|1 piece:30
Coffee, black|1|0.1|0|0|0|1 cup:240
Coffee with milk, no sugar|25|1.4|2.1|1.3|0|1 cup:200
Cappuccino|38|2.1|3.3|1.9|0|1 cup:240
Latte|48|2.8|4.2|2.3|0|1 medium:350
Cold coffee, sweetened|85|2.5|12.5|2.8|0|1 glass:300
Tea, black|1|0|0.3|0|0|1 cup:240
Chai with milk and sugar|45|1.2|7|1.3|0|1 cup:150
Green tea|1|0|0|0|0|1 cup:240
Cola|42|0|10.6|0|0|1 can:330
Diet cola|0|0|0|0|0|1 can:330
Orange juice|45|0.7|10.4|0.2|0.2|1 glass:248
Coconut water|19|0.7|3.7|0.2|1.1|1 glass:240
Sugarcane juice|60|0.2|15|0.1|0|1 glass:250
Energy drink|45|0.5|11|0|0|1 can:250
Sports drink|26|0|6.4|0|0|1 bottle:500
Beer|43|0.5|3.6|0|0|1 bottle:330,1 pint:568
Wine, red|85|0.1|2.6|0|0|1 glass:150
Whisky / spirits, 40%|231|0|0|0|0|1 shot:30,1 large:60
`;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const LIBRARY: Food[] = RAW.trim().split('\n').map((l) => {
  const [name, kcal, protein, carbs, fat, fiber, sv] = l.split('|');
  return {
    id: `lib:${slug(name)}`, name, source: 'library' as const,
    per100: { kcal: +kcal, protein: +protein, carbs: +carbs, fat: +fat, fiber: +fiber },
    servings: sv.split(',').map((x) => { const i = x.lastIndexOf(':'); return { label: x.slice(0, i), grams: +x.slice(i + 1) }; }),
  };
});
export const LIB_BY_ID = new Map(LIBRARY.map((f) => [f.id, f]));
