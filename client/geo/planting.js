import { studyBays } from './facility-plans.js'
import { playingSurfaces } from './east-courts.js'
// Corrections to the surveyed trees, read by hand from public-domain USDA NAIP 2025 photography.
// The lidar trace cannot tell a date palm from a small tree, and it reads roof edges as tall trunks.
import { canopy as measured } from './landscape.js'
import { wide, more } from './crowns.js'
import { offPath } from './pathside.js'
const row = (xs, zs, h, r) => xs.flatMap((x) => zs.map((z) => [x, z, h, r, 1, 'date']))
const at = (list, h, r, type) => list.map(([x, z]) => [x, z, h, r, 1, type])
export const planted = [
  // Novus Place, two short rows edging the lawn and its shaded west end.
  ...row([1196.6, 1200.6, 1204.6], [798.5, 816.9], 5.6, 1.55),
  ...at([[1187.6, 798.1], [1187.6, 804.25], [1187.6, 811.1], [1187.6, 817.8], [1210.4, 802.2], [1210.4, 812.7]], 4.85, 1.6, 'date'),
  // The two rows in the sandy court north of Orange Mall.
  ...[[838.6, 1193, 2.3], [842.9, 1193.1, 1.3], [846.7, 1193, 1.85], [850.6, 1193.2, 1.45], [854.1, 1193.1, 1.8], [860.4, 1193.1, 1.7], [863.4, 1193.1, 1.45],
    [835.6, 1200.3, 2.2], [839.8, 1200.3, 2.1], [843.1, 1200.6, 1.65], [846.5, 1200.3, 1.55], [850, 1200.6, 1.85], [855.2, 1200.4, 1.8], [858.5, 1200.3, 2.2]].map(([x, z, r]) => [x, z, 2.6 + 0.8 * r, r, 0, 'fine']),
  // Small trees either side of the south gate of Hayden Library's court, and two below it.
  ...[[719.6, 1171.6, 1.4], [722.8, 1171.9, 1.3], [732.3, 1171.8, 1.2], [735.2, 1171.6, 1.4], [737.6, 1171.4, 1.6], [721.3, 1176.3, 1.5], [734.7, 1180.2, 1.7]].map(([x, z, r]) => [x, z, 2.4 + 0.7 * r, r, 0]),
  // Shade trees in front of Tooker House, missing from the survey.
  ...[[860.8, 880, 1.4], [886.4, 882, 2.2], [896, 882, 2.5], [900.4, 881.8, 2], [904.4, 882, 1.1], [894.8, 888, 1.9]].map(([x, z, r]) => [x, z, 3 + 0.8 * r, r, 0]),
  // Young trees round the forecourt south of the stadium, surveyed as shrubs, and four along its lawn.
  ...[[846.7, 728.8], [852, 731.8], [858, 733.3], [847, 735], [853.4, 738], [859.6, 741.3], [864.2, 744.1], [870.8, 748.5], [874.8, 751],
    [885.8, 743.9], [891.8, 745.5], [887.7, 748.7], [891.8, 749.4], [890.2, 726.4], [909, 728.6], [914.6, 730], [920.2, 731.4], [925.6, 733.8]].map(([x, z]) => [x, z, 2.8, 1, 0, 'fine']),
  // The row along the north side of Orange Mall, east of Palm Walk.
  ...[[882.9, 1190.4, 2.4], [886.7, 1190.4, 2.1], [888.9, 1188.3, 1.6], [891.7, 1190.3, 2.5], [892.7, 1187.7, 1.8], [896.4, 1190.3, 2.4], [899.3, 1188.9, 1.8],
    [903, 1189.2, 1.7], [905.9, 1188.9, 1.4], [909.3, 1188.3, 1.1], [913.4, 1188.3, 1.6], [917.6, 1188.3, 1.1]].map(([x, z, r]) => [x, z, 2.4 + 0.7 * r, r, 0, 'fine']),
  // A tall fan palm in the lawn east of Old Main, surveyed as a broad tree.
  [835.9, 1048.9, 9, 1.4, 1, 'fan'],
  // Lawn between Hassayampa and Barrett: date palms on all four sides.
  ...at([[1092.2, 1366], [1096.5, 1366], [1101, 1366], [1104.8, 1366], [1109.8, 1366], [1113.3, 1365.6]], 6.4, 1.85, 'date'),
  ...at([[1088.5, 1369.4], [1088.5, 1372.9], [1088.4, 1376.9], [1088.5, 1380.6], [1088.4, 1385.1], [1088.5, 1388.6]], 6.4, 1.85, 'date'),
  ...at([[1092.7, 1388.3], [1097.1, 1388.3], [1100.5, 1388.3], [1104.4, 1388.3], [1109.1, 1388.3]], 6.4, 1.85, 'date'),
  ...at([[1112.7, 1373.9], [1112.7, 1378.1], [1112.7, 1381.1], [1112.7, 1385.3]], 6, 1.7, 'date'),
  // Bed at the south-east side of the W. P. Carey C Wing.
  ...at([[825.8, 1326.6], [822.6, 1329.9], [818.9, 1332.9], [816, 1336.5]], 6.2, 1.9, 'date'),
  // Palm court by the Orange Street shade roofs.
  ...row([815.4, 818.4, 821.2, 824.8, 828, 831.4], [1193.3, 1199.1, 1202.8, 1206], 7.2, 1.7),
  // University Drive side of the Psychology and Palo Verde drive.
  ...at([[1008, 1201.5], [1043.8, 1208.7], [1057.9, 1202.5]], 6, 1.9, 'date'),
  // Vista del Sol: the double row between the two tall blocks, then both sides of the path past the gold dome.
  ...row([1083, 1086.1], [1463, 1467.4, 1471.8, 1476.2, 1480.6, 1485, 1489.4, 1493.8], 7.2, 1.6), ...at([[1079.2, 1457.9], [1082.2, 1457]], 7.2, 1.7, 'date'),
  ...at([[1087.5, 1503.2], [1090.7, 1509.7], [1092.3, 1515], [1094, 1519], [1095.7, 1523], [1097.5, 1528], [1099, 1532], [1100.3, 1536.5]], 6.8, 1.75, 'date'),
  ...at([[1083.3, 1502], [1084.9, 1506.5], [1086.4, 1511.5], [1088.3, 1516], [1090.1, 1520], [1091.4, 1525], [1093.6, 1529.5], [1095.3, 1533.5], [1097.3, 1538]], 6.8, 1.75, 'date'),
  ...at([[1100.1, 1544.5], [1103.6, 1542.8], [1101.4, 1548.3], [1103.2, 1552], [1104.9, 1556.5], [1106.2, 1560.5], [1108.8, 1554]], 6.4, 1.7, 'date'),
  // Fan palms round the lawn between the two Palo Verde domes, in front of Tooker House.
  ...at([[858.2, 888.6], [860.8, 888.1], [864.4, 888.1], [856.8, 893.7], [856.6, 898.5], [857.6, 903.1], [859.4, 907.8], [862.0, 911.9], [866.3, 914.4], [871.3, 915.3], [880.1, 911.5], [883.3, 907.5], [885.0, 903.0], [885.7, 897.9], [885.2, 893.2], [884.0, 888.3], [881.0, 888.3], [878.1, 887.6]], 7.2, 1.5, 'fan'),
  // Date palm grove in the court south of the Wexler tower.
  ...at([[913.0, 1045.8], [913.0, 1049.6], [916.3, 1045.8], [916.3, 1049.6], [916.3, 1053.4], [919.7, 1046.2], [919.9, 1050.0], [919.7, 1053.7], [922.7, 1046.6], [923.0, 1051.8], [924.3, 1055.8], [928.1, 1055.1], [909.3, 1056.2]], 6.6, 1.8, 'date'),
  // Two short rows of fan palms north of the Fulton Center block.
  ...at([[659.2, 1240.5], [659.2, 1244.5], [659, 1249], [659.2, 1251.5], [663.2, 1238], [676.3, 1240], [676.5, 1243], [676.5, 1249], [676.6, 1252]], 8.6, 1.5, 'fan'),
  // Mission Palms: double rows of fan palms along the drive, and a line behind the 5th Street walk (aerial June 2025).
  ...at([511.2, 513.6, 526.9, 529.4].flatMap((x, i) => [670.8, 674.2, 677.6, 681].map((z, j) => [x + (j % 2) * 0.5, z + (i % 2) * 1.5])), 10.6, 1.35, 'fan'),
  ...at([491, 494.6, 498.4, 502, 505.8, 509.4, 513, 516.4, 525.4, 529, 532.8, 536.6, 540.2, 544, 547.8, 551.6].map((x, i) => [x, 687.6 + (i % 2) * 1.8]), 9.6, 1.4, 'fan'),
  // Greek Village: small dark trees along the wall on Rural Road, date palms and trees on Terrace Road.
  ...[1141, 1150, 1158.5, 1166, 1174, 1182, 1190.5, 1198].map((z, i) => [1258.8 - (i % 2) * 0.5, z, 3.1 + (i % 3) * 0.3, 1.5 + (i % 2) * 0.25, 0]),
  ...Array.from({ length: 12 }, (_, i) => { const t = (i + 0.4) / 12, x = 1305 + t * 41, z = 1136 + t * 44.6; return i % 2 ? [x, z, 3, 1.45, 0] : [x, z, 6.6, 1.8, 1, 'date'] }),
  // Community center corner, and the hedged courts of the Institute of Religion.
  ...[[1257.8, 1104.5], [1257.8, 1113], [1257.8, 1120.5]].map(([x, z]) => [x, z, 3.2, 1.6, 0]),
  ...[[1092.4, 1158.6], [1086, 1158.4], [1092.6, 1170.6], [1083, 1173.8], [1092.4, 1175], [1086.5, 1180.6], [1046, 1149.6], [1077, 1149.4]].map(([x, z]) => [x, z, 3.4, 1.9, 0, 'fine']),
  [667.6, 1247, 7.6, 1.8, 1, 'date'],
  // Grey mesquites in front of the Apache garage.
  [769.6, 1354.2, 5.2, 3, 0, 'fine'], [775.2, 1355.4, 4.6, 2.2, 0, 'fine'], [787.6, 1354.6, 5, 2.8, 0, 'fine'], [794.2, 1355, 4.4, 2.2, 0, 'fine'], [808, 1355, 4, 1.9, 0, 'fine'],
  // Art Museum drive, paired palms beside the concrete pillars.
  ...at([[490.7, 1166.9], [495.5, 1167.1], [490.8, 1178], [495.3, 1177.7], [490.6, 1163], [495.1, 1163], [490.8, 1181.6], [495.45, 1181.4]], 8.2, 1.52, 'fan'),
  // Fan palms in the two planters beside the stair of the School of Human Evolution.
  [722.3, 1043, 3.1, 1.05, 1, 'fan'], [722.3, 1038.7, 2.3, 1, 1, 'fan'],
  // Under the solar roof of Orange Mall: a small tree on the round island and a broad mesquite; three in the library's south planter.
  [738.2, 1198, 3.1, 1.5, 0, 'fine'], [793, 1196.1, 4.8, 4.4, 0, 'fine'], [752.7, 1185, 3.1, 1.8, 0], [756.7, 1184.9, 3.2, 1.9, 0], [761.3, 1185, 3, 1.8, 0],
  // The ring of small trees round the plaza where Palm Walk meets Tyler Mall, and the two beside it,
  // counted on the infrared photo.
  ...[[873, 1048.6], [871.1, 1050.8], [870, 1053.9], [869.3, 1056.8], [879.5, 1048.7], [882.4, 1050.5], [883.7, 1053.6], [884.2, 1056.8]].map(([x, z]) => [x, z, 3, 1, 0, 'fine']),
  [866, 1049.6, 5, 2.3, 0], [862.8, 1054, 4.6, 2, 0],
  // Round Old Main, from the laser points: date palm and olives in front, conifers at the west corners, tall eucalyptus behind.
  [814.8, 1030.2, 8.3, 2.3, 1, 'date'], [810.3, 1026.9, 4.6, 3, 0, 'fine'], [792.2, 1026.2, 3, 2.3, 0, 'fine'], [788.7, 1029.8, 6.4, 1.9, 0], [789.3, 1048.6, 10.6, 1.7, 0], [789.2, 1053.6, 9.8, 2, 0, 'fine'],
  [800.8, 1058.8, 10.9, 2.4, 0, 'fine'], [806.8, 1059.2, 10.1, 2.4, 0, 'fine'], [815, 1060.4, 9.6, 2.5, 0, 'fine'], [788.9, 1023, 5, 2.6, 0, 'fine'], [790, 1019.8, 4.9, 2.2, 0, 'fine'], [789.2, 1016, 4, 2.1, 0, 'fine'], [818, 1022, 7.1, 3.6, 0], [816.8, 1018.4, 6.5, 2.6, 0],
]
// Groves of shade trees where the survey guessed palms: [x0, z0, x1, z1, fine-leaved].
const groves = [
  [1040, 1336, 1082, 1368, true], [1138, 1357, 1204, 1370], [783, 1283, 818, 1345],
  [1215, 1402, 1240, 1435], [1168, 1395, 1200, 1420], [1140, 1462, 1172, 1502], // around Barrett
  [1064, 1192, 1080, 1205], [1122, 1178, 1150, 1186], [1168, 1160, 1232, 1184, true], [1106, 1240, 1146, 1268], // Tyler Mall east
  [1125, 1503, 1150, 1545], [1133, 1572, 1173, 1640], [1175, 1572, 1243, 1622], // south of Apache
  [644, 1087, 656.5, 1107], [726, 1090, 742, 1105], [737, 1042, 748, 1054], [639, 1040, 648, 1055], // Forest and Cady Malls
  [697, 1282, 733, 1312], [724, 1233, 753, 1249], [678, 1234, 703, 1266], [890, 1082, 933, 1097], [815, 1016, 823, 1032], // central courts
  [607, 1300, 645, 1338], [602, 1262, 618, 1270], [624, 1292, 629, 1298], [636, 1280, 642, 1288], // Gammage park
]
// Open lawn and paving, where the survey guessed trees that the photo does not show.
export const open = [...playingSurfaces, ...studyBays, [1186,798,1208,818], [1017,699,1031,713], [1190,1120,1202,1131], [857, 883, 885, 918], [911, 1044.5, 929, 1057], [509.5, 667, 531, 692], [489, 684.5, 553, 692]]
const inside = ([a, b, c, d], x, z) => x > a && x < c && z > b && z < d
// Rows of date palms along the malls. The palms mapped by College Avenue are fan palms in a garden,
// so they are listed above instead.
export const inMall = (t) => t.row && t.x > 700
// Crowns at their real width, and the trees between them that the first survey missed.
const surveyed = [...measured.map(([x, z, h, r, kind], i) => (wide[i] ? [x, z, h, wide[i] / 10, 0] : [x, z, h, r, kind])), ...more.map(([x, z, h, r]) => [x / 10, z / 10, h / 10, r / 10, 0])]
export const canopy = [
  ...surveyed.filter(([x, z]) => !open.some((b) => inside(b, x, z)) && !planted.some((p) => Math.abs(p[0] - x) < 2.3 && Math.abs(p[1] - z) < 2.3)).map(([sx, sz, h, r, kind], i) => {
    // A trunk in the middle of a walk or a road steps to its side. Shrubs stay where they were seen.
    const [x, z] = kind === 2 ? [sx, sz] : offPath(sx, sz, i % 2)
    const g = kind < 2 && groves.find((b) => inside(b, sx, sz))
    if (g) { kind = 0; r = Math.max(r, 1.5) }
    // A broad tree is never a pole: its height follows from its crown.
    if (kind === 0) h = Math.min(h, 3.2 + 2.2 * r)
    return [x, z, h, r, kind, g && g[4] ? 'fine' : undefined]
  }),
  ...planted,
  // Between Armstrong and Ross-Blakley, and along McAllister beside them.
  [1048.6, 1263, 4.2, 2.2, 0, 'fine'], [1053.4, 1266.4, 4.4, 2.3, 0, 'fine'], [1060.4, 1269, 4.4, 2.2, 0, 'fine'], [1073, 1265.4, 4.6, 2.4, 0, 'fine'], [1077.6, 1263, 4.6, 2.3, 0, 'fine'], [1068, 1268.6, 4, 1.8, 0, 'fine'], [1088.4, 1277.4, 4.6, 2.3, 0], [1085, 1284.6, 4.8, 2.5, 0], [1081.8, 1290.4, 4.4, 2.2, 0], [1079, 1297, 4.2, 2, 0], [1089.6, 1232, 5, 2.6, 0], [1093.4, 1238.6, 4.6, 2.3, 0], [1091.6, 1245, 7, 1.4, 1, 'fan'],
  // Orange Street in front of Creativity Commons and the store: palo verdes and small trees.
  [882.5, 1203, 3.6, 1.9, 0, 'fine'], [898, 1202, 3, 1.2, 0, 'fine'], [906.8, 1203.4, 4.6, 2.6, 0, 'fine'], [918.6, 1201.6, 4.8, 2.6, 0, 'fine'], [923.6, 1199.6, 4.4, 2.3, 0, 'fine'], [929, 1199.4, 4.4, 2.2, 0, 'fine'], [934.4, 1203, 4.2, 2, 0, 'fine'],
]
