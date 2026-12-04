/* Pip · Hot Seat word banks.
   One word per line: Word | tier | picture | tags
   tier: 1 easy (young children can describe it), 2 medium, 3 hard.
   picture: an emoji, drawn with Twemoji graphics (CC-BY 4.0) when they load; leave blank when no emoji really shows the word.
   tags: "drink" = alcoholic drink (left out in Family mode).
   The Christmas bank includes every word from Sam's 2025 Christmas quiz. */
(function () {
  "use strict";
  const CHRISTMAS = `
Santa|1|🎅
Snowman|1|⛄
Reindeer|1|🦌
Christmas Tree|1|🎄
Presents|1|🎁
Stocking|1|🧦
Candy Cane|1
Elf|1|🧝
Snow|1|🌨️
Snowball|1
Snowflake|1|❄️
Star|1|⭐
Angel|1|👼
Bell|1|🔔
Sledging|1|🛷
Mince Pies|1|🥧
Roast Turkey|1|🦃
Christmas Pudding|1
Carrot|1|🥕
Gingerbread Man|1
Penguin|1|🐧
Polar Bear|1|🐻‍❄️
Robin|1|🐦
Holly|1
Mistletoe|1
Baubles|1
Tinsel|1
Christmas Lights|1|💡
Chimney|1
Fireplace|1|🔥
Mittens|1|🧤
Scarf|1|🧣
Bobble Hat|1
Santa Hat|1
Christmas Jumper|1
Igloo|1
Ice Skating|1|⛸️
Hot Chocolate|1|☕
Chocolate|1|🍫
Christmas Cookies|1|🍪
Wrapping Paper|1
Ribbon|1|🎀
Christmas Cracker|1
Paper Crown|1|👑
Roast Potatoes|1|🥔
Gravy|1
Pigs in Blankets|1
Christmas Dinner|1|🍽️
Christmas Day|1
Fireworks|1|🎆
Advent Calendar|1|📅
Wreath|1
Candle|1|🕯️
Christmas Cards|1|💌
Letter to Santa|1|✉️
North Pole|1
Santa Sack|1
Toys|1|🧸
Teddy Bear|1|🧸
Rocking Horse|1
Train Set|1|🚂
Board Game|1|🎲
Jigsaw|1|🧩
New Bike|1|🚲
Rudolph|1|🦌
Donkey|1|🫏
Sheep|1|🐑
Baby Jesus|1|👶
Manger|1
Camel|1|🐪
Church|1|⛪
Snow Globe|1
Ice|1|🧊
Icicles|1
Winter|1
Pyjamas|1
Slippers|1
Grotto|1
Naughty List|1
Chocolate Coins|1|🪙
Satsuma|1|🍊
Cheese|1|🧀
Trifle|1
Christmas Cake|1|🍰
Pantomime|1|🎭
Shopping|1|🛍️
Gift Tags|1|🏷️
Scissors|1|✂️
Fairy|1|🧚
Pine Cone|1
Hedgehog|1|🦔
Squirrel|1|🐿️
Owl|1|🦉
Fox|1|🦊
Moon|1|🌙
Drum|1|🥁
Video Game|1|🎮
Family|1|👪
Grandma|1|👵
Grandad|1|👴
Baby|1|👶
Puppy|1|🐶
Kitten|1|🐱
Wellies|1
Gloves|1|🧤
Coat|1|🧥
Ear Muffs|1
Marshmallows|1
Christmas Party|1|🎉
Balloon|1|🎈
Dancing|1|💃
Karaoke|1|🎤
Midnight|1|🕛
Ho Ho Ho!|1
Merry Christmas|1
Snowball Fight|1
Snow Day|1
Sleigh|1|🛷
Bow|1|🎀
Sellotape|1
Gift Bag|1|🛍️
Crown|1|👑
Gold|1|🪙
Sprouts|1
Party Hat|1|🥳
Christmas Eve|1
Doll|1
Teacher|1|🧑‍🏫
Present Under the Tree|1|🎁
Christmas Morning|1
Thank You Letter|1
Choir|1
Bah Humbug!|2
Gonk|2
Stuffing|2
Partridge in a Pear Tree|2|🍐
Sleigh Bells|2|🔔
Antlers|2
Snow Angel|2
Santa Suit|2
Eggnog|2|🥛|drink
The Nutcracker|2
Yule Log|2
Christmas Hat|2
Jack Frost|2
Ebenezer Scrooge|2
Naughty and Nice List|2|📜
Saint Nicholas|2
Santa Stop Here Sign|2
Holly Wreath|2
The Grinch|2
White Christmas|2
Midnight Mass|2
Virgin Mary|2
Christmas Carols|2|🎶
Toy Shop|2
Chestnuts|2|🌰
Angel Gabriel|2
Coca-Cola Advert|2
King's Speech|2
Bethlehem|2
Chocolate Box|2
Christmas Candles|2|🕯️
A Christmas Carol|2
Cinnamon|2
Celebration|2|🎊
Noel|2
Tree Topper|2
The Nativity|2
Tradition|2
Santa's Grotto|2
Twelve Days of Christmas|2
Three Wise Men|2
Mulled Wine|2|🍷|drink
Manger Scene|2
Cliff Richard|2
New Year|2|🎆
Bucks Fizz|2|🥂|drink
Beer|2|🍺|drink
Band Aid|2
Buffet|2
January Sales|2
Children|2|🧒
Tiny Tim|2
TV Specials|2|📺
Matchmakers|2
Little Drummer Boy|2|🥁
Five Gold Rings|2|💍
Christmas Number One|2|🎵
Mother Nature|2
The Nightmare Before Christmas|2
Garden Centre|2|🪴
Frosty the Snowman|2|⛄
Christmas Market|2
Cranberry Sauce|2
Bread Sauce|2
Parsnips|2
Brussels Sprouts|2
Custard|2|🍮
Marzipan|2
Roast Chestnuts|2|🌰
Clementine|2|🍊
Tin of Chocolates|2
Chocolate Orange|2|🍫
Leftovers|2
Turkey Sandwich|2|🥪
Boxing Day|2
Boxing Day Walk|2|🥾
Bubble and Squeak|2
Charades|2
Christmas Quiz|2|❓
Secret Santa|2|🎅
Stocking Filler|2
Christingle|2|🍊
Carol Service|2
Nativity Play|2
Elf on the Shelf|2
Reindeer Food|2
Magic Key|2|🗝️
Sleigh Ride|2
Black Ice|2
Blizzard|2|🌨️
Frostbite|2
Snowdrift|2
Frosty Morning|2
Ice Rink|2|⛸️
Skiing|2|⛷️
Snowboarding|2|🏂
Toboggan|2|🛷
Hibernation|2
Log Fire|2|🪵
Mantelpiece|2
Christmas Eve Box|2
Unwrapping|2
Batteries Not Included|2|🔋
Self-Assembly|2|🪛
Gift Receipt|2|🧾
Gift Card|2|💳
Christmas Shopping|2|🛍️
Last Posting Date|2|📮
Christmas Stamp|2
Delivery Van|2|🚚
Fake Tree|2
Real Tree|2|🌲
Pine Needles|2|🌲
Fairy Lights|2
Tangled Lights|2
Lights Switch-On|2
Brass Band|2|🎺
Carol Concert|2
Handbells|2|🔔
Church Bells|2|🔔
Halo|2|😇
Shepherds|2
Frankincense|2
Innkeeper|2
No Room at the Inn|2
Joseph|2
Lamb|2|🐑
Ox|2|🐂
Hay Bale|2
Swaddling Clothes|2
Shooting Star|2|🌠
Comet|2|☄️
The Snowman|2|⛄
Home Alone|2
The Polar Express|2|🚂
Frozen|2
Arthur Christmas|2
Last Christmas|2
Jingle Bells|2|🔔
Silent Night|2
Away in a Manger|2
Deck the Halls|2
Walking in the Air|2
Let It Snow|2|❄️
Winter Wonderland|2
Little Donkey|2|🫏
The Holly and the Ivy|2
Driving Home for Christmas|2|🚗
Rockin' Around the Christmas Tree|2|🎄
Santa Claus Is Coming to Town|2
Feliz Navidad|2
Merry Xmas Everybody|2
Fairytale of New York|2
Ice Sculpture|2
Snowplough|2
Gritter Lorry|2
Hot Water Bottle|2
Hand Warmers|2
Thermos Flask|2
Northern Lights|2
Lapland|2
Husky Sled|2|🐕
Snowmobile|2
Yeti|2
Mince Pie and Sherry|2||drink
Wrapping Station|2
Christmas Jumper Day|2
Nut Roast|2|🥜
Pavlova|2
Pickled Onions|2|🧅
Cheese Board|2|🧀
Prawn Cocktail|2|🦐
Smoked Salmon|2
Gingerbread House|2|🏠
Stollen|2
Panettone|2
Christmas Pudding on Fire|2|🔥
Christmas Advert|2|📺
Christmas Tree Farm|2|🌲
Sat on Santa's Knee|2
Re-gifting|2
Wishlist|2|📝
Cracker Joke|2
Cracker Hat|2|👑
Selection Box|2|🍫
Chocolate Log|2
Brandy Butter|3
Figgy Pudding|3
Sixpence in the Pudding|3|🪙
Stir-up Sunday|3
Myrrh|3
Epiphany|3
Twelfth Night|3
Wassail|3
Yuletide|3
Advent|3
Winter Solstice|3
Census|3
King Herod|3
Poinsettia|3
Ivy|3
Nutmeg|3
Cloves|3
Mulled Cider|3||drink
Hogmanay|3
Auld Lang Syne|3
First Footing|3
Krampus|3
Sinterklaas|3
Saint Lucia|3
Crib Service|3
Nine Lessons and Carols|3
Good King Wenceslas|3
Feast of Stephen|3
Turtle Doves|3|🕊️
French Hens|3|🐔
Calling Birds|3|🐦
Geese a-Laying|3|🪿
Swans a-Swimming|3|🦢
Maids a-Milking|3|🐄
Ladies Dancing|3|💃
Lords a-Leaping|3
Pipers Piping|3
Drummers Drumming|3|🥁
Charles Dickens|3
Bob Cratchit|3
Jacob Marley|3|👻
Ghost of Christmas Past|3|👻
Ghost of Christmas Yet to Come|3|👻
Sugar Plum Fairy|3
Mouse King|3|🐭
Tchaikovsky|3
Hallelujah Chorus|3
Prince Albert|3
Advent Wreath|3
Advent Candle|3|🕯️
Hoar Frost|3
Sleet|3
Avalanche|3
Arctic Circle|3
Tundra|3
Abominable Snowman|3
Thermal Underwear|3
Balaclava|3
Goose|3|🪿
Suet|3
Mincemeat|3
Sherry|3||drink
Port|3||drink
Stilton|3|🧀
Chutney|3|🫙
Lebkuchen|3
Advocaat|3||drink
After Dinner Mints|3
Bing Crosby|3
Mariah Carey|3
Michael Bublé|3
Slade|3
Wham!|3
Miracle on 34th Street|3
It's a Wonderful Life|3
The Muppet Christmas Carol|3
Hark the Herald Angels Sing|3
O Little Town of Bethlehem|3
O Come All Ye Faithful|3
Ding Dong Merrily on High|3
Wonderful Christmastime|3
Stay Another Day|3
Do They Know It's Christmas?|3
Mistletoe and Wine|3
Santa's Workshop|1
Snowboots|1|🥾
Chocolate Advent Calendar|1|📅
Fake Snow|2
Snow Spray|2
Christmas Countdown|2|⏳
Sledge Run|2|🛷
Wise Man|2
Star of Bethlehem|3|🌟
Holly Berries|2
Pine Tree Smell|2|🌲
Christmas Crackers|2
Christmas Hamper|3|🧺
Christmas Card List|2|📝
Hotel Bethlehem|3
Office Christmas Party|2|🎉
Christmas Lunch|2|🍽️
Mistletoe Kiss|2|💋
Christmas Lights Tour|2
Glitter|2|✨
Paper Chains|2
Window Advent Calendar|3
Christmas Tree Skirt|3
Christmas Tree Stand|3
Hanging Baubles|2
Paper Snowflakes|2|❄️
Christmas Elves|1|🧝
Rudolph's Red Nose|1|🔴
Mrs Claus|2
Santa's Beard|1
Santa's Belly|1
Chimney Sweep|3
Carol Singers|2|🎶
Shepherd's Crook|3
Christmas Morning Stocking|2|🧦
Midnight Feast|2
Christmas Telly|2|📺
Christmas Film|2|🎬
Queue at the Tills|2
Christmas Jumper Competition|3
Snowman's Carrot Nose|1|🥕
Snowman's Scarf|1|🧣
Coal|1
Celebration Cake|2|🎂
`;

  const GENERAL = `
Dog|1|🐕
Cat|1|🐈
Elephant|1|🐘
Giraffe|1|🦒
Lion|1|🦁
Monkey|1|🐒
Rabbit|1|🐇
Horse|1|🐎
Cow|1|🐄
Pig|1|🐖
Duck|1|🦆
Frog|1|🐸
Fish|1|🐟
Shark|1|🦈
Whale|1|🐋
Dolphin|1|🐬
Octopus|1|🐙
Snake|1|🐍
Spider|1|🕷️
Bee|1|🐝
Butterfly|1|🦋
Tiger|1|🐅
Zebra|1|🦓
Kangaroo|1|🦘
Panda|1|🐼
Crocodile|1|🐊
Parrot|1|🦜
Chicken|1|🐔
Mouse|1|🐁
Tortoise|1|🐢
Snail|1|🐌
Ladybird|1|🐞
Pizza|1|🍕
Banana|1|🍌
Apple|1|🍎
Ice Cream|1|🍦
Sandwich|1|🥪
Egg|1|🥚
Toast|1|🍞
Chips|1|🍟
Burger|1|🍔
Sausage|1|🌭
Spaghetti|1|🍝
Cake|1|🍰
Biscuit|1|🍪
Popcorn|1|🍿
Strawberry|1|🍓
Orange|1|🍊
Grapes|1|🍇
Bread|1|🍞
Milk|1|🥛
Cereal|1|🥣
Sweets|1|🍬
Lemon|1|🍋
Watermelon|1|🍉
Pineapple|1|🍍
Doughnut|1|🍩
Pancake|1|🥞
Hot Dog|1|🌭
Chair|1|🪑
Bed|1|🛏️
Door|1|🚪
Window|1|🪟
Clock|1|🕰️
Mobile Phone|1|📱
Television|1|📺
Car|1|🚗
Bus|1|🚌
Train|1|🚆
Aeroplane|1|✈️
Boat|1|⛵
Bicycle|1|🚲
Ball|1|⚽
Book|1|📖
Pencil|1|✏️
Umbrella|1|☂️
Shoe|1|👟
Sock|1|🧦
Hat|1|🎩
Glasses|1|👓
Key|1|🔑
Spoon|1|🥄
Fork|1|🍴
Cup|1|☕
Toothbrush|1|🪥
Bath|1|🛁
Pillow|1
Lamp|1|💡
Camera|1|📷
Kite|1|🪁
Football|1|⚽
Guitar|1|🎸
Piano|1|🎹
Rainbow|1|🌈
Sun|1|☀️
Cloud|1|☁️
Rain|1|🌧️
Tree|1|🌳
Flower|1|🌸
Beach|1|🏖️
Sea|1|🌊
Mountain|1|⛰️
River|1
School|1|🏫
Doctor|1|🧑‍⚕️
Police Officer|1|👮
Firefighter|1|🧑‍🚒
Farmer|1|🧑‍🌾
Hospital|1|🏥
Park|1|🏞️
Swing|1
Slide|1
Swimming|1|🏊
Running|1|🏃
Sleeping|1|😴
Singing|1|🎤
Birthday|1|🎂
Robot|1|🤖
Dinosaur|1|🦖
Pirate|1|🏴‍☠️
Princess|1|👸
Castle|1|🏰
Dragon|1|🐉
Ghost|1|👻
Monster|1|👾
Rocket|1|🚀
Alien|1|👽
Superhero|1|🦸
Wizard|1|🧙
Mermaid|1|🧜
Unicorn|1|🦄
Tooth|1|🦷
Ear|1|👂
Nose|1|👃
Eye|1|👁️
Hand|1|✋
Foot|1|🦶
Brain|1|🧠
Heart|1|❤️
Teeth|1|🦷
Smile|1|😀
Crying|1|😢
Laughing|1|😂
Kiss|1|💋
Hug|1|🤗
Volcano|2|🌋
Desert|2|🏜️
Jungle|2
Island|2|🏝️
Lighthouse|2
Waterfall|2
Skyscraper|2|🏙️
Bridge|2|🌉
Tunnel|2
Airport|2|🛫
Library|2|📚
Museum|2|🏛️
Zoo|2
Supermarket|2|🛒
Cinema|2|🎬
Theatre|2|🎭
Stadium|2|🏟️
Restaurant|2|🍽️
Dentist|2|🦷
Hairdresser|2|💇
Pilot|2|🧑‍✈️
Astronaut|2|🧑‍🚀
Chef|2|🧑‍🍳
Builder|2|👷
Plumber|2|🔧
Vet|2
Footballer|2|⚽
Referee|2
Magician|2|🎩
Clown|2|🤡
Detective|2|🕵️
Scientist|2|🧑‍🔬
Judge|2|🧑‍⚖️
Nurse|2
Paramedic|2|🚑
Postman|2|📮
Photographer|2|📷
Gardener|2|🌱
Microwave|2
Fridge|2
Washing Machine|2
Vacuum Cleaner|2
Kettle|2
Toaster|2
Laptop|2|💻
Headphones|2|🎧
Remote Control|2
Phone Charger|2|🔌
Battery|2|🔋
Light Bulb|2|💡
Mirror|2|🪞
Wardrobe|2
Sofa|2|🛋️
Calendar|2|📅
Passport|2|🛂
Suitcase|2|🧳
Tent|2|⛺
Compass|2|🧭
Map|2|🗺️
Binoculars|2
Telescope|2|🔭
Microscope|2|🔬
Magnet|2|🧲
Ladder|2|🪜
Hammer|2|🔨
Screwdriver|2|🪛
Paintbrush|2|🖌️
Wheelbarrow|2
Lawnmower|2
Trampoline|2
Rollercoaster|2|🎢
Skateboard|2|🛹
Scooter|2|🛴
Helicopter|2|🚁
Submarine|2
Tractor|2|🚜
Ambulance|2|🚑
Fire Engine|2|🚒
Motorbike|2|🏍️
Taxi|2|🚕
Hot Air Balloon|2|🎈
Parachute|2|🪂
Tennis|2|🎾
Golf|2|⛳
Cricket|2|🏏
Rugby|2|🏉
Basketball|2|🏀
Boxing|2|🥊
Gymnastics|2|🤸
Bowling|2|🎳
Darts|2|🎯
Snooker|2|🎱
Chess|2|♟️
Hide and Seek|2|🙈
Tug of War|2
Penalty|2|⚽
Goalkeeper|2|🧤
Olympics|2
Marathon|2|🏃
Trophy|2|🏆
Medal|2|🥇
Selfie|2|🤳
Emoji|2|😀
Password|2|🔒
Wi-Fi|2|📶
Text Message|2|💬
Video Call|2
Podcast|2|🎙️
Homework|2|📚
Exam|2|📝
Timetable|2
School Uniform|2
Detention|2
Playground|2
Sports Day|2|🏅
Assembly|2
Holiday|2|🏖️
Camping|2|🏕️
Picnic|2|🧺
Sandcastle|2
Sunburn|2|☀️
Suncream|2|🧴
Barbecue|2
Wedding|2|💒
Graduation|2|🎓
Haircut|2|💇
Hiccups|2
Sneeze|2|🤧
Yawn|2|🥱
Snoring|2|😴
Nightmare|2|😱
Alarm Clock|2|⏰
Traffic Jam|2|🚗
Roundabout|2
Speed Camera|2
Pothole|2
Shadow|2
Echo|2
Thunder|2|⛈️
Lightning|2|⚡
Tornado|2|🌪️
Earthquake|2
Fog|2|🌫️
Puddle|2
Bubble|2|🫧
Fossil|2|🦴
Pyramid|2
Mummy|2
Knight|2
Viking|2
Treasure|2|💰
Shipwreck|2
Eiffel Tower|2
Big Ben|2
Statue of Liberty|2|🗽
Stonehenge|2
Great Wall of China|2
London Eye|2
Sunflower|2|🌻
Cactus|2|🌵
Mushroom|2|🍄
Sandwich Shop|2|🥪
Fish and Chips|2|🍟
Sushi|2|🍣
Curry|2|🍛
Taco|2|🌮
Avocado|2|🥑
Coconut|2|🥥
Broccoli|2|🥦
Peanut Butter|2|🥜
Jelly|2
Smoothie|2|🥤
Lollipop|2|🍭
Candyfloss|2
Wheelchair|2|🦽
Crutches|2
Plaster|2|🩹
Thermometer|2|🌡️
Toothpaste|2|🪥
Shampoo|2|🧴
Hairdryer|2
Earrings|2
Necklace|2|📿
Watch|2|⌚
Wallet|2|👛
Handbag|2|👜
Backpack|2|🎒
Lunchbox|2
Water Bottle|2
Bin Lorry|2|🚛
Recycling|2|♻️
Litter|2
Fence|2
Garden Shed|2
Bird Feeder|2
Scarecrow|2
Windmill|2
Wind Turbine|2
Solar Panel|2
Petrol Station|2|⛽
Car Wash|2
Shopping Trolley|2|🛒
Escalator|2
Lift|2|🛗
Staircase|2
Doorbell|2|🔔
Letterbox|2|📫
Postcard|2
Birthday Card|2
Party Bag|2
Fancy Dress|2
Magic Trick|2|🪄
Juggling|2|🤹
Ventriloquist|3
Gravity|3
Democracy|3|🗳️
Photosynthesis|3|🌿
Evolution|3
Inflation|3|📈
Tax|3
Mortgage|3|🏠
Budget|3
Pension|3
Interest Rate|3|📈
Algorithm|3
Hashtag|3
Influencer|3|🤳
Artificial Intelligence|3|🤖
Virtual Reality|3|🥽
Satellite|3|🛰️
Black Hole|3
Solar System|3|🪐
Eclipse|3|🌒
Atmosphere|3
Oxygen|3
Electricity|3|⚡
Friction|3
Probability|3|🎲
Fraction|3
Percentage|3|💯
Triangle|3|🔺
Algebra|3
Calculator|3|🧮
Protractor|3
Equation|3
Prime Number|3
Pythagoras|3|📐
Infinity|3|♾️
Symmetry|3
Average|3
Déjà Vu|3
Nostalgia|3
Procrastination|3
Jealousy|3
Sarcasm|3|🙄
Gossip|3
Superstition|3|🤞
Conspiracy Theory|3
Common Sense|3
Small Talk|3
Peer Pressure|3
Time Travel|3|⏳
Parallel Universe|3
Reality TV|3|📺
Soap Opera|3
Sitcom|3
Documentary|3|🎬
Weather Forecast|3|🌦️
Breaking News|3|📰
Election|3|🗳️
Prime Minister|3
Parliament|3
Referendum|3
Jury|3
Alibi|3
Fingerprints|3|🔍
Witness|3
Escape Room|3|🔐
Bucket List|3|📝
Blind Date|3
Job Interview|3|💼
Payday|3|💷
Commute|3
Rush Hour|3
Lost Property|3
Small Print|3
Terms and Conditions|3
Spam Email|3|📧
Screenshot|3
Autocorrect|3
Group Chat|3|💬
Voice Note|3|🎙️
Buffering|3
Software Update|3
Bluetooth|3
Spreadsheet|3|📊
Paper Jam|3|🖨️
Self-Checkout|3
Loyalty Card|3
Contactless|3|💳
Cash Machine|3|🏧
Piggy Bank|3|🐷
Lottery|3|🎟️
Jackpot|3|🎰
Auction|3
Bargain|3
Refund|3
Receipt|3|🧾
Barcode|3
Vending Machine|3
Sat Nav|3|🗺️
Speed Bump|3
Driving Test|3|🚗
Parallel Parking|3
Learner Driver|3
Piece of Cake|3|🍰
Raining Cats and Dogs|3
Break a Leg|3
Elephant in the Room|3|🐘
Once in a Blue Moon|3|🌙
Under the Weather|3
Spill the Beans|3
Cold Feet|3
Butterflies in Your Stomach|3|🦋
Couch Potato|3|🥔
Night Owl|3|🦉
Early Bird|3|🐦
Bookworm|3|📚
Copycat|3
Teacher's Pet|3
Cliffhanger|3
Plot Twist|3
Spoiler Alert|3
Binge-Watching|3|📺
Sleepover|3
Pillow Fight|3
Brain Freeze|3|🧊
Pins and Needles|3
Goosebumps|3
Butterfingers|3
Stage Fright|3
Jet Lag|3|✈️
Homesick|3
Sleepwalking|3
Daydream|3|💭
Tongue Twister|3
Riddle|3
Crossword|3
Sudoku|3
Origami|3
Knitting|3|🧶
Pottery|3|🏺
Yoga|3|🧘
Meditation|3
Karate|3|🥋
Fencing|3|🤺
Archery|3|🏹
Surfing|3|🏄
Scuba Diving|3|🤿
Rock Climbing|3|🧗
Bungee Jump|3
Skydiving|3|🪂
Lifeguard|3|🛟
Air Traffic Controller|3
Accountant|3
Architect|3
Archaeologist|3
Estate Agent|3
Traffic Warden|3
Stunt Double|3
Personal Trainer|3
Optician|3|👓
Pharmacist|3|💊
Electrician|3
Mechanic|3|🔧
Locksmith|3|🔐
Tattoo|3
Graffiti|3
Busker|3
Flash Mob|3
Red Carpet|3
Standing Ovation|3|👏
Encore|3
Curtain Call|3
Autograph|3|✍️
Paparazzi|3|📸
Mexican Wave|3|🌊
Half-Time|3
Extra Time|3
Own Goal|3
Hat-Trick|3
Photo Finish|3|📸
World Record|3
`;

  function parse(text, bank) {
    return text.trim().split("\n").map(line => {
      const [w, t, pic, tags] = line.split("|").map(s => (s || "").trim());
      return {w, tier: +t || 2, pic: pic || "", tags: tags ? tags.split(",") : [], bank};
    }).filter(x => x.w);
  }
  window.HotSeatWords = {
    christmas: {title: "Christmas", words: parse(CHRISTMAS, "christmas")},
    general: {title: "General", words: parse(GENERAL, "general")},
  };
})();
